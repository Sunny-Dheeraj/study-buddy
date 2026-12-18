"""Firebase token verification and protected Firestore operations for the hosted app."""

import gzip
import json
import os
import re
import secrets
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent
LOCAL_SERVICE_ACCOUNT = ROOT / '.study-buddy' / 'firebase-service-account.json'
WEB_CONFIG_FILE = ROOT / 'firebase-web-config.json'


class CloudError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def web_config():
    try:
        data = json.loads(os.environ['FIREBASE_WEB_CONFIG']) if os.environ.get('FIREBASE_WEB_CONFIG') else json.loads(WEB_CONFIG_FILE.read_text(encoding='utf-8'))
    except (ValueError, OSError):
        return None
    fields = ('apiKey', 'authDomain', 'projectId', 'appId', 'messagingSenderId', 'storageBucket')
    if not isinstance(data, dict) or any(not isinstance(data.get(k), str) or not data[k]
                                        for k in fields[:4]):
        return None
    return {key: data[key] for key in fields if isinstance(data.get(key), str)}


def service_account():
    try:
        return json.loads(os.environ['FIREBASE_SERVICE_ACCOUNT']) if os.environ.get('FIREBASE_SERVICE_ACCOUNT') else json.loads(LOCAL_SERVICE_ACCOUNT.read_text(encoding='utf-8'))
    except (ValueError, OSError):
        return None


def ready():
    config = web_config()
    service = service_account()
    return bool(config and isinstance(service, dict) and service.get('project_id') == config['projectId']
                and service.get('private_key') and service.get('client_email'))


@lru_cache(maxsize=1)
def admin():
    import firebase_admin
    from firebase_admin import credentials

    if not ready():
        raise CloudError(503, 'Firebase must be configured before opening the hosted planner.')
    service = service_account()
    # Use Firebase's canonical token endpoint. The configuration comes from the project owner.
    service['token_uri'] = 'https://oauth2.googleapis.com/token'
    return firebase_admin.initialize_app(credentials.Certificate(service), {'projectId': web_config()['projectId']})


def identity(header):
    from firebase_admin import auth

    if not header.startswith('Bearer ') or len(header) > 8000:
        raise CloudError(401, 'Sign in to Study Buddy to continue.')
    app = admin()
    try:
        return auth.verify_id_token(header[7:], app=app, check_revoked=True)
    except (ValueError, auth.InvalidIdTokenError, auth.ExpiredIdTokenError,
            auth.RevokedIdTokenError, auth.UserDisabledError, auth.UserNotFoundError):
        raise CloudError(401, 'Your sign-in has expired. Sign in again.') from None


@lru_cache(maxsize=1)
def database():
    from firebase_admin import firestore
    return firestore.client(app=admin())


def workspace(uid, payload=None):
    from google.cloud.firestore import transactional

    db = database()
    ref = db.collection('studyBuddyWorkspaces').document(uid)
    parts = ref.collection('parts')

    @transactional
    def read(transaction):
        head = ref.get(transaction=transaction).to_dict() or {}
        count = head.get('parts', 0)
        if not count:
            return {'revision': 0, 'state': None}
        snapshots = list(db.get_all([parts.document(str(i)) for i in range(count)], transaction=transaction))
        blobs = {item.id: item.to_dict()['data'] for item in snapshots}
        value = gzip.decompress(b''.join(blobs[str(i)] for i in range(count)))
        return {'revision': head['revision'], 'state': json.loads(value)}

    if payload is None:
        return read(db.transaction(read_only=True))
    expected = payload.get('revision')
    value = payload.get('state')
    if type(expected) is not int or expected < 0 or not isinstance(value, dict):
        raise CloudError(400, 'The planner data is invalid. Reload the app and try again.')
    encoded = json.dumps(value, ensure_ascii=False, separators=(',', ':')).encode()
    if len(encoded) > 3_600_000:
        raise CloudError(413, 'Your planner is too large to sync. Remove some notes or old chats and retry.')
    zipped = gzip.compress(encoded)
    chunks = [zipped[i:i+650_000] for i in range(0, len(zipped), 650_000)]

    @transactional
    def write(transaction):
        head = ref.get(transaction=transaction).to_dict() or {}
        if head.get('revision', 0) != expected:
            raise CloudError(409, 'Another tab or device saved a newer planner.')
        for i, chunk in enumerate(chunks):
            transaction.set(parts.document(str(i)), {'data': chunk})
        for i in range(len(chunks), head.get('parts', 0)):
            transaction.delete(parts.document(str(i)))
        transaction.set(ref, {'parts': len(chunks), 'revision': expected + 1})
        return {'revision': expected + 1}

    return write(db.transaction())


def rooms(uid, payload):
    from google.cloud.firestore import transactional

    db = database()
    action = payload.get('action')
    if action not in {'create','join','get','update','check-in'}:
        raise CloudError(400, 'Unknown study room action.')
    code = secrets.token_hex(5).upper() if action == 'create' else str(payload.get('code', '')).strip().upper()
    if not re.fullmatch(r'[A-F0-9]{10}', code):
        raise CloudError(400, 'Enter a valid 10-character invite code.')
    ref = db.collection('studyBuddyRooms').document(code)
    name = str(payload.get('name', '')).strip()[:35] or 'Student'

    @transactional
    def mutate(transaction):
        data = ref.get(transaction=transaction).to_dict()
        if action == 'create':
            title = str(payload.get('title', '')).strip()[:70]
            if not title:
                raise CloudError(400, 'Give your study room a name.')
            if data:
                raise CloudError(409, 'An invite code is already in use. Try creating the room again.')
            data = {'title':title, 'goal':'', 'meeting':'', 'host':uid, 'members':{}}
        if not data:
            raise CloudError(404, 'Study room not found. Check the invite code.')
        members = data['members']
        if action in {'create','join'} and uid not in members:
            if len(members) >= 30:
                raise CloudError(409, 'This study room is full.')
            members[uid] = {'name':name, 'check_ins':0, 'day':''}
        if uid not in members:
            raise CloudError(403, 'Join the study room before opening it.')
        if action == 'update':
            if data['host'] != uid:
                raise CloudError(403, 'Only the host can update the room plan.')
            meeting = str(payload.get('meeting', '')).strip()[:22]
            if meeting:
                datetime.fromisoformat(meeting)
            data.update(goal=str(payload.get('goal','')).strip()[:180], meeting=meeting)
        if action == 'check-in':
            day = datetime.now(timezone.utc).date().isoformat()
            if members[uid]['day'] != day:
                members[uid]['check_ins'] += 1
                members[uid]['day'] = day
        if action != 'get':
            transaction.set(ref,data)
        return {'code':code, 'title':data['title'], 'goal':data['goal'], 'meeting':data['meeting'],
                'host':data['host']==uid, 'members':[{'name':m['name'],'check_ins':m['check_ins']} for m in members.values()]}

    return mutate(db.transaction())


def use_chat_credit(uid):
    from google.cloud.firestore import transactional

    db = database()
    ref = db.collection('studyBuddyChatUsage').document(uid)
    today = datetime.now(timezone.utc).date().isoformat()

    @transactional
    def count(transaction):
        usage = ref.get(transaction=transaction).to_dict() or {}
        current = usage.get('count', 0) if usage.get('date') == today else 0
        if current >= 20:
            raise CloudError(429, 'You’ve reached today’s Buddy chat limit. Try again tomorrow.')
        transaction.set(ref, {'date':today,'count':current+1})

    count(db.transaction())

"""Vercel HTTP adapter. Local development continues to use server.py."""

import json
import os
import re
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlsplit
from xml.sax.saxutils import escape

from cloud_store import CloudError, identity, ready, rooms, use_chat_credit, web_config, workspace
from server import extract_document, gemini_chat

HOSTED_UPLOAD = 3 * 1024 * 1024


def site_url():
    value = os.environ.get('STUDY_BUDDY_SITE_URL', '').strip().rstrip('/')
    url = urlsplit(value)
    return value if url.scheme == 'https' and re.fullmatch(r'[A-Za-z0-9.-]+', url.netloc) and not (url.path or url.query or url.fragment) else ''


class handler(BaseHTTPRequestHandler):
    def operation(self):
        path = urlsplit(self.path)
        if path.path in ('/robots.txt','/sitemap.xml'):
            return 'robots' if path.path == '/robots.txt' else 'sitemap'
        args = parse_qs(path.query)
        return args.get('operation', [path.path.rsplit('/', 1)[-1]])[-1]

    def respond(self,status,data,mime='application/json; charset=utf-8'):
        result = (json.dumps(data,ensure_ascii=False) if isinstance(data,dict) else data).encode()
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(result)))
        self.end_headers()
        self.wfile.write(result)

    def perform(self,method):
        operation = self.operation()
        if method == 'GET' and operation in {'robots','sitemap'}:
            address = site_url()
            indexable = address and ready() and self.headers.get('Host') == urlsplit(address).netloc
            if operation == 'robots':
                content = f'User-agent: *\nDisallow: /api/\nSitemap: {address}/sitemap.xml\n' if indexable else 'User-agent: *\nDisallow: /\n'
                return self.respond(200,content,'text/plain; charset=utf-8')
            tag = f'<url><loc>{escape(address)}/</loc></url>' if indexable else ''
            return self.respond(200,f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{tag}</urlset>','application/xml; charset=utf-8')
        if method == 'GET' and operation == 'status':
            return self.respond(200,{'hosted':True,'ready':ready(),'firebase':web_config(),'gemini':bool(os.environ.get('GEMINI_API_KEY')),'pdf':True,'uploadMB':3})
        if operation not in {'workspace','extract','rooms','chat'} or (method == 'GET' and operation != 'workspace'):
            return self.respond(404,{'error':'Page not found.'})
        origin = self.headers.get('Origin')
        if origin and urlsplit(origin).netloc != self.headers.get('Host'):
            return self.respond(403,{'error':'Open Study Buddy from its own address.'})
        try:
            user = identity(self.headers.get('Authorization',''))
            uid = user['uid']
            if method == 'GET':
                return self.respond(200,workspace(uid))
            size = int(self.headers.get('Content-Length','0'))
            maximum = {'extract': HOSTED_UPLOAD * 4 // 3 + 4096, 'workspace':3_650_000}.get(operation,66_000)
            if size <= 0 or size > maximum or self.headers.get_content_type() != 'application/json':
                raise CloudError(400,'The request is missing, too large, or in the wrong format.')
            payload = json.loads(self.rfile.read(size))
            if not isinstance(payload,dict):
                raise CloudError(400,'Expected a JSON object.')
            if operation == 'workspace':
                result = workspace(uid,payload)
            elif operation == 'rooms':
                result = rooms(uid,payload)
            elif operation == 'extract':
                result = extract_document(payload)
            else:
                if not str(payload.get('question','')).strip():
                    raise CloudError(400,'Enter a question before starting Buddy chat.')
                use_chat_credit(uid)
                result = gemini_chat(payload)
            return self.respond(200,result)
        except CloudError as error:
            return self.respond(error.status,{'error':str(error)})
        except ValueError as error:
            return self.respond(400,{'error':str(error)})
        except Exception as error:
            self.log_error('Study Buddy hosted request failed: %s',type(error).__name__)
            return self.respond(500,{'error':'Study Buddy could not finish this request.'})

    def do_GET(self):
        return self.perform('GET')

    def do_POST(self):
        return self.perform('POST')

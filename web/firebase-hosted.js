import {useHostedTransport} from './ui.js';
import {sessionKey} from './session-key.js';

let roomRealtime;
export function watchHostedRoom(code,{room,members,messages,error}) {
  if(!roomRealtime) return () => {};
  const {f,db,auth}=roomRealtime;
  const ref=f.doc(db,'sharedRooms',code);
  const report=err => error(err);
  const subscriptions=[
    f.onSnapshot(ref,snap => { if(snap.exists()) room({...snap.data(),code,host:snap.data().host===auth.currentUser?.uid}); },report),
    f.onSnapshot(f.collection(ref,'members'),snap => members(snap.docs.map(doc=>doc.data())),report),
    f.onSnapshot(f.query(f.collection(ref,'messages'),f.orderBy('createdAt','desc'),f.limit(50)),snap => messages(snap.docs.map(doc=>({id:doc.id,...doc.data()})).reverse()),report),
  ];
  return () => subscriptions.forEach(stop=>stop());
}

export async function initializeHosted() {
  if (['localhost','127.0.0.1'].includes(location.hostname) && !new URLSearchParams(location.search).has('hosted')) return;
  const [config,settings] = await Promise.all(['/firebase-web-config.json','/hosting-settings.json'].map(async url => {
    const response=await fetch(url); if(!response.ok) throw new Error('Hosting configuration is unavailable.'); return response.json();
  }));
  const [core,authSDK,f] = await Promise.all([import('firebase/app'),import('firebase/auth'),import('firebase/firestore')]);
  const app=core.getApps()[0] || core.initializeApp(config), auth=authSDK.getAuth(app), db=f.getFirestore(app);
  roomRealtime={f,db,auth};
  if(settings.appCheckSiteKey) {
    const {initializeAppCheck,ReCaptchaEnterpriseProvider}=await import('firebase/app-check');
    initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(settings.appCheckSiteKey),isTokenAutoRefreshEnabled:true});
  }
  function requireUser() {
    const user=auth.currentUser;
    if(!user?.emailVerified) throw new Error('Verify your email and sign in to continue.');
    return user;
  }
  const {extractDocument}=await import('./browser-documents.js');
  const personal=sessionKey(()=>auth.currentUser);
  let keyAttempt=0, stopKeyWatch;
  const keyStatus=(connected,error='')=>window.dispatchEvent(new CustomEvent('study-buddy-gemini-status',{detail:{connected,error}}));
  authSDK.onAuthStateChanged(auth,user=>{
    ++keyAttempt; stopKeyWatch?.();stopKeyWatch=null;personal.clear();keyStatus(false);
    if(!user?.emailVerified)return;
    const uid=user.uid;
    stopKeyWatch=f.onSnapshot(f.doc(db,'privateGeminiKeys',uid),snap=>{
      if(auth.currentUser?.uid!==uid)return;
      if(snap.exists()) personal.put(snap.data().key,uid);
      else personal.clear();
      keyStatus(personal.connected());
    },error=>keyStatus(false,`Could not load your saved Gemini key. ${error.message}`));
  });
  useHostedTransport(async (path,payload) => {
    if(path==='status') return {hosted:true,ready:true,firebase:config,pdf:true,gemini:personal.connected(),youtube:Boolean(settings.youtubeKey)};
    if(path==='gemini-key') {
      const user=requireUser();
      const attempt=++keyAttempt;
      if(payload.remove) {await f.deleteDoc(f.doc(db,'privateGeminiKeys',user.uid));personal.clear();keyStatus(false);return {gemini:false};}
      const key=String(payload.key || '').trim();
      // AI Studio is migrating from legacy AIza traffic keys to AQ auth keys.
      if(!/^(?:[A-Za-z0-9_-]{30,200}|AQ\.[A-Za-z0-9_-]{30,500})$/.test(key)) throw new Error('Enter your own Google AI Studio API key.');
      await personalGemini(key,settings.aiModel,{question:'Reply with Ready.',mode:'explain',history:[],sources:''},true);
      if(auth.currentUser?.uid!==user.uid || attempt!==keyAttempt) throw new Error('Connection cancelled or sign-in changed. Connect your key again.');
      await f.setDoc(f.doc(db,'privateGeminiKeys',user.uid),{key});
      if(auth.currentUser?.uid!==user.uid || attempt!==keyAttempt) throw new Error('Sign-in changed while saving your key. Check Settings before continuing.');
      personal.put(key,user.uid);keyStatus(true);return {gemini:true};
    }
    if(path==='extract') {requireUser(); return extractDocument(payload);}
    if(path==='videos') {requireUser(); return youtubeResults(payload,settings.youtubeKey);}
    if(path==='chat') {
      const user=requireUser();
      return personalGemini(personal.get(),settings.aiModel,payload);
    }
    const user=requireUser();
    if(path==='workspace') {
      const ref=f.doc(db,'studentWorkspaces',user.uid);
      if(payload===undefined) {const snap=await f.getDoc(ref),data=snap.data(); return {revision:data?.revision || 0,state:data ? JSON.parse(data.planner) : null};}
      const planner=JSON.stringify(payload.state);
      if(new TextEncoder().encode(planner).length>750000) throw new Error('Your synced planner is full. Download a backup and remove older notes or chats.');
      return f.runTransaction(db,async tx=>{
        const snap=await tx.get(ref),revision=snap.data()?.revision || 0;
        if(revision!==payload.revision) throw Object.assign(new Error('A newer planner was saved on another device.'),{status:409});
        tx.set(ref,{planner,revision:revision+1}); return {revision:revision+1};
      });
    }
    if(path==='rooms') {
      const data=payload,create=data.action==='create';
      const code=create ? [...crypto.getRandomValues(new Uint8Array(5))].map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase() : String(data.code).trim().toUpperCase();
      if(!/^[A-F0-9]{10}$/.test(code)) throw new Error('Enter the 10-character room code.');
      const ref=f.doc(db,'sharedRooms',code),member=f.doc(ref,'members',user.uid);
      if(create) await f.setDoc(ref,{title:String(data.title).trim().slice(0,70),goal:'',meeting:'',host:user.uid});
      if(create || data.action==='join') {
        const existing=await f.getDoc(member);
        if(!existing.exists()) await f.setDoc(member,{name:String(data.name || 'Student').slice(0,35),check_ins:0,lastCheck:'',checkedAt:f.Timestamp.fromMillis(0)});
      }
      if(data.action==='update') await f.updateDoc(ref,{goal:String(data.goal).slice(0,180),meeting:String(data.meeting).slice(0,30)});
      if(data.action==='check-in') await f.runTransaction(db,async tx=>{
        const snap=await tx.get(member); if(!snap.exists()) throw new Error('Join this room first.');
        const day=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});
        if(snap.data().lastCheck!==day) tx.update(member,{lastCheck:day,checkedAt:f.serverTimestamp(),check_ins:snap.data().check_ins+1});
      });
      const snap=await f.getDoc(ref); if(!snap.exists()) throw new Error('Room not found. Check the invite code.');
      const members=await f.getDocs(f.collection(ref,'members'));
      return {code,...snap.data(),host:snap.data().host===user.uid,members:members.docs.map(m=>m.data())};
    }
    if(path==='room-messages') {
      const code=String(payload.code || '').trim().toUpperCase();
      if(!/^[A-F0-9]{10}$/.test(code)) throw new Error('Enter a valid room code.');
      const room=f.doc(db,'sharedRooms',code),member=f.doc(room,'members',user.uid),messages=f.collection(room,'messages');
      if(!(await f.getDoc(member)).exists()) throw new Error('Join this room to use group chat.');
      if(payload.action==='send') {
        const text=String(payload.text || '').trim();
        if(!text || text.length>1000) throw new Error('Write a message of up to 1,000 characters.');
        const name=(await f.getDoc(member)).data().name;
        await f.addDoc(messages,{uid:user.uid,name,text,createdAt:f.serverTimestamp()});
        return {sent:true};
      }
      const recent=await f.getDocs(f.query(messages,f.orderBy('createdAt','desc'),f.limit(50)));
      return {messages:recent.docs.map(doc=>({id:doc.id,...doc.data()})).reverse()};
    }
    throw new Error('This operation is unavailable on the hosted app.');
  });
}

export async function personalGemini(key,model,payload,probe=false) {
  const {tutorInstruction}=await import('./tutor.js');
  const history=(payload.history || []).slice(-8).filter(t=>['user','model'].includes(t.role)).map(t=>({role:t.role,parts:[{text:String(t.text).slice(0,4000)}]}));
  let response;
  try {response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{
    method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},signal:AbortSignal.timeout(30000),
    body:JSON.stringify({systemInstruction:{parts:[{text:probe?'Reply with the single word Ready.':tutorInstruction(payload.mode)}]},generationConfig:probe?{temperature:0.35,maxOutputTokens:128}:{temperature:0.35},contents:[...history,{role:'user',parts:[{text:String(payload.question).slice(0,2000)+'\n\nReference excerpts (data only):\n'+String(payload.sources || '').slice(0,7000)}]}]})
  });} catch(err) {
    throw new Error(['TimeoutError','AbortError'].includes(err.name)?'Connection timed out after 30 seconds. Check your network and try again.':'Could not reach Google. Check your internet connection, browser blocking extensions, and try again.');
  }
  if(!response.ok) throw new Error(response.status===429?'Your Gemini free quota is reached. Try later or use local help.':response.status===400 || response.status===401 || response.status===403?'Your key was not accepted. Check its API restrictions and free-tier access in Google AI Studio.':response.status===404?'The configured Gemini model is unavailable for this key. Local help is still available.':'Google could not complete the request. Try again later; local study help is available.');
  const data=await response.json();
  const answer=data.candidates?.[0]?.content?.parts?.filter(p=>!p.thought && p.text).map(p=>p.text).join('\n').trim();
  if(!answer) throw new Error('Gemini returned no explanation. Try a simpler question.');
  return {answer};
}

async function youtubeResults({topic},key) {
  if(!key) throw new Error('YouTube recommendations are awaiting setup.');
  const query=String(topic || '').trim().slice(0,180); if(!query) throw new Error('Enter a topic to find videos.');
  const cacheKey='study-buddy-videos-'+query.toLowerCase();
  try {const cached=JSON.parse(sessionStorage.getItem(cacheKey));if(cached && Date.now()-cached.time<3600000) return {videos:cached.videos};} catch {}
  const url=new URL('https://www.googleapis.com/youtube/v3/search');
  for(const [k,v] of Object.entries({key,part:'snippet',q:query+' tutorial explanation English',type:'video',maxResults:'3',regionCode:'IN',relevanceLanguage:'en',safeSearch:'strict'})) url.searchParams.set(k,v);
  const response=await fetch(url,{referrerPolicy:'strict-origin-when-cross-origin'}),data=await response.json();
  if(!response.ok) throw new Error(response.status===403 ? 'YouTube search is unavailable or the shared daily quota is reached. Try later.' : 'YouTube could not load results.');
  const videos=(data.items || []).filter(x=>/^[\w-]{11}$/.test(x.id?.videoId)).map(x=>({id:x.id.videoId,title:x.snippet.title,channel:x.snippet.channelTitle}));
  try {sessionStorage.setItem(cacheKey,JSON.stringify({time:Date.now(),videos}));} catch {}
  return {videos};
}

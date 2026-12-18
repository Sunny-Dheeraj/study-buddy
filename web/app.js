import { buddies, buddyCollections, shop, sprite, icon, esc, uuid, field, select, heading, boxHead, button, submit, today, api, setChibiNames, brandMark, brandName } from './ui.js';
import { planner } from './planner.js';
import { learning } from './learn.js';
import { partner } from './partner.js';
import { account } from './account.js';
import { localTools } from './local.js';
import { initializeHosted } from './firebase-hosted.js';
import { queueReward, pendingRewards, claimRewards } from './rewards.js';
import { describeError } from './errors.js';
import { repairLegacyOutfits } from './wardrobe.js';

await initializeHosted();

const KEY = 'study-buddy-v1';
const nav = [
  ['today','Today','home'], ['timetable','Timetable','calendar'], ['attendance','Attendance','attendance'],
  ['focus','Study timer','timer'], ['exams','Exams & marks','graph'], ['learn','Learn','learn'],
  ['notes','Study space','notes'], ['chat','Buddy chat','chat'], ['buddy','Buddy room','buddy'],
  ['mates','Study mates','people'], ['settings','Settings','settings'], ['about','About','notes'],
];
const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const notice = document.querySelector('#notice');
let noticeTimer;
let geminiConnected = null;
let geminiFeedback = {phase:'idle',message:''};
let geminiAttempt = 0;
let geminiStatusRevision = 0;
let state = load();
const view = {};

function blank() {
  return { name:'', buddy:'', theme:'cozy', mode:'light', token:uuid(), owned:[], wear:'', outfits:{}, room:'', home:'', stars:0,
    rewards:[], courses:[], classes:[], attendance:{}, events:[], marks:[], tasks:[], sessions:[], timer:null,
    career:'', levels:{}, roadmap:{}, attempts:[], savedResources:[], projects:{}, notes:[], threads:[], roomCodes:[],
    cloud:false, college:'', degree:'', semester:'', goal:'', weeklyHours:5, setupComplete:false, lastBackup:'', motion:true, chibiNames:{} };
}

function load() {
  try {
    const saved = { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) };
    if (repairLegacyOutfits(saved)) localStorage.setItem(KEY, JSON.stringify(saved));
    return saved;
  }
  catch { return blank(); }
}

function toast(message, error = false) {
  notice.textContent = message;
  notice.dataset.kind = error ? 'error' : 'info';
  notice.classList.add('visible');
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => notice.classList.remove('visible'), error ? 8500 : 3600);
}

function update(change, repaint = true) {
  const next = cloud.info.hosted ? structuredClone(state) : load();
  change(next);
  if (cloud.info.hosted) cloud.stage(next);
  else localStorage.setItem(KEY, JSON.stringify(next));
  state = next;
  if (repaint) render();
  syncClaimButton();
  if (dialog.open && dialog.dataset.panel==='rewards') showRewards();
  if (view.reward) celebrate();
}

function celebrate() {
  const reward=view.reward; delete view.reward;
  document.querySelector('.reward-pop')?.remove();
  const pop=document.createElement('div'); pop.className='reward-pop'; pop.setAttribute('role','status');
  pop.innerHTML=`${sprite(state.buddy,'avatar')}<div><strong>★ +${reward.stars} stars</strong><span>${esc(reward.title)}</span></div><span aria-hidden="true">🎉</span>`;
  document.body.append(pop);
  const stage=document.querySelector('.room-stage');
  stage?.classList.add('action-cheer');
  setTimeout(() => stage?.classList.remove('action-cheer'),2800);
  setTimeout(() => pop.remove(),4500);
}

function award(data, id, title, stars) {
  return queueReward(data,id,title,stars,today());
}

function syncClaimButton() {
  const pending=pendingRewards(state), total=pending.reduce((n,row)=>n+row.stars,0);
  const badge=document.querySelector('.stars');
  if (!badge) return;
  badge.innerHTML=`${icon('star',18)} <strong>${state.stars}</strong><span> stars</span>${total?'<i class="claim-dot" aria-hidden="true"></i>':''}`;
  badge.setAttribute('aria-label',`${state.stars} stars. ${total ? total+' '+(total===1?'star':'stars')+' ready to claim.' : 'No rewards waiting.'} Open star rewards`);
}

function showRewards() {
  const pending=pendingRewards(state),total=pending.reduce((n,row)=>n+row.stars,0);
  open('Your star rewards',`<div class="claim-summary"><span aria-hidden="true">★</span><div><strong>${total} ${total===1?'star':'stars'} ready to claim</strong><p>${state.stars} stars in your balance</p></div></div><p>Completed activities wait here until you claim them. Claimed stars can be spent in the Buddy room.</p>${pending.length ? `<div class="claim-list">${pending.map(row=>`<div class="record"><div class="record-content"><strong>${esc(row.title)}</strong><small>${esc(row.date)}</small></div>${button('Claim '+row.stars+' ★','claim-stars',row.id,'secondary')}</div>`).join('')}</div><div class="form-actions">${button('Claim all · '+total+' '+(total===1?'star':'stars'),'claim-stars','','primary')}</div>` : '<div class="empty"><p>All caught up! Finish a study task, focus session, practice, marks milestone, or roadmap step to earn more.</p></div>'}<div class="form-actions"><a class="btn secondary" href="#buddy" data-action="close">Visit Buddy room</a>${button('Done','close','','quiet')}</div>`);
  dialog.dataset.panel='rewards';
}

function open(title, content) {
  delete dialog.dataset.panel;
  dialog.innerHTML = `<div class="dialog-title"><h2 id="dialog-title">${esc(title)}</h2><button type="button" data-action="close" class="icon-button" aria-label="Close">${icon('close')}</button></div>${content}`;
  if (!dialog.open) dialog.showModal();
}

const route = () => nav.some(([id]) => id === location.hash.slice(1)) ? location.hash.slice(1) : 'today';
const go = id => { if (route() === id) render(); else location.hash = id; };
const ctx = { get s() { return state; }, get hosted() { return cloud.info.hosted; }, get signedIn(){return cloud.info.hosted && cloud.info.phase==='ready';}, view, update, award, open, close:() => dialog.close(), toast, go, render, route };
const modules = [planner(ctx), learning(ctx), partner(ctx)];
function replaceLocal(data) {
  if(cloud.info.hosted) cloud.stage(data);
  else localStorage.setItem(KEY,JSON.stringify(data));
  state=data;
  for (const key of Object.keys(view)) delete view[key];
  modules.forEach(m => m.reset?.()); render();
}
const local = localTools(ctx,{blank,replace:replaceLocal});
const pages = Object.assign({ settings, about }, ...modules.map(module => module.pages));
const actions = Object.assign({
  'open-rewards':showRewards,
  'claim-stars'(id) {
    let amount=0;
    update(s=>{amount=claimRewards(s,id);if(amount)view.reward={title:'Stars claimed! Enjoy a treat for your buddy.',stars:amount};});
    if (!dialog.open) showRewards();
    dialog.querySelector('[data-action="close"]')?.focus();
    toast(amount?`${amount} ${amount===1?'star':'stars'} added to your balance.`:'That reward has already been claimed.');
  },
  close:() => dialog.close(), menu:() => document.querySelector('.shell')?.classList.toggle('nav-open'),
  'choose-buddy':id => {
    if (!buddies[id] || buddies[id].starter===false) return;
    view.pick = id;
    view.buddyGroup = buddies[id].series || 'original';
    const name = app.querySelector('[name="name"]');
    view.name = name?.value || view.name;
    render();
    app.querySelector(`[data-value="${id}"]`)?.focus();
  },
  'buddy-group':group => {
    if (!buddyCollections.some(([key]) => key === group)) return;
    view.name = app.querySelector('[name="name"]')?.value || view.name;
    view.buddyGroup = group;
    view.pick = Object.keys(buddies).find(id => buddies[id].starter!==false && (buddies[id].series || 'original') === group);
    render();
  },
  'cloud-enter'() { cloud.info.mode = 'login'; view.account = true; render(); },
  'cloud-back'() { view.account = false; render(); },
  async 'gemini-remove'() {
    ++geminiAttempt;
    await api('gemini-key',{remove:true});
    geminiConnected=false;
    geminiFeedback={phase:'idle',message:'Disconnected. Your key has been cleared. Local study help is available.'};
    modules.forEach(module => module.refreshCapabilities?.());
    update(s => { s.cloud=false; });
    toast('Gemini disconnected.');
  },
}, local.actions, ...modules.map(module => module.actions));
const forms = Object.assign({
  welcome(data) {
    const id = buddies[view.pick]?.starter!==false && buddies[view.pick] ? view.pick : 'hello_kitty';
    if (cloud.info.hosted && cloud.info.phase==='guest') {
      view.pendingBuddy={id,name:data.name.trim()}; view.account=true; cloud.info.mode='register-password'; render(); return;
    }
    view.setup=true; view.setupStep=1;
    update(s => { s.buddy = id; s.theme = buddies[id].type; s.name = data.name.trim() || 'Student'; if (!s.owned.includes(id)) s.owned.push(id); });
  },
  profile(data) {
    const {sunny,akshu,...profile}=data;
    for(const value of [sunny,akshu]) if(value && !/^[\p{L}\p{N} .'-]{1,24}$/u.test(value.trim())) throw new Error('Buddy names may contain letters, numbers, spaces, dots, apostrophes or hyphens (24 characters max).');
    update(s => Object.assign(s, { ...profile, name:data.name.trim() || 'Student', weeklyHours:Number(data.weeklyHours), motion:data.motion==='true',chibiNames:{chibi_boy:sunny?.trim() || 'Sunny',chibi_girl:akshu?.trim() || 'Akshu'} }));
    toast('Settings saved.');
  },
  async 'gemini-connect'({key},form) {
    if(geminiFeedback.phase==='connecting') return;
    const attempt=++geminiAttempt;
    geminiFeedback={phase:'connecting',message:'Connecting to Google… Testing your key. This can take up to 30 seconds.'};
    showGeminiStatus();
    try {
      await api('gemini-key',{key});
      if(attempt!==geminiAttempt) return;
      geminiConnected=true;
      geminiFeedback={phase:'connected',message:'Connected successfully. Your personal Gemini key is ready in Buddy chat.'};
      form?.reset();
      modules.forEach(module => module.refreshCapabilities?.());
      update(s => { s.cloud=true; });
      toast('Your Gemini key is connected. Open Buddy chat.');
    } catch(err) {
      if(attempt!==geminiAttempt) return;
      geminiFeedback={phase:'error',message:describeError(err)};
      showGeminiStatus();
    } finally {if(attempt===geminiAttempt) showGeminiStatus();}
  },
  'cloud-change-password': data => cloud.changePassword(data),
  'cloud-delete-account': data => cloud.deleteAccount(data),
}, local.forms, ...modules.map(module => module.forms));

function onboarding() {
  const id = view.pick || 'hello_kitty';
  const group = view.buddyGroup || buddies[id].series || 'original';
  return `<main class="welcome">
    <section class="welcome-showcase ${buddies[id].tint}">
      <div class="brand">${brandMark}${brandName}</div>
      <div class="welcome-art"><div class="orb"></div>${sprite(id, 'welcome-sprite')}<span class="art-star star-left">★</span><span class="art-star star-right">★</span></div>
      <div class="welcome-caption"><strong>${buddies[id].name}</strong><span>${buddies[id].trait}</span></div>
    </section>
    <section class="welcome-panel"><form data-form="welcome">
      <h1>Choose your<br>study partner</h1>
      <p>Plan your college week, study together, and earn stars to make your buddy’s space your own.</p>
      <div class="buddy-groups" role="tablist" aria-label="Character collections">${buddyCollections.map(([key,label]) => `<button type="button" role="tab" aria-selected="${group === key}" data-action="buddy-group" data-value="${key}">${label}</button>`).join('')}</div>
      <div class="pick-grid">${Object.entries(buddies).filter(([,item]) => item.starter!==false && (item.series || 'original') === group).map(([key, item]) => `<button type="button" class="pick ${item.tint}" data-action="choose-buddy" data-value="${key}" aria-pressed="${id === key}">${sprite(key)}<strong>${item.name}</strong><span>${item.series ? buddyCollections.find(([series]) => series === item.series)?.[1] : item.type === 'cozy' ? 'Cozy' : 'Arcade'}</span></button>`).join('')}</div>
      <details class="welcome-help"><summary>How does Little Lilac work?</summary><p>Add your college timetable, exams, and tasks. Finish study sessions and practice to earn stars, then unlock characters and room items. The About page has the full guide.</p></details>
      ${field('Your name', 'name', view.name || '', 'text', 'maxlength="35" autocomplete="given-name" placeholder="What should your buddy call you?"')}
      <button class="btn primary welcome-submit" type="submit">${cloud.info.phase === 'guest' ? 'Create an account' : 'Start studying'}</button>
      ${cloud.info.phase==='guest' ? button('Already have an account? Sign in','cloud-enter','','quiet') : ''}
    </form></section>
  </main>`;
}

function settings() {
  return `${heading('Settings','Make your study space feel like yours.')}
    <section class="card settings-card">${boxHead('Student profile')}
    <form class="form-grid" data-form="profile">
      ${field('Name','name',state.name,'text','required maxlength="35"')}${field('College','college',state.college,'text','maxlength="100"')}
      ${field('Degree or branch','degree',state.degree,'text','maxlength="100"')}${field('Year or semester','semester',state.semester,'text','maxlength="50"')}
      ${field('Learning objective','goal',state.goal,'text','maxlength="150"')}${field('Weekly study goal (hours)','weeklyHours',state.weeklyHours,'number','min="1" max="80" required')}
      ${select('Theme','theme',[['cozy','Cozy pastels'],['arcade','Arcade greens']],state.theme)}
      ${select('Appearance','mode',[['light','Light'],['dark','Dark']],state.mode)}
      ${select('Character motion','motion',[['true','Animated'],['false','Still']],String(state.motion))}
      ${field('Chibi boy name','sunny',state.chibiNames?.chibi_boy || 'Sunny','text','maxlength="24"')}${field('Chibi girl name','akshu',state.chibiNames?.chibi_girl || 'Akshu','text','maxlength="24"')}
      ${submit('Save settings')}
    </form></section>
    ${cloud.info.hosted ? `<section class="card settings-card">${boxHead('Your personal Gemini connection')}<p id="gemini-status">Checking your connection…</p><p>Connect your own free-tier Google AI Studio key. After a successful connection, your key is saved in a private Firestore record for your account so it works on your signed-in devices. It is not included in planner backups or shared with other students. Firebase project administrators can access this record. Your own Gemini quota is used.</p><p><a class="text-link" href="https://aistudio.google.com/api-keys" target="_blank" rel="noopener noreferrer">Get a key from Google AI Studio</a>. Use a free-tier project without billing. Google may use free-tier prompts to improve products; avoid sensitive information.</p><form class="stack" data-form="gemini-connect"><label>Your Gemini API key<input name="key" type="password" autocomplete="off" required placeholder="Paste your own key"></label>${submit('Connect my key')}</form>${button('Disconnect my key','gemini-remove','','quiet danger')}<small>Connecting sends a short test request to your Gemini quota. Local study help works without a key.</small></section>` : `<section class="card settings-card">${boxHead('Gemini study explanations')}<p id="gemini-status">Checking Gemini connection…</p><p>Add a free tier API key from Google AI Studio. The key stays on this computer and is only used by the local server. When connected, Gemini can explain topics and answer questions using relevant excerpts from your notes. Free tier access has changing usage limits; this app does not configure paid billing or paid-only models.</p><p class="muted">Google’s Gemini API free tier may use submitted prompts and responses to improve its products. Don’t send passwords or private personal information. Choose “No notes” in Buddy chat when you want to keep your class notes out of a request.</p><form class="stack" data-form="gemini-connect"><label>Gemini API key<input name="key" type="password" autocomplete="off" required placeholder="Paste your key"></label>${submit('Connect Gemini')}</form>${button('Remove saved key','gemini-remove','','quiet danger')}</section>`}
    ${cloud.info.hosted ? `<section class="card settings-card">${boxHead('Account security')}
      <p>Change the password you use to sign in. Enter your current password to confirm it’s you.</p>
      ${cloud.info.passwordMessage ? `<p class="connection-status ${cloud.info.passwordError ? 'error' : 'connected'}" role="${cloud.info.passwordError ? 'alert' : 'status'}">${esc(cloud.info.passwordMessage)}</p>` : ''}
      <form class="stack password-change-form" data-form="cloud-change-password">
        ${field('Current password','currentPassword','','password','required autocomplete="current-password"')}
        ${field('New password','newPassword','','password','required minlength="8" autocomplete="new-password"')}
        ${field('Confirm new password','confirmPassword','','password','required minlength="8" autocomplete="new-password"')}
        ${submit('Change password')}
      </form>
      <p class="muted">Forgot your current password? Log out, then use Forgot password on the sign-in screen.</p>
    </section>` : ''}
    <section class="card settings-card">${boxHead('Your data')}<p>${cloud.info.hosted ? 'Your planner and progress sync to Firestore through your Little Lilac account.' : 'Your planner, stars, notes, and chat history live in this browser. Study rooms share the goal, meeting time, and check-ins with joined members on the same server.'}</p>
    ${button('Open guided setup','setup-open')}${cloud.info.hosted ? button('Log out','cloud-signout','','secondary','logout') : ''}</section>
    ${cloud.info.hosted ? `<section class="card settings-card danger-zone">${boxHead('Delete account')}<p>This permanently removes your account, planner, notes, chat history, stars, purchases, and saved Gemini key. Your posts and membership in joined study rooms are removed; shared rooms hosted for other members remain available to them. Download a backup first if you want a copy.</p>${cloud.info.deleteMessage ? `<p class="connection-status ${cloud.info.deleteError ? 'error' : 'connected'}" role="alert">${esc(cloud.info.deleteMessage)}</p>` : ''}<form class="stack" data-form="cloud-delete-account">${field('Current password (email accounts only)','currentPassword','','password','autocomplete="current-password"')}${field('Type DELETE to confirm','confirmation','','text','required autocomplete="off"')}${submit('Delete my account and data')}</form><small>Google users must sign in again shortly before deleting their account.</small></section>` : ''}${local.dataPanel()}`;
}

function about() {
  return `${heading('About Little Lilac','A quick guide to planning your college week and growing with your buddy.')}
    <div class="two-col"><section class="card">${boxHead('Start your study plan')}
      <p>Choose a study partner, then add your college subjects and weekly class periods in <a class="text-link" href="#timetable">Timetable</a>. Mark each class in <a class="text-link" href="#attendance">Attendance</a>.</p>
      <p>Put exams, holidays, and deadlines on the <a class="text-link" href="#exams">calendar</a>. Add study tasks and run the <a class="text-link" href="#focus">focus timer</a> to log your study time.</p></section>
      <section class="card">${boxHead('Learn with your buddy')}
      <p>Use <a class="text-link" href="#learn">Learn</a> for practice questions, a skill roadmap, useful resources, and project ideas. Add lecture material to <a class="text-link" href="#notes">Study space</a>, then ask your buddy about it in <a class="text-link" href="#chat">Buddy chat</a>.</p>
      <p>Create a room in <a class="text-link" href="#mates">Study mates</a> to share a goal and check in together.</p></section></div>
    <section class="card">${boxHead('How to earn stars')}<div class="star-guide">
      <div><strong>+3</strong><span>Finish a study task. Each task rewards once.</span></div>
      <div><strong>+1 per 5 min</strong><span>Complete a focus timer. Minutes round up to the next star.</span></div>
      <div><strong>+5 each</strong><span>Reach 60% and 80% marks in a subject. Each milestone rewards once per subject.</span></div>
      <div><strong>+4</strong><span>Finish practice questions. Rewards once per skill each day.</span></div>
      <div><strong>+5</strong><span>Mark a roadmap skill Done. Each skill rewards once.</span></div>
    </div><p>Open the star button at the top of any page to claim your rewards. A small dot appears when stars are waiting. Your existing star balance stays available to spend.</p></section>
    <section class="card">${boxHead('Spend stars and interact')}<p>Open the <a class="text-link" href="#buddy">Buddy room</a> to preview and unlock characters, outfits, accessories, decor, and homes. Each buddy remembers its outfit. You can wear an accessory with it and equip one decor item and one home. Try Wave, Cheer, Study, Send love, Dance, Rest, and High five. Turn motion off in Settings whenever you prefer.</p></section>
    <section class="card">${boxHead('Set up, plan, and back up')}<p>Use guided setup in Settings to add college details, goals, subjects, and a first class. Today suggests study slots around college periods and holidays; review and accept a slot to add it to your study tasks.</p><p>Settings also lets you download and restore a local backup. Backups include your planner, notes, conversations, stars, and purchases. Running timers, room memberships, and API keys are excluded.</p></section>
    <section class="card">${boxHead('Gemini and your data')}<p id="about-gemini">${geminiConnected === null ? 'Checking Gemini connection…' : geminiConnected ? 'Gemini connected. Open Buddy chat for explanations and questions about your notes.' : 'Gemini is not connected. Open Settings to add a free tier API key.'}</p><p>${cloud.info.hosted ? 'Your planner and progress sync with your account.' : 'Your planner, notes, stars, and conversations are saved in this browser. Study rooms are shared through the local server.'}</p></section>`;
}

function render() {
  setChibiNames(state.chibiNames);
  if (cloud.info.phase==='loading' || cloud.info.hosted && !['guest','ready'].includes(cloud.info.phase) || cloud.info.phase==='guest' && view.account) { app.innerHTML=cloud.panel(); return; }
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.dataset.mode = state.mode;
  document.documentElement.dataset.motion = String(state.motion);
  if (!state.buddy) { app.innerHTML = onboarding(); return; }
  if (view.setup) { app.innerHTML=local.setupPanel(); return; }
  const page = route();
  const navLinks = (start, end) => nav.slice(start, end).map(([id, label, glyph]) =>
    `<a href="#${id}" ${id === page ? 'class="active" aria-current="page"' : ''}>${icon(glyph)}<span>${label}</span></a>`).join('');
  app.innerHTML = `<div class="shell">
    <aside class="sidebar" aria-label="Little Lilac navigation">
      <a class="brand" href="#today">${brandMark}${brandName}</a>
      <nav class="nav-main" aria-label="Planner"><p>Planner</p>${navLinks(0,5)}</nav>
      <nav class="nav-main" aria-label="Study tools"><p>Study tools</p>${navLinks(5,10)}</nav>
      <div class="sidebar-bottom"><nav class="nav-main" aria-label="Preferences">${navLinks(10)}</nav>
      <div class="user">${sprite(state.buddy,'avatar')}<div><strong>${esc(state.name)}</strong><small>${esc(state.semester || 'Student workspace')}</small></div></div></div>
    </aside>
    <div class="workspace"><header class="topbar"><div class="top-left"><button class="icon-button menu-button" data-action="menu" aria-label="Toggle navigation">${icon('menu')}</button><span>${nav.find(([id]) => id === page)?.[1]}</span></div>
      <div class="top-actions"><a href="#settings" class="gemini-chip ${geminiConnected ? '' : 'offline'}" aria-label="Gemini ${geminiConnected ? 'connected' : 'not connected'}">${geminiConnected === null ? 'Checking Gemini' : geminiConnected ? 'Gemini connected' : 'Gemini off'}</a><button type="button" class="stars" data-action="open-rewards">${icon('star', 18)} <strong>${state.stars}</strong><span> stars</span></button>${cloud.info.hosted ? `<button type="button" class="icon-button logout-button" data-action="cloud-signout" aria-label="Log out" title="Log out">${icon('logout')}</button>` : ''}</div></header>
      <main class="content" id="main">${cloud.info.hosted ? `<div class="cloud-bar"><span id="cloud-sync" role="status" data-error="${Boolean(cloud.info.error)}">${esc(cloud.info.status)}</span><div id="cloud-sync-tools" ${cloud.info.error ? '' : 'hidden'}>${button('Retry sync','cloud-sync-retry','','quiet')}${button('Download draft','cloud-sync-download','','quiet')}${button('Reload saved version','cloud-sync-reload','','quiet')}</div></div>` : ''}${pages[page]?.() || ''}</main>
    </div></div>`;
  modules.forEach(module => module.afterRender?.(page));
  syncClaimButton();
  showGeminiStatus();
}

document.addEventListener('click', async event => {
  const target = event.target.closest('[data-action]');
  if (!target || target instanceof HTMLSelectElement || target instanceof HTMLInputElement) return;
  const action = actions[target.dataset.action];
  if (!action) return;
  try { await action(target.dataset.value, target); }
  catch (err) { toast(describeError(err), true); }
});
document.addEventListener('change', async event => {
  const target = event.target;
  const action = actions[target.dataset.action];
  if (!action) return;
  try { await action(target.value, target); }
  catch (err) { toast(describeError(err), true); }
});
document.addEventListener('submit', async event => {
  const form = event.target;
  const handle = forms[form.dataset.form];
  if (!handle) return;
  event.preventDefault();
  const control = event.submitter;
  if (control) control.disabled = true;
  try { await handle(Object.fromEntries(control ? new FormData(form,control) : new FormData(form)), form); }
  catch (err) { toast(describeError(err), true); }
  finally { if (control) control.disabled = false; }
});
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
window.addEventListener('storage', event => { if (!cloud.info.hosted && event.key === KEY) { state = load(); render(); } });

const cloud = account({ render, toast,
  currentState:() => state,
  localCopy:() => { const copy=load(); return copy.buddy ? copy : null; },
  restore(data) {
    state = { ...blank(), ...data };
    if (repairLegacyOutfits(state)) cloud.stage(state);
    const pending = view.pendingBuddy;
    delete view.pendingBuddy; view.account=false;
    if (!state.buddy && pending) { view.pick=pending.id; forms.welcome({name:pending.name}); }
    else render();
  },
  onSignOut() {
    state=blank();geminiConnected=false;geminiFeedback={phase:'idle',message:''};++geminiAttempt;
    dialog.close();document.querySelector('.reward-pop')?.remove();
    for (const key of Object.keys(view)) delete view[key];
    modules.forEach(module => module.reset?.());
  },
});
Object.assign(actions,cloud.actions);
Object.assign(forms,cloud.forms);
if (!cloud.info.hosted && !localStorage.getItem(KEY)) localStorage.setItem(KEY, JSON.stringify(state));
render();
void cloud.start();

// Hosted pages use content-hashed bundles. Check the current index so open tabs
// pick up a new release without interrupting a form, chat reply, or unsaved draft.
const loadedBundle = document.querySelector('script[type="module"][src^="/app-"]')?.getAttribute('src');
let pendingBundle = '';
let checkingVersion = false;
function refreshWhenSafe() {
  if (!pendingBundle || pendingBundle === loadedBundle) return;
  const editing = document.activeElement?.matches('input, textarea, select, [contenteditable="true"]');
  if (cloud.info.dirty || view.chatBusy || dialog.open || editing) return;
  location.reload();
}
async function checkVersion() {
  if (!cloud.info.hosted || !loadedBundle || checkingVersion || document.visibilityState === 'hidden') return;
  checkingVersion = true;
  try {
    const response = await fetch(`/?studybuddy_version=${Date.now()}`, {cache:'no-store'});
    if (!response.ok) return;
    const latest = (await response.text()).match(/src="(\/app-[a-f0-9]{12}\.js)"/i)?.[1];
    if (!latest || latest === loadedBundle) return;
    pendingBundle = latest;
    let banner = document.querySelector('#update-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'update-banner';
      banner.setAttribute('role','status');
      banner.innerHTML = '<span>A Little Lilac update is ready.</span><button type="button">Refresh now</button>';
      banner.querySelector('button').addEventListener('click', () => {
        if (cloud.info.dirty) toast('Finish syncing your changes before refreshing.', true);
        else location.reload();
      });
      document.body.append(banner);
    }
    refreshWhenSafe();
  } catch { /* Offline tabs check again when the connection returns. */ }
  finally { checkingVersion = false; }
}
if (loadedBundle) {
  setInterval(checkVersion, 60_000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void checkVersion(); });
  window.addEventListener('focus', () => void checkVersion());
  window.addEventListener('online', () => void checkVersion());
  document.addEventListener('focusout', () => setTimeout(refreshWhenSafe, 0));
}
function showGeminiStatus() {
  const busy=geminiFeedback.phase==='connecting';
  const label=document.querySelector('#gemini-status');
  if(label) {
    label.className='connection-status '+geminiFeedback.phase;
    label.setAttribute('role',geminiFeedback.phase==='error'?'alert':'status');
    label.setAttribute('aria-live','polite');
    label.textContent=geminiFeedback.message || (geminiConnected===null?'Checking your connection…':geminiConnected?'Connected. Gemini is ready in Buddy chat.':'Not connected. Paste your own key below, then select Connect my key.');
  }
  const form=document.querySelector('[data-form="gemini-connect"]');
  if(form) {
    form.setAttribute('aria-busy',String(busy));
    const submit=form.querySelector('[type="submit"]');
    if(submit) {submit.disabled=busy;submit.textContent=busy?'Connecting…':geminiFeedback.phase==='error'?'Try connection again':geminiConnected?'Replace my key':'Connect my key';}
    const input=form.querySelector('[name="key"]');if(input) input.disabled=busy;
  }
  const chip=document.querySelector('.gemini-chip');
  if (chip) {
    chip.textContent=busy?'Gemini connecting…':geminiFeedback.phase==='error'?'Gemini connection error':geminiConnected ? 'Gemini connected' : 'Gemini off';
    chip.classList.toggle('offline',!geminiConnected);
    chip.setAttribute('aria-label',busy?'Gemini connecting':geminiFeedback.phase==='error'?'Gemini connection error':`Gemini ${geminiConnected ? 'connected' : 'not connected'}`);
  }
  const guide=document.querySelector('#about-gemini');
  if (guide) guide.textContent=geminiConnected ? 'Gemini connected. Open Buddy chat for explanations and questions about your notes.' : 'Gemini is not connected. Open Settings to add a free tier API key.';
}
window.addEventListener('study-buddy-gemini-status',event=>{
  geminiStatusRevision++;
  geminiConnected=Boolean(event.detail.connected);
  geminiFeedback=event.detail.error ? {phase:'error',message:event.detail.error} : {phase:geminiConnected?'connected':'idle',message:geminiConnected?'Your personal Gemini key is connected on this device.':''};
  modules.forEach(module=>module.refreshCapabilities?.());
  showGeminiStatus();
  if(route()==='chat') render();
});
const initialGeminiRevision=geminiStatusRevision;
void api('status').then(status => { if(initialGeminiRevision!==geminiStatusRevision)return;geminiConnected=Boolean(status.gemini); showGeminiStatus(); }).catch(error => { if(initialGeminiRevision!==geminiStatusRevision)return;geminiConnected=false; geminiFeedback={phase:'error',message:describeError(error)}; showGeminiStatus(); });

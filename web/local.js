import { buddies, shop, DAY, uuid, today, dateOffset, esc, field, select, submit, button, boxHead, sprite } from './ui.js';
import { skills } from './curriculum.js';
import { outfitFits } from './wardrobe.js';

export function validateBackup(file, defaults) {
  if (!['Study Buddy','Little Lilac by Akshu'].includes(file?.app) || file.version !== 1 || !file.state || typeof file.state !== 'object') throw new Error('Choose a Little Lilac backup, version 1.');
  const data = file.state;
  const fail = () => { throw new Error('The backup contains invalid planner data. Your current planner has not changed.'); };
  function inspect(value, depth = 0) {
    if (depth > 15) fail();
    if (typeof value === 'number' && !Number.isFinite(value)) fail();
    if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) {
      if (['__proto__', 'prototype', 'constructor'].includes(key)) fail();
      inspect(item, depth + 1);
    }
  }
  inspect(data);
  const out = { ...defaults };
  for (const [key, value] of Object.entries(defaults)) {
    if (!(key in data)) continue;
    const incoming = data[key];
    if (value === null) continue;
    if (Array.isArray(value) ? !Array.isArray(incoming) : typeof value !== typeof incoming || incoming === null || Array.isArray(incoming)) fail();
    out[key] = incoming;
  }
  if (out.buddy && !buddies[out.buddy] || !['cozy','arcade'].includes(out.theme) || !['light','dark'].includes(out.mode)) fail();
  if (!Number.isInteger(out.stars) || out.stars < 0 || !Number.isFinite(out.weeklyHours) || out.weeklyHours < 1 || out.weeklyHours > 80) fail();
  const stringFields = { courses:['id','name'], classes:['id','course','start','end'], tasks:['id','title','date'], events:['id','title','kind','date'], marks:['id','title','date'], sessions:['id','title','date'], rewards:['id','title','date'], notes:['id','name'], threads:['id','title'], roomCodes:['code','title'], attempts:['id','skill','date'] };
  for (const [list, fields] of Object.entries(stringFields)) {
    if (out[list].length > 20000) fail();
    const ids = new Set();
    for (const item of out[list]) {
      if (!item || fields.some(key => typeof item[key] !== 'string')) fail();
      if (ids.has(item.id || item.code)) fail();
      ids.add(item.id || item.code);
      if (item.date && !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) fail();
      for (const key of ['course','room','teacher','notes','source','planKey','difficulty']) if (key in item && typeof item[key] !== 'string') fail();
      if ('done' in item && typeof item.done !== 'boolean') fail();
    }
  }
  for (const item of [...out.tasks, ...out.sessions]) if (!Number.isFinite(item.minutes) || item.minutes < 1 || item.minutes > 180) fail();
  for (const item of out.classes) if (!/^[0-2]\d:[0-5]\d$/.test(item.start) || !/^[0-2]\d:[0-5]\d$/.test(item.end) || item.end <= item.start || !Number.isInteger(Number(item.day)) || Number(item.day) < 0 || Number(item.day) > 6) fail();
  for (const item of out.rewards) if (!Number.isSafeInteger(item.stars) || 'claimed' in item && typeof item.claimed!=='boolean' || item.claimed===false && item.stars<=0 || 'claimedAt' in item && typeof item.claimedAt!=='string') fail();
  for (const item of out.marks) if (!Number.isFinite(item.earned) || !Number.isFinite(item.total) || item.total <= 0 || item.earned < 0 || item.earned > item.total) fail();
  for (const note of out.notes) if (!Array.isArray(note.pages) || note.pages.some(page => !page || typeof page.text !== 'string')) fail();
  for (const thread of out.threads) if (!Array.isArray(thread.messages) || thread.messages.some(m => !m || !['user','buddy'].includes(m.role) || typeof m.text !== 'string')) fail();
  for (const attempt of out.attempts) if (!skills[attempt.skill] || !Array.isArray(attempt.review) || attempt.review.some(row => !row || typeof row.question !== 'string' || typeof row.answer !== 'string' || typeof row.expected !== 'string' || typeof row.feedback !== 'string')) fail();
  for (const dict of [out.levels,out.roadmap,out.projects]) if (Object.values(dict).some(v => typeof v !== 'string')) fail();
  if (out.savedResources.some(v => typeof v !== 'string') || out.owned.some(v => typeof v !== 'string')) fail();
  for (const value of Object.values(out.attendance)) if (!value || typeof value.date !== 'string' || typeof value.course !== 'string' || !['Present','Late','Absent'].includes(value.status)) fail();
  out.owned = [...new Set(out.owned.filter(id => shop.some(item => item.id === id)))];
  if (out.buddy && !out.owned.includes(out.buddy)) out.owned.push(out.buddy);
  for (const [key, type] of [['wear','wear'],['room','room'],['home','home']]) if (out[key] && (!out.owned.includes(out[key]) || !shop.some(item => item.id === out[key] && item.type === type))) out[key] = '';
  out.outfits = Object.fromEntries(Object.entries(out.outfits || {}).filter(([buddy, id]) =>
    out.owned.includes(buddy) && out.owned.includes(id) && outfitFits(shop.find(item => item.id === id), buddy)
  ));
  out.timer = null; out.token = uuid(); out.roomCodes = []; // Room memberships belong to this server/browser token.
  return out;
}

export function localTools(ctx, { blank, replace }) {
  const { view, update, open, close, toast, render } = ctx;
  let pending;
  function download() {
    const data = { app:'Little Lilac by Akshu', version:1, exportedAt:new Date().toISOString(), state:{...ctx.s, timer:null, token:'', roomCodes:[]} };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)], {type:'application/json'}));
    const a = document.createElement('a'); a.href=url; a.download=`little-lilac-${today()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
    update(s => { s.lastBackup = new Date().toISOString(); });
    toast('Backup downloaded. Keep it somewhere safe.');
  }
  function dataPanel() {
    if(ctx.hosted) return `<section class="card settings-card">${boxHead('Account backups')}<p>Your planner, notes, conversations, stars, and purchases sync to your signed-in account. Downloads contain personal study data; store them privately.</p>${button('Download backup','backup-download','','primary')}<form class="stack" data-form="backup-select"><label>Restore a backup<input name="backup" type="file" accept=".json,application/json" required></label>${submit('Review backup')}</form><small>Restore replaces the current account planner after confirmation. API credentials and room memberships are excluded.</small></section>`;
    return `<section class="card settings-card">${boxHead('Local data & backups')}<p>Your planner, notes, conversations, stars, and purchases are saved in this browser at this app address. Clearing browser data removes them. Back up before switching browsers or computers.</p><p>Shared study rooms live on this computer’s server. Gemini’s key stays on this computer, outside the backup.</p><small>${ctx.s.lastBackup ? `Last backup download: ${esc(new Date(ctx.s.lastBackup).toLocaleString())}` : 'No backup downloaded yet.'}</small><div class="actions">${button('Download backup','backup-download','','primary')}${button('Clear local planner','data-clear-confirm','','danger')}</div><form class="stack" data-form="backup-select"><label>Restore a backup<input name="backup" type="file" accept=".json,application/json" required></label>${submit('Review backup')}</form><small>Restoring replaces this browser’s planner after you confirm. Running timers and room memberships are excluded.</small></section>`;
  }
  function setupPanel() {
    const step = view.setupStep || 1;
    const draft = view.setupDraft || ctx.s;
    return `<main class="account-view"><section class="card setup-card"><div class="setup-buddy">${sprite(ctx.s.buddy,'avatar')}<span>Make yourself at home · Step ${step} of 2</span></div><h1>${step === 1 ? 'Your college, your pace' : 'Build your first college week'}</h1><p>${step === 1 ? 'Tell your buddy what you’re working towards.' : 'Add subjects and one weekly class. You can add the rest in Timetable.'}</p><form class="stack" data-form="local-setup">
      ${step === 1 ? `${field('College','college',draft.college,'text','maxlength="100"')}${field('Degree or branch','degree',draft.degree,'text','maxlength="100"')}${field('Year or semester','semester',draft.semester,'text','maxlength="50"')}${field('Study goal','goal',draft.goal,'text','maxlength="150"')}${field('Weekly study goal (hours)','weeklyHours',draft.weeklyHours,'number','required min="1" max="80"')}` : `<label>Subjects, one per line<textarea name="subjects" rows="4" maxlength="1000" placeholder="Mathematics&#10;Physics&#10;Computer Science">${esc(ctx.s.courses.map(c => c.name).join('\n'))}</textarea></label>${select('First class day','day',DAY.map((d,i) => [i,d]),1)}${field('Start time','start','09:00','time','required')}${field('End time','end','10:00','time','required')}<small>The first subject above is used for this class. Leave subjects empty to add your timetable later.</small>`}
      ${submit(step === 1 ? 'Next: subjects & timetable' : 'Finish setup')}</form><div class="actions">${step === 2 ? button('Back','setup-back','','quiet') : ''}${button('Do this later','setup-skip','','quiet')}</div></section></main>`;
  }
  return {
    dataPanel, setupPanel,
    actions: {
      'setup-open'() { view.setup=true; view.setupStep=1; render(); },
      'setup-back'() { view.setupStep=1; render(); },
      'setup-skip'() { view.setup=false; update(s => { s.setupComplete=true; }); },
      'backup-download':download,
      'backup-cancel'() { pending=null; close(); },
      'backup-restore'() { if (!pending) return; replace(pending); pending=null; close(); toast('Backup restored.'); },
      'data-clear-confirm'() { open('Clear this local planner?',`<p>This removes your planner, notes, conversations, stars, and purchases from this browser. Download a backup first if you want to keep them. Shared server rooms and the Gemini key stay on this computer.</p>${button('Download backup','backup-download')}<form class="stack" data-form="data-clear">${field('Type CLEAR to confirm','confirmation','','text','required autocomplete="off"')}${submit('Clear local planner')}</form>`); },
    },
    forms: {
      async 'backup-select'(_, form) {
        const file=form.elements.backup.files[0];
        if (!file || file.size > 5*1024*1024) throw new Error('Choose a Little Lilac JSON backup under 5 MB.');
        let data; try { data=JSON.parse(await file.text()); } catch { throw new Error('This file is not valid JSON.'); }
        pending=validateBackup(data,blank());
        open('Restore this backup?',`<p>Replace your current local planner with <strong>${esc(pending.name || 'Student')}’s</strong> backup?</p><p>${pending.courses.length} subjects · ${pending.tasks.length} tasks · ${pending.notes.length} notes · ${pending.stars} stars</p><p>Download your current planner first if you need to keep it.</p><div class="actions">${button('Download current backup','backup-download')}${button('Cancel','backup-cancel')}${button('Restore backup','backup-restore','','primary')}</div>`);
      },
      'data-clear'({confirmation}) { if (confirmation !== 'CLEAR') throw new Error('Type CLEAR exactly to confirm.'); replace(blank()); close(); toast('Local planner cleared.'); },
      'local-setup'(data) {
        if ((view.setupStep || 1) === 1) {
          if (Number(data.weeklyHours)<1 || Number(data.weeklyHours)>80) throw new Error('Choose 1–80 hours.');
          view.setupDraft=data; view.setupStep=2; render(); return;
        }
        const names=[...new Set(data.subjects.split('\n').map(n => n.trim()).filter(Boolean))];
        if (names.length>20 || names.some(n => n.length>80)) throw new Error('Add up to 20 subjects with names under 80 characters.');
        if (names.length && data.end <= data.start) throw new Error('The class must end after it starts.');
        update(s => {
          Object.assign(s,view.setupDraft,{weeklyHours:Number(view.setupDraft.weeklyHours),setupComplete:true});
          for (const name of names) if (!s.courses.some(c => c.name.toLowerCase() === name.toLowerCase())) s.courses.push({id:uuid(),name});
          const course=s.courses.find(c => c.name === names[0]);
          if (course && !s.classes.some(c => c.course===course.id && Number(c.day)===Number(data.day) && c.start===data.start)) s.classes.push({id:uuid(),course:course.id,day:Number(data.day),start:data.start,end:data.end,room:'',teacher:''});
        },false);
        view.setup=false; view.setupDraft=null; render(); toast('Your study space is ready. Add more periods in Timetable.');
      },
    },
  };
}

export function revisionSuggestions(state) {
  const suggestions=[];
  const pending=state.tasks.filter(t => !t.done && !t.planKey?.startsWith('exam-') && t.date <= dateOffset(7)).sort((a,b) => a.date.localeCompare(b.date));
  const exams=state.events.filter(e => e.kind==='Exam' && e.date>=today() && e.date<=dateOffset(21)).sort((a,b) => a.date.localeCompare(b.date));
  for (const e of exams) suggestions.push({key:`exam-${e.id}`, title:`Revise for ${e.title}`, course:e.course, deadline:e.date, reason:`Exam on ${e.date}`, minutes:25});
  for (const t of pending) suggestions.push({key:`task-${t.id}`,title:t.title,course:t.course,deadline:t.date,reason:`${t.date < today() ? 'Overdue task' : 'Task due '+t.date}`,minutes:t.minutes,task:t.id});
  const allocated=state.tasks.filter(t => !t.done && Number.isFinite(t.plannedStart)).map(t => ({date:t.date,start:t.plannedStart,end:t.plannedStart+t.minutes}));
  const now=new Date(); const nowMinutes=now.getHours()*60+now.getMinutes();
  const toMinutes=t => Number(t.split(':')[0])*60+Number(t.split(':')[1]);
  for (const suggestion of suggestions.slice(0,5)) {
    const accepted=state.tasks.find(t => t.planKey===suggestion.key && Number.isFinite(t.plannedStart));
    if (accepted) { Object.assign(suggestion,{date:accepted.date,start:accepted.plannedStart,end:accepted.plannedStart+accepted.minutes}); continue; }
    for (let offset=0;offset<7;offset++) {
      const date=dateOffset(offset); if (date>suggestion.deadline && suggestion.deadline>=today()) break;
      if (state.events.some(e => e.kind==='Holiday' && e.date===date)) continue;
      const day=new Date(date+'T12:00:00').getDay();
      for (let start=9*60;start+suggestion.minutes<=21*60;start+=30) {
        const end=start+suggestion.minutes;
        if (!offset && start<=nowMinutes) continue;
        if (state.classes.some(c => Number(c.day)===day && start<toMinutes(c.end)+15 && end>toMinutes(c.start)-15)) continue;
        if (allocated.some(slot => slot.date===date && start<slot.end+10 && end>slot.start-10)) continue;
        suggestion.date=date; suggestion.start=start; suggestion.end=end; allocated.push(suggestion); break;
      }
      if (suggestion.date) break;
    }
  }
  return suggestions.slice(0,5);
}

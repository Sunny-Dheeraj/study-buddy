import { buddies, DAY, isoDate, today, dateOffset, formatDate, time, icon, esc, uuid, heading, boxHead, button, link, empty, sprite, field, select, submit } from './ui.js';
import { revisionSuggestions } from './local.js';
import { parseTimetable } from './timetable-import.js';

export function planner(ctx) {
  const { view, render, update, award, open, close, toast, go } = ctx;
  const courses = () => ctx.s.courses.map(c => [c.id, c.name]);
  const subject = id => esc(ctx.s.courses.find(c => c.id === id)?.name || 'General study');
  const byDate = (a,b) => a.date.localeCompare(b.date);
  const weekDays = [1,2,3,4,5,6,0];
  const events = () => [...ctx.s.events].sort(byDate);
  const upcoming = kind => events().find(entry => entry.kind === kind && entry.date >= today());
  const daysUntil = date => Math.round((new Date(`${date}T12:00:00`) - new Date(`${today()}T12:00:00`)) / 864e5);
  const minutes = (includeActive = false) => {
    const recorded = ctx.s.sessions.filter(e => e.date >= dateOffset(-6)).reduce((total,e) => total + e.minutes, 0);
    if (!includeActive || !ctx.s.timer) return recorded;
    const active = ctx.s.timer;
    const elapsed = Math.floor(Math.max(0,Date.now() - (active.end - active.minutes * 60000)) / 60000);
    return recorded + Math.min(active.minutes,elapsed);
  };
  const subSelect = (selected, general = false) => select('Subject','course',general ? [['','General study'], ...courses()] : courses(),selected);
  const sign = (earn, msg) => toast(earn ? `${msg} ${earn} stars ready! Open the star button to claim.` : msg);
  const addCourse = button('Add subject','edit-course','','secondary','plus');

  function attendanceSummary(course) {
    const entries = Object.values(ctx.s.attendance).filter(entry => !course || entry.course === course);
    const present = entries.filter(entry => entry.status !== 'Absent').length;
    return { total:entries.length, present, percent:entries.length ? `${Math.round(present * 100 / entries.length)}%` : '—' };
  }

  function nextClass() {
    const now = new Date();
    const clock = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    const classes = [...ctx.s.classes].sort((a,b) => a.start.localeCompare(b.start));
    for (let offset = 0; offset <= 42; offset++) {
      const date = new Date(now.getFullYear(),now.getMonth(),now.getDate() + offset);
      const stamp = isoDate(date);
      if (ctx.s.events.some(event => event.kind === 'Holiday' && event.date === stamp)) continue;
      const entry = classes.find(period => Number(period.day) === date.getDay() && (offset || period.start >= clock));
      if (entry) return { ...entry, date:stamp };
    }
    return null;
  }

  function listTasks(limit) {
    const list = [...ctx.s.tasks].sort((a,b) => Number(a.done) - Number(b.done) || byDate(a,b)).slice(0,limit);
    return list.length ? `<div class="record-list">${list.map(task => `<div class="record">
      <button class="task-check ${task.done ? 'done' : ''}" data-action="toggle-task" data-value="${task.id}" aria-pressed="${task.done}" aria-label="${task.done ? 'Reopen' : 'Complete'} ${esc(task.title)}">${icon('check',16)}</button>
      <div class="record-content"><strong class="${task.done ? 'strike' : ''}">${esc(task.title)}</strong><small>${subject(task.course)} · ${task.minutes} min · ${formatDate(task.date)}${Number.isFinite(task.plannedStart) ? ' · '+String(Math.floor(task.plannedStart/60)).padStart(2,'0')+':'+String(task.plannedStart%60).padStart(2,'0') : ''}</small></div>
      ${button('Edit','edit-task',task.id,'quiet')}</div>`).join('')}</div>` : empty('Your study list is clear.', button('Add a task','edit-task'));
  }

  function activity() {
    const days = Array.from({length:7}, (_,i) => dateOffset(i-6));
    const goal = Number(ctx.s.weeklyHours) * 60;
    return `<div class="week-progress"><div><strong>${minutes()} min</strong><small> of ${goal} min goal</small></div><div class="progress"><span style="width:${Math.min(100, 100 * minutes() / goal)}%"></span></div></div>
      <div class="heatmap">${days.map(date => {
        const count = ctx.s.sessions.filter(session => session.date === date).reduce((sum,session) => sum + session.minutes,0);
        return `<div title="${formatDate(date)} · ${count} min"><span class="heat heat-${Math.min(4,Math.ceil(count/15))}"></span><small>${formatDate(date,{ weekday:'short' })}</small></div>`;
      }).join('')}</div>`;
  }

  function dashboard() {
    const next = nextClass();
    const exam = upcoming('Exam');
    const pending = ctx.s.tasks.filter(task => !task.done).length;
    const buddy = buddies[ctx.s.buddy] || buddies.mochi;
    const active = ctx.s.timer;
    const heroCopy = active
      ? `<span class="hero-label">FOCUS SESSION IN PROGRESS</span><h2 id="clock" aria-label="Time remaining">${clock(active)}</h2><p>${esc(active.title)} · ${subject(active.course)}</p><a class="btn primary" href="#focus">Open study timer</a> ${button('End session early','stop-focus','','quiet')}`
      : `<span class="hero-label">WITH ${buddy.name.toUpperCase()}</span><h2>Let’s make time<br>to study.</h2><p>${esc(buddy.greeting)}</p><a class="btn primary" href="#focus">${icon('timer',18)} Start focus session</a>`;
    return `<div class="dashboard-title"><div><p class="date-label">${formatDate(today(),{weekday:'long', day:'numeric', month:'long'})}</p><h1>Hi, ${esc(ctx.s.name)}!</h1></div>
        ${ctx.s.courses.length ? button('Add study task','edit-task','','secondary','plus') : button('Try a sample week','sample','','secondary')}</div>
      <section class="hero ${active ? 'hero-session-active' : ''}"><div class="hero-copy">${heroCopy}</div>
        <div class="hero-art"><div class="orb"></div><span class="art-star star-left">★</span><span class="art-star star-right">★</span>${sprite(ctx.s.buddy,'hero-sprite')}</div></section>
      <div class="stats-grid">
        ${stat('Next class','calendar','lavender',next ? subject(next.course) : '—',next ? `${formatDate(next.date)} · ${time(next.start)}` : 'Add your timetable','timetable')}
        ${stat('Attendance','attendance','mint',attendanceSummary().percent,'Across recorded classes','attendance')}
        ${stat('Study time','timer','peach',`${minutes(true)} min`,active ? 'Last 7 days, including this session' : 'Last 7 days','focus','today-study-time')}
        ${stat('Next exam','graph','rose',exam ? esc(exam.title) : '—',exam ? daysUntil(exam.date) ? `${formatDate(exam.date)} · In ${daysUntil(exam.date)} days` : 'Today' : 'Add an exam','exams')}
      </div><div class="two-col dashboard-bottom"><section class="card">${boxHead('Study tasks', link('View planner','focus'),`${pending} to do`)}${listTasks(4)}</section>
      <section class="card">${boxHead('Weekly activity',link('View timer','focus'))}${activity()}</section></div>
      ${!ctx.hosted && !ctx.s.setupComplete ? `<section class="card setup-reminder">${boxHead('Make this space yours',button('Set up my college week','setup-open'))}<p>Add your college details, subjects, and first weekly class.</p></section>` : ''}
      ${suggestionPanel()}`;
  }

  function suggestionPanel() {
    const suggestions=revisionSuggestions(ctx.s);
    const clockLabel=n => `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
    return `<section class="card">${boxHead('Your next study steps','','Suggested slots avoid college periods, 15 minutes around each class, holidays, and accepted study plans. Review them before adding.')}${suggestions.length ? suggestions.map(item => {
      const accepted=ctx.s.tasks.some(t => t.planKey===item.key || t.id===item.task && t.plannedStart);
      return `<div class="record"><div class="record-content"><strong>${esc(item.title)}</strong><small>${esc(item.reason)} · ${item.minutes} min</small><small>${item.date ? `${formatDate(item.date)} · ${clockLabel(item.start)}–${clockLabel(item.end)}` : 'No free slot found in the next 7 days. Adjust your timetable or plan manually.'}</small></div>${accepted ? '<span class="pill">Added to planner</span>' : item.date ? button('Add study slot','accept-study-slot',item.key,'secondary') : ''}</div>`;
    }).join('') : '<p class="muted">Add an exam or a study task to get revision suggestions.</p>'}</section>`;
  }

  function stat(label,glyph,tint,value,detail,route,valueId='') {
    return `<a class="card stat" href="#${route}"><span class="stat-icon ${tint}">${icon(glyph,19)}</span><span>${label}</span><strong${valueId ? ` id="${valueId}"` : ''}>${value}</strong><small>${detail}</small></a>`;
  }

  function timetable() {
    return `${heading('College timetable','Build a weekly schedule around your college periods.', `<div class="actions">${addCourse}${button('Add class','edit-class')}${button('Quick fill','quick-timetable','','primary','plus')}</div>`)}
      <section class="card timetable-tip"><strong>Have your weekly timetable ready?</strong><p>Quick fill adds several classes at once. One line can cover multiple days, and new subjects are created for you.</p>${button('Open Quick fill','quick-timetable')}</section>
      <section class="card">${boxHead('Subjects')}${ctx.s.courses.length ? `<div class="chips">${ctx.s.courses.map(course => button(esc(course.name),'edit-course',course.id,'chip')).join('')}</div>` : empty('Add a subject to start your timetable.',addCourse)}</section>
      <section class="card"><div class="week-scroll"><div class="week-grid">${weekDays.map(day => {
        const periods = ctx.s.classes.filter(c => Number(c.day) === day).sort((a,b) => a.start.localeCompare(b.start));
        return `<div class="week-day ${day === new Date().getDay() ? 'current' : ''}"><h3>${DAY[day].slice(0,3)}</h3>${periods.map(period => `<button class="period" data-action="edit-class" data-value="${period.id}"><small>${time(period.start)}–${time(period.end)}</small><strong>${subject(period.course)}</strong>${period.room ? `<span>${esc(period.room)}</span>` : ''}${period.teacher ? `<span>${esc(period.teacher)}</span>` : ''}</button>`).join('') || '<small class="muted">—</small>'}</div>`;
      }).join('')}</div></div></section>`;
  }

  function attendance() {
    const date = view.attendanceDate || today();
    const day = new Date(`${date}T12:00:00`).getDay();
    const scheduled = ctx.s.classes.filter(c => Number(c.day) === day).sort((a,b) => a.start.localeCompare(b.start));
    const recent = Object.entries(ctx.s.attendance).sort((a,b) => b[1].date.localeCompare(a[1].date)).slice(0,14);
    return `${heading('Attendance','Mark attendance for scheduled periods or record an extra class.',button('Record attendance','edit-attendance','','primary','plus'))}
      <div class="two-col"><section class="card">${boxHead('Attendance by subject')}${ctx.s.courses.length ? ctx.s.courses.map(course => {
        const r = attendanceSummary(course.id);
        return `<div class="record"><div class="record-content"><strong>${esc(course.name)}</strong><small>${r.present} of ${r.total} classes attended · late counts as attended</small></div><strong class="pill">${r.percent}</strong></div>`;
      }).join('') : empty('Add subjects to track your attendance.',addCourse)}</section>
      <section class="card">${boxHead('Scheduled classes',`<input aria-label="Attendance date" type="date" max="${today()}" value="${date}" data-action="attendance-date">`)}${ctx.s.events.some(e => e.kind === 'Holiday' && e.date === date) ? '<p class="muted">College holiday</p>' : scheduled.map(period => {
        const key = `${date}/${period.id}`;
        const status = ctx.s.attendance[key]?.status || '';
        return `<div class="record"><div class="record-content"><strong>${subject(period.course)}</strong><small>${time(period.start)}</small></div><select aria-label="Attendance for ${subject(period.course)}" data-action="attendance-status" data-key="${key}"><option value="">Choose</option>${['Present','Late','Absent'].map(value => `<option ${status === value ? 'selected' : ''}>${value}</option>`).join('')}</select></div>`;
      }).join('') || '<p class="muted">No scheduled classes for this date.</p>'}</section></div>
      <section class="card">${boxHead('Recent records')}${recent.length ? recent.map(([key, entry]) => `<div class="record"><div class="record-content"><strong>${subject(entry.course)}</strong><small>${formatDate(entry.date)} · ${esc(entry.status)}</small></div>${button('Edit','edit-attendance',key,'quiet')}</div>`).join('') : empty('Attendance history will show here.')}</section>`;
  }

  function examPage() {
    return `${heading('Exams & marks','Keep your exam dates, college holidays, revision, and results together.', `<div class="actions">${button('Add marks','edit-mark')}${button('Add date','edit-event','','primary','plus')}</div>`)}
      <div class="two-col"><section class="card">${calendar()}${boxHead('Dates and deadlines')}${events().length ? events().map(entry => {
        const diff = daysUntil(entry.date);
        return `<div class="record"><div class="date-tile"><strong>${entry.date.slice(-2)}</strong><small>${formatDate(entry.date,{month:'short'})}</small></div><div class="record-content"><strong>${esc(entry.title)}</strong><small>${entry.kind} · ${entry.course ? subject(entry.course) : 'College'} · ${diff > 0 ? `In ${diff} days` : diff === 0 ? 'Today' : 'Past'}</small>${entry.notes ? `<small>${esc(entry.notes)}</small>` : ''}</div><div class="actions">${entry.kind === 'Exam' ? button('Plan revision','revision',entry.id,'quiet') : ''}${button('Edit','edit-event',entry.id,'quiet')}</div></div>`;
      }).join('') : empty('Add an exam, deadline, or college holiday.')}</section>
      <section class="card">${boxHead('Marks history')}${ctx.s.marks.length ? [...ctx.s.marks].sort((a,b) => byDate(b,a)).map(mark => `<div class="record"><div class="record-content"><strong>${esc(mark.title)}</strong><small>${subject(mark.course)} · ${formatDate(mark.date)}</small></div><strong class="pill">${mark.earned}/${mark.total}</strong>${button('Edit','edit-mark',mark.id,'quiet')}</div>`).join('') : empty('Log results and earn stars when you reach a marks milestone.')}</section></div>`;
  }

  function calendar() {
    const now = new Date();
    const month = new Date(now.getFullYear(),now.getMonth()+(view.monthOffset || 0),1,12);
    const offset = (month.getDay()+6)%7;
    const lastDay = new Date(month.getFullYear(),month.getMonth()+1,0,12).getDate();
    const label = month.toLocaleDateString('en-IN',{month:'long',year:'numeric'});
    return `<div class="month-view">${boxHead(label,`<div class="actions">${button('Previous','month-shift','-1','quiet')}${button('Next','month-shift','1','quiet')}</div>`)}
      <div class="month-grid">${weekDays.map(day => `<small>${DAY[day].slice(0,2)}</small>`).join('')}
      ${Array.from({length:offset},() => '<span></span>').join('')}${Array.from({length:lastDay},(_,index) => {
        const day = index+1;
        const date = isoDate(new Date(month.getFullYear(),month.getMonth(),day,12));
        const entries = ctx.s.events.filter(event => event.date===date);
        return `<button class="month-day ${date===today() ? 'current' : ''} ${entries.length ? 'has-events' : ''}" data-action="calendar-day" data-value="${date}" title="${esc(entries.map(event => event.title).join(', ') || 'Add a date')}"><span>${day}</span>${entries.length ? '<span class="event-dot" aria-label="Has calendar entries"></span>' : ''}</button>`;
      }).join('')}</div></div>`;
  }

  function focus() {
    const active = ctx.s.timer;
    return `${heading('Study timer','Make a study plan, focus on one subject, and log your time.',button('Add study task','edit-task','','primary','plus'))}
      <div class="two-col"><section class="card focus-card">${boxHead('Focus session')}
      ${active ? `<div class="timer" id="clock">${clock(active)}</div><p>${esc(active.title)} · ${subject(active.course)}</p>${button('End session early','stop-focus','','quiet')}` :
      `<div class="timer">25<span>:</span>00</div><form class="stack" data-form="focus-start">${subSelect('' ,true)}${field('Minutes','minutes',25,'number','required min="1" max="180"')}${submit('Start timer')}</form>`}</section>
      <section class="card">${boxHead('Study tasks')}${listTasks()}${ctx.s.tasks.some(t => !t.done) && !active ? `<div class="chips task-start">${ctx.s.tasks.filter(t => !t.done).map(task => button(`Focus · ${esc(task.title)}`,'focus-task',task.id,'chip')).join('')}</div>` : ''}</section></div>
      <div class="two-col"><section class="card">${boxHead('Weekly activity')}${activity()}</section><section class="card">${boxHead('Recent focus sessions')}${ctx.s.sessions.length ? ctx.s.sessions.slice(0,8).map(session => `<div class="record"><div class="record-content"><strong>${esc(session.title)}</strong><small>${subject(session.course)} · ${formatDate(session.date)}</small></div><span class="pill">${session.minutes} min</span></div>`).join('') : empty('Finish a timer to log your first study session.')}</section></div>`;
  }

  function clock(timer) {
    const seconds = Math.max(0,Math.ceil((timer.end - Date.now()) / 1000));
    return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
  }

  function tick() {
    const timer = ctx.s.timer;
    if (!timer) return;
    if (timer.end > Date.now()) {
      const element = document.querySelector('#clock');
      if (element) element.textContent = clock(timer);
      const studyTime = document.querySelector('#today-study-time');
      if (studyTime) studyTime.textContent = `${minutes(true)} min`;
      return;
    }
    let earned = 0;
    const needsPageRefresh = ['focus','today'].includes(ctx.route()) && !document.querySelector('dialog[open]');
    update(s => {
      if (s.timer?.id !== timer.id) return;
      s.sessions.unshift({ ...timer, date:isoDate(new Date(timer.end)) });
      earned = award(s, `focus-${timer.id}`, 'Finished a focus session', Math.max(1,Math.ceil(timer.minutes/5)));
      s.timer = null;
    },needsPageRefresh);
    if (earned) sign(earned,'Focus session complete!');
  }
  setInterval(tick,1000);

  const edit = (title, name, entry, content) => open(title, `<form class="form-grid" data-form="${name}"><input type="hidden" name="id" value="${esc(entry.id || '')}">${content}<div class="form-actions">${entry.id ? button('Delete','delete-record',`${name}/${entry.id}`,'danger') : ''}<button type="submit" class="btn primary">Save</button></div></form>`);

  function editCourse(id) {
    const entry = ctx.s.courses.find(e => e.id === id) || {};
    edit(id ? 'Edit subject' : 'Add subject','courses',entry,field('Subject name','name',entry.name,'text','required maxlength="80"'));
  }
  function editClass(id) {
    if (!courses().length) { toast('Add a subject first.'); return editCourse(''); }
    const entry = ctx.s.classes.find(e => e.id === id) || {};
    edit(id ? 'Edit class' : 'Add class','classes',entry,subSelect(entry.course) + select('Day','day',weekDays.map(i => [i,DAY[i]]),entry.day ?? 1) +
      field('Start time','start',entry.start || '09:00','time','required') + field('End time','end',entry.end || '10:00','time','required') +
      field('Room','room',entry.room,'text','maxlength="45"') + field('Instructor','teacher',entry.teacher,'text','maxlength="60"'));
  }
  function quickTimetable() {
    open('Quick fill timetable',`<p>Paste or type one class per line. Use <strong>Days, Start, End, Subject</strong>, then optional room and instructor. Separate repeating days with a slash.</p>
      <p class="muted">Example: Mon/Wed/Fri, 9:00, 10:00, Maths, Room 201<br>Tue, 2pm, 3pm, Physics Lab</p>
      <form class="stack" data-form="quick-timetable"><label>Weekly classes<textarea name="lines" rows="9" required placeholder="Mon/Wed/Fri, 9:00, 10:00, Maths, Room 201&#10;Tue, 2pm, 3pm, Physics Lab"></textarea></label>${submit('Add classes')}</form>`);
  }
  function importTimetable({lines}) {
    const rows = parseTimetable(lines);
    let added = 0, skipped = 0, subjectsAdded = 0;
    update(s => {
      for (const row of rows) {
        let course = s.courses.find(item => item.name.toLowerCase() === row.subject.toLowerCase());
        if (!course) { course = {id:uuid(),name:row.subject}; s.courses.push(course); subjectsAdded++; }
        const duplicate = s.classes.some(item => Number(item.day) === row.day && item.start === row.start && item.end === row.end && item.course === course.id);
        if (duplicate) {skipped++; continue;}
        s.classes.push({id:uuid(),day:row.day,course:course.id,start:row.start,end:row.end,room:row.room,teacher:row.teacher});
        added++;
      }
    });
    close();
    toast(`Added ${added} ${added === 1 ? 'class' : 'classes'} and ${subjectsAdded} ${subjectsAdded === 1 ? 'subject' : 'subjects'}.${skipped ? ` Skipped ${skipped} duplicate ${skipped === 1 ? 'class' : 'classes'}.` : ''}`);
  }
  function editTask(id, defaults = {}) {
    const entry = ctx.s.tasks.find(e => e.id === id) || defaults;
    edit(id ? 'Edit task' : 'Add study task','tasks',entry,field('Task','title',entry.title,'text','required maxlength="110"') + subSelect(entry.course,true) +
      field('Due date','date',entry.date || today(),'date','required') + field('Study minutes','minutes',entry.minutes || 25,'number','min="1" max="180" required'));
  }
  function editEvent(id, defaults = {}) {
    const entry = ctx.s.events.find(e => e.id === id) || defaults;
    edit(id ? 'Edit date' : 'Add date','events',entry,field('Title','title',entry.title,'text','required maxlength="100"') +
      select('Type','kind',['Exam','Holiday','Deadline'].map(e => [e,e]),entry.kind) + field('Date','date',entry.date || today(),'date','required') +
      subSelect(entry.course,true) + field('Topics or details','notes',entry.notes,'text','maxlength="150"'));
  }
  function editMark(id) {
    if (!courses().length) { toast('Add a subject first.'); return editCourse(''); }
    const entry = ctx.s.marks.find(e => e.id === id) || {};
    edit(id ? 'Edit result' : 'Add marks','marks',entry,field('Assessment name','title',entry.title,'text','required maxlength="100"') + subSelect(entry.course) +
      field('Marks earned','earned',entry.earned ?? '', 'number','required min="0" step="0.01"') + field('Total marks','total',entry.total ?? 100,'number','required min="0.01" step="0.01"') +
      field('Date','date',entry.date || today(),'date',`required max="${today()}"`));
  }
  function editAttendance(key) {
    if (!courses().length) { toast('Add a subject first.'); return editCourse(''); }
    const e = ctx.s.attendance[key] || {};
    const date = e.date || view.attendanceDate || today();
    open('Record attendance',`<form class="form-grid" data-form="attendance"><input type="hidden" name="key" value="${esc(key)}">
     ${e.period ? `<p>${subject(e.course)} · ${formatDate(date)}</p>` : subSelect(e.course) + field('Date','date',date,'date',`required max="${today()}"`)}
     ${select('Status','status',['Present','Late','Absent'].map(e => [e,e]),e.status)}<div class="form-actions">${key ? button('Remove','remove-attendance',key,'danger') : ''}<button class="btn primary">Save</button></div></form>`);
  }

  function save(type,data) {
    const entry = Object.fromEntries(Object.entries(data).map(([k,v]) => [k,typeof v === 'string' ? v.trim() : v]));
    if (('title' in entry && !entry.title) || ('name' in entry && !entry.name)) throw new Error('Enter a name before saving.');
    if (type === 'classes' && entry.end <= entry.start) throw new Error('The class must end after it starts.');
    if (type === 'tasks') entry.minutes = Number(entry.minutes);
    let earned = 0;
    if (type === 'marks') {
      entry.earned = Number(entry.earned);
      entry.total = Number(entry.total);
      if (entry.earned > entry.total) throw new Error('Marks earned cannot exceed the total.');
    }
    update(s => {
      const previous = s[type].find(item => item.id === entry.id);
      const record = { ...previous, ...entry, id:entry.id || uuid() };
      s[type] = previous ? s[type].map(item => item.id === record.id ? record : item) : [...s[type],record];
      if (type === 'marks') {
        const ratio = record.earned / record.total;
        if (ratio >= .60) earned += award(s,`mark-${record.course}-60`,'Reached 60% in a subject',5);
        if (ratio >= .80) earned += award(s,`mark-${record.course}-80`,'Reached 80% in a subject',5);
      }
    });
    close(); sign(earned,'Saved.');
  }

  function startFocus(minutes, course, title = 'Focus session') {
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) throw new Error('Choose a session between 1 and 180 minutes.');
    update(s => {
      if (s.timer) throw new Error('You already have a focus session running.');
      s.timer = { id:uuid(), title, course, minutes, end:Date.now() + minutes * 60000 };
    });
    toast(`Focus timer started for ${minutes} min.`);
  }

  function sample() {
    update(s => {
      if (s.courses.length) return;
      const ids = ['Data Structures','Discrete Mathematics','Digital Electronics'].map(name => {
        const id = uuid(); s.courses.push({id,name}); return id;
      });
      s.classes.push(...weekDays.filter(day => day > 0 && day < 6).flatMap((day,i) => [
        { id:uuid(), day, course:ids[i%3], start:'10:30', end:'11:30', room:`C-${203+i}`, teacher:'' },
        { id:uuid(), day, course:ids[(i+1)%3], start:'13:00', end:'14:00', room:'Lab 2', teacher:'' },
      ]));
      s.tasks.push({id:uuid(), title:'Revise stacks and queues', course:ids[0], minutes:25, date:today()},
                   {id:uuid(), title:'Practice truth tables', course:ids[1], minutes:20, date:dateOffset(1)});
      s.events.push({id:uuid(), title:'Data Structures midterm', kind:'Exam', date:dateOffset(7), course:ids[0], notes:'Stacks, queues, and trees'},
                    {id:uuid(), title:'College holiday', kind:'Holiday', date:dateOffset(9), course:'', notes:''});
    });
    toast('A sample week is ready. You can edit its subjects, classes, tasks, and dates.');
  }

  return {
    pages:{today:dashboard,timetable,attendance,exams:examPage,focus},
    actions:{ sample, 'edit-course':editCourse, 'edit-class':editClass, 'edit-task':editTask, 'edit-event':editEvent, 'edit-mark':editMark, 'edit-attendance':editAttendance,
      'accept-study-slot'(key) {
        const item=revisionSuggestions(ctx.s).find(e => e.key===key);
        if (!item?.date) throw new Error('No slot is available. Refresh the plan.');
        update(s => {
          if (s.tasks.some(t => t.planKey===key)) return;
          const task=s.tasks.find(t => t.id===item.task);
          if (task) Object.assign(task,{date:item.date,plannedStart:item.start,planKey:key});
          else s.tasks.push({id:uuid(),title:item.title,course:item.course,minutes:item.minutes,date:item.date,plannedStart:item.start,planKey:key,done:false});
        });
        toast('Study slot added. Start it from Study timer.');
      },
      'month-shift'(value) { view.monthOffset=(view.monthOffset || 0)+Number(value); render(); },
      'calendar-day'(date) {
        const entries = ctx.s.events.filter(e => e.date===date);
        if (!entries.length) return editEvent('',{date});
        open(formatDate(date,{weekday:'long',day:'numeric',month:'long'}),`${entries.map(event => `<div class="record"><div class="record-content"><strong>${esc(event.title)}</strong><small>${esc(event.kind)}</small></div>${button('Edit','edit-event',event.id,'quiet')}</div>`).join('')}<div class="form-actions">${button('Add another date','add-date',date,'primary')}</div>`);
      },
      'add-date'(date) { editEvent('',{date}); },
      revision(id) { const e = ctx.s.events.find(e => e.id === id); if (e) editTask('',{title:`Revise for ${e.title}`,course:e.course,date:e.date,minutes:25}); },
      'attendance-date'(date) { if (date && date <= today()) { view.attendanceDate = date; render(); } },
      'quick-timetable': quickTimetable,
      'attendance-status'(status,input) {
        const key = input.dataset.key;
        const [date,id] = key.split('/');
        const period = ctx.s.classes.find(c => c.id === id);
        if (!period) return;
        update(s => { if (status) s.attendance[key] = { date, course:period.course, period:id, status }; else delete s.attendance[key]; });
      },
      'remove-attendance'(key) { update(s => { delete s.attendance[key]; }); close(); toast('Attendance record removed.'); },
      'delete-record'(value) {
        const [type,id] = value.split('/');
        if (type === 'courses' && ['classes','tasks','marks','events','sessions'].some(list => ctx.s[list].some(e => e.course === id)) ||
            type === 'courses' && Object.values(ctx.s.attendance).some(e => e.course === id)) throw new Error('Remove this subject’s linked records before deleting it.');
        update(s => { s[type] = s[type].filter(e => e.id !== id); }); close(); toast('Record removed.');
      },
      'toggle-task'(id) {
        let earned = 0;
        update(s => { const task = s.tasks.find(t => t.id === id); if (!task) return; task.done = !task.done; if (task.done) earned = award(s,`task-${id}`,`Finished: ${task.title}`,3); });
        if (earned) sign(earned,'Study task complete!');
      },
      'focus-task'(id) { const out = ctx.s.tasks.find(e => e.id === id); if (out && !out.done) startFocus(out.minutes,out.course,out.title); },
      'stop-focus'() { update(s => { s.timer = null; }); toast('Focus session ended early.'); },
    },
    forms:{ courses:data => save('courses',data), classes:data => save('classes',data), 'quick-timetable':importTimetable, tasks:data => save('tasks',data), events:data => save('events',data), marks:data => save('marks',data),
      'focus-start':data => startFocus(Number(data.minutes),data.course),
      attendance(data) {
        update(s => {
          const previous = s.attendance[data.key];
          if (previous?.period) { previous.status = data.status; return; }
          s.attendance[data.key || uuid()] = { course:data.course, date:data.date, status:data.status };
        }); close(); toast('Attendance saved.');
      },
    },
  };
}

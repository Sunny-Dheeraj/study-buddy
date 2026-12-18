import { careers, skills } from './curriculum.js';
import { esc, uuid, today, formatDate, icon, heading, boxHead, button, empty, field, select, submit } from './ui.js';

export function learning(ctx) {
  const { view, update, award, open, close, toast, render } = ctx;
  const sections = [['skills','Career & skills'],['quiz','Practice'],['roadmap','Roadmap'],['resources','Resources'],['projects','Project ideas'],['toolkit','Build toolkit']];
  const levelOptions = ['Unrated','Beginner','Learning','Confident'];
  const selected = () => careers[ctx.s.career];
  const skillIds = () => selected()?.skills || Object.keys(skills);
  const order = ids => [...new Set(ids.flatMap(id => [skills[id].prerequisite, id].filter(Boolean)))];
  const routeKey = id => `${ctx.s.career || 'general'}-${id}`;
  const actionPill = (label,id,current) => `<button type="button" role="tab" aria-selected="${id===current}" class="${id===current ? 'selected' : ''}" data-action="learn-tab" data-value="${id}">${label}</button>`;

  function learn() {
    const tab = view.learnTab || 'skills';
    return `${heading('Learn','Practice your skills and plan what to learn next.')}
      <div class="tabs" role="tablist" aria-label="Learning pages">${sections.map(([id,label]) => actionPill(label,id,tab)).join('')}</div>
      ${{skills:career,quiz:practice,roadmap,resources,projects,toolkit}[tab]()}`;
  }

  function career() {
    return `<section class="career-grid">${Object.entries(careers).map(([id,role]) => `<article class="card career-card ${id === ctx.s.career ? 'chosen' : ''}"><span class="stat-icon ${id === 'software' ? 'lavender' : id === 'analytics' ? 'mint' : 'peach'}">${icon(id === 'analytics' ? 'graph' : 'learn')}</span><h2>${role.name}</h2><p>${role.description}</p>${button(id === ctx.s.career ? 'Current goal' : 'Choose this goal','career-select',id,id === ctx.s.career ? 'chip' : 'secondary')}</article>`).join('')}</section>
      <section class="card">${boxHead('Skill profile','',selected() ? selected().name : 'Explore all skills, or choose a career above.')}${skillIds().map(id => {
        const assignment = ctx.s.attempts.find(a => a.skill === id);
        return `<div class="record"><div class="record-content"><strong>${skills[id].name}</strong><small>${skills[id].topic}${assignment ? ` · Last practice ${assignment.score}/${assignment.total}` : ''}</small></div><select aria-label="Self rating for ${skills[id].name}" data-action="skill-level" data-id="${id}">${levelOptions.map(level => `<option ${level === (ctx.s.levels[id] || 'Unrated') ? 'selected' : ''}>${level}</option>`).join('')}</select>${button('Practice','practice-skill',id,'quiet')}</div>`;
      }).join('')}</section>`;
  }

  function practice() {
    const run = view.quiz;
    if (run) {
      const question = run.items[run.answers.length];
      return `<section class="card quiz">${boxHead(skills[run.skill].name,button('End practice','quiz-cancel','','quiet'),`Question ${run.answers.length+1} of ${run.items.length} · ${question[0]} · ${question[1]}`)}
        <div class="progress"><span style="width:${100*run.answers.length/run.items.length}%"></span></div>
        <form class="stack quiz-form" data-form="answer"><p class="question">${esc(question[2])}</p>
        ${question[3].length ? `<fieldset><legend class="sr-only">Choose your answer</legend>${question[3].map(choice => `<label class="option"><input name="answer" type="radio" value="${esc(choice)}" required><span>${esc(choice)}</span></label>`).join('')}</fieldset>` : field('Your answer','answer','','text','required maxlength="100"')}
        ${submit(run.answers.length + 1 === run.items.length ? 'See results' : 'Next question')}</form></section>`;
    }
    const result = view.result;
    return `<div class="two-col"><section class="card">${boxHead('Start practice','', 'Choose a skill and a difficulty.')}
        <form class="stack" data-form="start-quiz">${select('Skill','skill',skillIds().map(id => [id,skills[id].name]),view.practiceSkill)}${select('Difficulty','difficulty',['All levels','Easy','Medium','Hard'].map(value => [value,value]))}${submit('Start practice')}</form></section>
        <section class="card">${boxHead('Practice history')}${ctx.s.attempts.length ? ctx.s.attempts.slice(0,15).map(a => `<div class="record"><div class="record-content"><strong>${skills[a.skill].name}</strong><small>${formatDate(a.date)} · ${a.difficulty}</small></div><strong class="pill">${a.score}/${a.total}</strong>${button('Review','review-quiz',a.id,'quiet')}</div>`).join('') : empty('Finish a practice session to see your results.')}</section></div>
      ${result ? `<section class="card">${boxHead(`Practice review · ${result.score}/${result.total}`)}${result.review.map(row => `<div class="review-item"><strong>${row.correct ? '✓ Correct' : 'Review this topic'}</strong><p>${esc(row.question)}</p><small>Your answer: ${esc(row.answer)} · Correct answer: ${esc(row.expected)}</small><p>${esc(row.feedback)}</p></div>`).join('')}</section>` : ''}`;
  }

  function roadmap() {
    if (!selected()) return `<section class="card">${empty('Choose a career goal to build your roadmap.',button('Choose a career','learn-tab','skills'))}</section>`;
    const ids = order(skillIds());
    const complete = ids.filter(id => ctx.s.roadmap[routeKey(id)] === 'Done').length;
    return `<section class="card">${boxHead(`${selected().name} roadmap`,'',`${complete} of ${ids.length} skills complete`)}<div class="progress"><span style="width:${100*complete/ids.length}%"></span></div>
      ${ids.map((id,i) => { const skill = skills[id]; return `<div class="record roadmap-row"><span class="date-tile">${i+1}</span><div class="record-content"><strong>${skill.name}</strong><small>${skill.topic} · ${skill.hours} h${skill.prerequisite ? ` · After ${skills[skill.prerequisite].name}` : ''}</small></div>
        <select aria-label="Progress for ${skill.name}" data-action="roadmap-status" data-id="${id}">${['To do','In progress','Done'].map(status => `<option ${status === ctx.s.roadmap[routeKey(id)] ? 'selected' : ''}>${status}</option>`).join('')}</select>
        ${button('Resources','skill-resources',id,'quiet')}</div>`; }).join('')}</section>`;
  }

  function resources() {
    const query = view.resourceQuery || '';
    const filter = view.resourceSkill || '';
    const list = Object.entries(skills).filter(([id]) => !filter || id === filter).flatMap(([id,skill]) =>
      skill.resources.map((resource,index) => ({id:`${id}-${index}`, skill:skill.name, resource})))
      .filter(entry => (!view.resourceSaved || ctx.s.savedResources.includes(entry.id)) &&
        `${entry.skill} ${entry.resource.slice(0,4).join(' ')}`.toLowerCase().includes(query.toLowerCase()));
    return `<section class="card"><form class="resource-filter" data-form="filter-resources">${field('Search','query',query,'search','placeholder="Title, topic, or format" maxlength="100"')}
        ${select('Skill','skill',[['','All skills'],...Object.entries(skills).map(([k,v]) => [k,v.name])],filter)}
        ${select('Show','saved',[['all','All resources'],['saved','Saved only']],view.resourceSaved ? 'saved' : 'all')}<button type="submit" class="btn primary">Filter</button></form></section>
      <div class="career-grid">${list.map(({id,skill,resource:[title,provider,format,level,url]}) => `<article class="card resource-card"><span class="pill">${esc(format)}</span><h2>${esc(title)}</h2><p>${esc(provider)} · ${esc(skill)}</p><small>${esc(level)} · Free material available</small><div class="actions"><a href="${url}" target="_blank" rel="noopener noreferrer" class="btn secondary">Open resource</a>${button(ctx.s.savedResources.includes(id) ? 'Saved' : 'Save','save-resource',id,'quiet','bookmark')}</div></article>`).join('') || `<section class="card">${empty('No resources match this filter.')}</section>`}</div>`;
  }

  function projects() {
    const role = selected();
    if (!role) return `<section class="card">${empty('Choose a career goal for a portfolio project idea.',button('Choose a career','learn-tab','skills'))}</section>`;
    const [name, description] = role.project;
    return `<section class="card project-card">${boxHead(name,'',`${role.name} portfolio idea`)}<p>${description}</p><div class="chips">${role.skills.map(id => `<span class="pill">${skills[id].name}</span>`).join('')}</div>
      <form class="stack" data-form="project-save">${select('Project status','status',['To do','In progress','Done'].map(v => [v,v]),ctx.s.projects[ctx.s.career])}${submit('Save progress')}</form></section>`;
  }

  function toolkit() {
    const links = groups => groups.map(([label,url]) => `<a class="btn secondary" href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`).join('');
    const checklist = [
      ['Prototype your idea',[['Lovable','https://lovable.dev/'],['Bolt','https://bolt.new/'],['Google AI Studio','https://aistudio.google.com/']]],
      ['Host your app',[['Vercel','https://vercel.com/docs'],['Netlify','https://docs.netlify.com/'],['GitHub Pages','https://docs.github.com/en/pages'],['Firebase Hosting','https://firebase.google.com/docs/hosting'],['Render','https://render.com/docs']]],
      ['Accounts and storage',[['Firebase console','https://console.firebase.google.com/'],['Firebase Auth','https://firebase.google.com/docs/auth'],['Firestore','https://firebase.google.com/docs/firestore'],['Supabase','https://supabase.com/docs'],['Cloudflare R2','https://developers.cloudflare.com/r2/']]],
      ['Make your site discoverable',[['Google Search Console','https://search.google.com/search-console/'],['Google SEO guide','https://developers.google.com/search/docs/fundamentals/seo-starter-guide']]],
    ];
    return `<section class="card">${boxHead('Daily coding','', 'Put 20 minutes of project work on today’s study plan.')}
      <form class="resource-filter" data-form="coding-task">${field('What will you build or fix?','title','','text','required maxlength="85" placeholder="Add a search box to my campus guide"')}<button class="btn primary">Add study task</button></form></section>
      <div class="two-col">${checklist.map(([title,items]) => `<section class="card">${boxHead(title)}<div class="chips">${links(items)}</div></section>`).join('')}</div>`;
  }

  return {
    pages:{learn},
    actions:{
      'learn-tab'(id) { if (sections.some(([key]) => key===id)) { view.learnTab = id; render(); } },
      'career-select'(id) { if (careers[id]) { update(s => { s.career = id; }); toast('Career goal saved.'); } },
      'skill-level'(level,input) { update(s => { s.levels[input.dataset.id] = level; },false); toast('Skill level saved.'); },
      'practice-skill'(id) { view.practiceSkill = id; view.learnTab = 'quiz'; render(); },
      'skill-resources'(id) { Object.assign(view,{resourceSkill:id,resourceQuery:'',resourceSaved:false,learnTab:'resources'}); render(); },
      'roadmap-status'(status,input) {
        const id = input.dataset.id;
        let stars = 0;
        update(s => { s.roadmap[routeKey(id)] = status; if (status === 'Done') stars = award(s,`roadmap-${id}`,`Completed ${skills[id].name}`,5); });
        toast(stars ? `Roadmap step complete! ${stars} stars ready to claim from the star button.` : 'Roadmap progress saved.');
      },
      'save-resource'(id) { update(s => { s.savedResources = s.savedResources.includes(id) ? s.savedResources.filter(e => e !== id) : [...s.savedResources,id]; }); },
      'quiz-cancel'() { open('End practice?',`<p>Your answers in this session will be lost.</p><div class="form-actions">${button('Keep practising','close')}${button('End practice','quiz-discard','','danger')}</div>`); },
      'quiz-discard'() { view.quiz = null; close(); render(); },
      'review-quiz'(id) { view.result = ctx.s.attempts.find(e => e.id === id); render(); document.querySelector('.review-item')?.scrollIntoView({block:'center'}); },
    },
    forms:{
      'start-quiz'({skill,difficulty}) {
        if (!skills[skill]) return;
        const items = skills[skill].questions.filter(question => difficulty==='All levels' || question[0]===difficulty);
        view.quiz = { skill,difficulty,items,answers:[] }; view.result = null; render();
      },
      answer({answer}) {
        const quiz = view.quiz;
        if (!quiz || !answer.trim()) throw new Error('Enter an answer to continue.');
        const [, , question, , expected, feedback] = quiz.items[quiz.answers.length];
        quiz.answers.push({ question, answer, expected, feedback, correct:answer.trim().toLowerCase().replace(/\(\)$/,'') === expected.toLowerCase() });
        if (quiz.answers.length < quiz.items.length) { render(); return; }
        const result = { id:uuid(), skill:quiz.skill, difficulty:quiz.difficulty, date:today(), total:quiz.items.length,
          score:quiz.answers.filter(row => row.correct).length, review:quiz.answers };
        view.result = result; view.quiz = null;
        let stars = 0;
        update(s => { s.attempts.unshift(result); stars = award(s,`practice-${today()}-${quiz.skill}`,'Completed a practice session',4); });
        toast(stars ? `Practice complete! ${stars} stars ready to claim from the star button.` : 'Practice results saved.');
      },
      'filter-resources'(data) { Object.assign(view,{resourceQuery:data.query.trim(),resourceSkill:data.skill,resourceSaved:data.saved==='saved'}); render(); },
      'project-save'({status}) { update(s => { s.projects[s.career] = status; }); toast('Project progress saved.'); },
      'coding-task'({title}) {
        const text=title.trim();
        if (!text) throw new Error('Describe what you want to build or fix.');
        update(s => { s.tasks.push({id:uuid(),title:`Coding · ${text}`,course:'',date:today(),minutes:20}); });
        toast('Added to today’s study tasks.');
      },
    },
  };
}

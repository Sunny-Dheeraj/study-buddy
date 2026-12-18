import { buddies, buddyCollections, shop, sprite, icon, esc, uuid, today, formatDate, heading, boxHead, button, empty, field, select, submit, api } from './ui.js';
import { skills } from './curriculum.js';
import { accessoryArt, decorArt, fittedAccessory, homeScene } from './room-art.js';
import { spendStars } from './rewards.js';
import { fittedOutfit, illustratedOutfit, outfitArt, outfitFits } from './wardrobe.js';
import { describeError } from './errors.js';
import { watchHostedRoom } from './firebase-hosted.js';
import { renderStudyMarkdown } from './study-markdown.js';

const localTopics = [
  [/\b(stack|queue)s?\b/i, 'A stack removes its newest item first, like a pile of plates. A queue removes its oldest item first, like a line at a shop. Try adding A, B, and C: which item comes out first in each structure?'],
  [/binary search/i, 'Binary search compares the target with the middle of a sorted range, then discards the half where the target cannot be. For [2, 4, 7, 9, 12], start at 7. To find 9, search only the right half.'],
  [/\b(sql|join|database)s?\b/i, 'SQL works on tables. WHERE filters rows, GROUP BY forms groups, and HAVING filters the grouped results. A LEFT JOIN keeps each row from the left table even if the right table has no match.'],
  [/\b(mean|median|statistic|outlier|correlation)s?\b/i, 'The mean divides the sum by the number of values. The median is the middle value after sorting. In 2, 3, 4, 5, 30, the mean is 8.8 and the median is 4. The unusually large 30 pulls the mean upward.'],
  [/\b(python|function|loop|variable)s?\b/i, 'In Python, a function groups work under a reusable name. Parameters are its inputs and return sends a value back to the caller. A loop repeats work. For example, sum([2, 5, 3]) returns 10.'],
  [/\b(html|css|javascript|web)\b/i, 'HTML gives a page structure, CSS controls its appearance, and JavaScript handles behavior. For a form, HTML provides labeled inputs, CSS arranges them, and JavaScript can respond when a student submits.'],
  [/\b(photosynthesis|chlorophyll)\b/i, 'Photosynthesis uses light energy to build sugars from carbon dioxide and water. In plants, chloroplasts are the main site of the process, and oxygen is released. Try explaining what light supplies and what carbon dioxide supplies.'],
  [/\b(derivative|calculus|differentiation)\b/i, 'A derivative measures how fast a function changes at a point. For f(x) = x², the derivative is 2x, so at x = 3 the instantaneous slope is 6. On a graph, that is the slope of the tangent line.'],
  [/\b(truth table|logic gate|boolean)\b/i, 'A truth table lists every input combination and the output for each. AND is true only when both inputs are true. OR is true when at least one is true. NOT flips its input.'],
];

export function partner(ctx) {
  const { view, update, award, open, close, toast, go, render } = ctx;
  let capabilities;
  let room;
  let roomError;
  let roomMessages=[];
  let roomChatError='';
  let stopRoomWatch;
  let watchedCode='';
  let previewItem;
  let previewBuddy;

  const noteLabel = (note,page) => `${note.name}${page ? ` · page or slide ${page}` : ''}`;
  const activeThread = () => ctx.s.threads.find(thread => thread.id === view.thread) || ctx.s.threads[0];
  const formats = () => `${capabilities?.pdf ? 'TXT, Markdown, DOCX, PPTX, or text-based PDF' : 'TXT, Markdown, DOCX, or PPTX'} · Up to ${ctx.hosted ? 3 : 6} MB per file`;
  const chatSwitch = () => capabilities?.gemini ? `<label class="switch"><input type="checkbox" data-action="cloud-toggle" ${ctx.s.cloud ? 'checked' : ''}> Use my Gemini key</label>` : '<a class="text-link" href="#settings">Connect your own Gemini key</a>';

  function inventory() {
    const tab = view.shopTab || 'buddy';
    const ownedView=view.collectionView==='inventory';
    const group=view.characterGroup || (ownedView?'all':'sanrio');
    const preview=shop.find(item=>item.id===previewItem);
    const shownBuddy = preview?.type === 'buddy' ? preview.id : preview?.forBuddy || previewBuddy || ctx.s.buddy;
    const buddy = buddies[shownBuddy];
    function equipped(type) {
      if (type === 'outfit') {
        const id = ctx.s.outfits?.[ctx.s.buddy];
        return outfitFits(shop.find(item => item.id === id), ctx.s.buddy) ? id : '';
      }
      return ctx.s[type];
    }
    const home=preview?.type==='home'?preview:shop.find(item=>item.id===ctx.s.home);
    const decor=preview?.type==='room'?preview:shop.find(item=>item.id===ctx.s.room);
    const wear=preview?.type==='wear'?preview:shop.find(item=>item.id===ctx.s.wear);
    const outfit = preview?.type === 'outfit' ? preview : shop.find(item => item.id === ctx.s.outfits?.[shownBuddy]);
    const previewFits = preview?.type !== 'outfit' || outfitFits(preview, shownBuddy);
    const canEquipPreview = preview?.type !== 'outfit' || outfitFits(preview, ctx.s.buddy);
    const filterOutfits = tab === 'outfit' && view.outfitsForBuddy !== false;
    return `${heading('Buddy room','Spend stars on companions, outfits, accessories, and a place for your buddy to study.')}
      <div class="room-layout"><section class="card room-preview ${home?.tint || ''}"><div class="card-head"><div><h2>${buddy.name}’s space</h2><p>${esc(preview?'Previewing '+(preview.type==='buddy'?buddy.name:preview.name):home?home.name:'Starter study nook')}</p></div><span class="pill">${icon('star',15)} ${ctx.s.stars} stars</span></div>
        <div class="room-stage ${home?.id || ''} ${view.buddyAction ? `action-${view.buddyAction}` : ''}">${home ? homeScene(home.id) : '<div class="room-window"><span>✦</span></div><div class="room-floor"></div><div class="room-desk"></div><div class="room-shelf"><i></i><i></i><i></i><i></i></div>'}<div class="buddy-figure">${sprite(shownBuddy,`room-sprite${illustratedOutfit(shownBuddy,outfit) ? ` dressed-${outfit.id}` : ''}`)}${illustratedOutfit(shownBuddy,outfit) ? '' : fittedOutfit(shownBuddy,outfit)}${fittedAccessory(shownBuddy,wear)}</div><div class="reaction-symbol" aria-hidden="true">${({wave:'👋',cheer:'✨',study:'📖',happy:'♡',dance:'♫',rest:'Zzz',highfive:'🙌'})[view.buddyAction] || ''}</div>${decor ? `<span class="room-decor" title="${esc(decor.name)}" role="img" aria-label="${esc(decor.name)}">${decorArt(decor)}</span>` : ''}</div>
        <p class="buddy-line" aria-live="polite">${esc(({wave:`${buddy.name} says hello! Ready for a little progress?`,cheer:`You’ve got this! ${buddy.name} is cheering you on.`,study:`${buddy.name} opens a notebook. Let’s focus on one idea.`,happy:`${buddy.name} is happy to spend time with you.`,dance:`A little dance break with ${buddy.name}!`,rest:`${buddy.name} takes a breath. Breaks help us return refreshed.`,highfive:`High five! ${buddy.name} is proud of your effort.`})[view.buddyAction] || `Tap an action to interact with ${buddy.name}.`)}</p>
        <div class="buddy-actions">${[['wave','Wave'],['cheer','Cheer'],['study','Study'],['happy','Send love'],['dance','Dance'],['rest','Rest'],['highfive','High five']].map(([id,label]) => button(label,'buddy-action',id)).join('')}</div>
        <small class="muted">${ctx.s.motion === false ? 'Motion is off. Reactions still show as messages.' : 'Animated character art · Motion can be turned off in Settings.'}</small>
        ${previewItem ? `<div class="item-preview-banner"><strong>${esc(preview?.type==='buddy'?buddy.name:preview?.name)}</strong><p>${previewFits ? `Preview only on ${esc(buddy.name)}. Your equipped items and stars have not changed.${!canEquipPreview ? ` Equip ${esc(buddy.name)} before wearing this outfit.` : ''}` : `This outfit does not fit ${esc(buddy.name)}.`}</p><div class="actions">${preview && ctx.s.owned.includes(preview.id)?(equipped(preview.type)===preview.id || !canEquipPreview ? '' : button('Equip this item','equip-item',preview.id,'primary')):preview && previewFits?button(`Unlock · ${preview.cost} stars`,'buy-item',preview.id,'primary','star'):''}${button('Back to equipped room','preview-item','')}</div></div>` : `<a href="#chat" class="btn secondary">${icon('chat',17)} Chat with ${buddy.name}</a>`}</section>
      <section class="card">${boxHead(ownedView?'Your inventory':'Star shop')}<div class="tabs" role="tablist" aria-label="Collection view">${[['store','Store'],['inventory','Inventory']].map(([id,label])=>`<button role="tab" type="button" aria-selected="${(ownedView?'inventory':'store')===id}" class="${(ownedView?'inventory':'store')===id?'selected':''}" data-action="collection-view" data-value="${id}">${label}</button>`).join('')}</div><p class="muted">${ownedView?'Your unlocked items. Preview before equipping.':'Preview any item in your room before spending stars.'}</p><div class="tabs compact" role="tablist" aria-label="Star shop categories">${[['buddy','Characters'],['wear','Accessories'],['outfit','Outfits'],['room','Decor'],['home','Homes']].map(([key,label]) => `<button type="button" role="tab" aria-selected="${key === tab}" class="${key === tab ? 'selected' : ''}" data-action="shop-tab" data-value="${key}">${label}</button>`).join('')}</div>
      ${tab === 'buddy' ? `<div class="buddy-groups" role="tablist" aria-label="Character collections">${[...(ownedView?[['all','All']]:[]),...buddyCollections].map(([key,label]) => `<button type="button" role="tab" aria-selected="${group === key}" data-action="character-group" data-value="${key}">${label}</button>`).join('')}</div>` : ''}
      ${tab === 'outfit' ? `<label class="outfit-filter"><input type="checkbox" data-action="filter-outfits" ${filterOutfits ? 'checked' : ''}> Fits ${esc(buddies[ctx.s.buddy].name)}</label>` : ''}
      <div class="shop-grid">${shop.filter(item => (!item.signedInOnly || ctx.signedIn) && (ownedView?ctx.s.owned.includes(item.id):!buddies[item.id]?.artPending) && item.type===tab && (!filterOutfits || outfitFits(item, ctx.s.buddy)) && (tab!=='buddy' || group==='all' || (buddies[item.id]?.series || 'original')===group)).map(item => {
        const owned = ctx.s.owned.includes(item.id);
        const fits = item.type !== 'outfit' || outfitFits(item, ctx.s.buddy);
        return `<div class="shop-item"><div class="shop-image ${item.tint}">${item.type === 'buddy' ? sprite(item.id) : item.type === 'wear' ? accessoryArt(item.id) : item.type === 'outfit' ? (illustratedOutfit(item.forBuddy || ctx.s.buddy,item) ? sprite(item.forBuddy || ctx.s.buddy,`outfit-swatch dressed-${item.id}`) : outfitArt(item.id)) : item.type === 'home' ? homeScene(item.id) : `<span>${decorArt(item)}</span>`}</div><strong>${esc(item.type==='buddy'?buddies[item.id].name:item.name)}</strong>
          ${item.forBuddy ? `<small>Fitted for ${esc(buddies[item.forBuddy].name)}</small>` : ''}
          ${button('Preview','preview-item',item.id,'quiet')}
          ${equipped(item.type) === item.id ? `<span class="pill">Equipped</span>${item.type !== 'buddy' ? button('Remove','equip-item',item.id,'quiet') : ''}` :
          owned ? (fits ? button('Equip','equip-item',item.id,'secondary') : '<small>Equip a compatible buddy first.</small>') : fits || item.forBuddy ? button(`${item.cost} stars`,'buy-item',item.id,'secondary','star') : '<small>Choose a compatible buddy.</small>'}</div>`;
      }).join('') || '<p class="muted">No unlocked items in this category yet. Visit the Store to preview and unlock some.</p>'}</div></section></div>
      <section class="card">${boxHead('Star history','','Earn stars from study tasks, focus time, marks milestones, practice, and roadmap progress.')}
      ${ctx.s.rewards.length ? ctx.s.rewards.slice(0,view.allRewards ? undefined : 10).map(entry => `<div class="record"><div class="record-content"><strong>${esc(entry.title)}</strong><small>${formatDate(entry.date)} · ${entry.claimed===false?'Ready to claim':entry.stars>0?'Claimed':'Spent'}</small></div><span class="pill">${entry.stars > 0 ? '+' : ''}${entry.stars} stars</span>${entry.claimed===false?button('Claim','claim-stars',entry.id,'secondary'):''}</div>`).join('') : empty('Your first stars will appear here.')}${ctx.s.rewards.length > 10 ? button(view.allRewards ? 'Show recent' : 'Show all history','reward-history','','quiet') : ''}</section>`;
  }

  function notes() {
    return `${heading('Study space','Keep your class material together and ask your buddy about it.')}
      <div class="two-col"><section class="card">${boxHead('Add class material','',`<span id="file-formats">${formats()}</span>`)}
      <form class="stack" data-form="upload"><label>File<input type="file" name="document" accept=".txt,.md,.docx,.pptx,.pdf" required></label>${submit('Import document')}</form></section>
      <section class="card">${boxHead('Paste notes')}<form class="stack" data-form="note-paste">${field('Title','name','','text','required maxlength="80"')}<label>Notes<textarea name="text" required rows="3" maxlength="80000" placeholder="Paste lecture or revision notes"></textarea></label>${submit('Save notes')}</form></section></div>
      <section class="card">${boxHead('Your materials')}${ctx.s.notes.length ? ctx.s.notes.map(note => `<div class="record"><span class="stat-icon lavender">${icon('notes')}</span><div class="record-content"><strong>${esc(note.name)}</strong><small>${note.pages.reduce((n,page) => n+page.text.length,0).toLocaleString()} characters</small></div><div class="actions">${button('Preview','note-preview',note.id,'quiet')}${button('Ask buddy','note-ask',note.id,'secondary')}${button('Remove','note-confirm',note.id,'quiet')}</div></div>`).join('') : empty('Add lecture notes or a handout to start asking questions from your material.')}</section>`;
  }

  function chat() {
    const thread = activeThread();
    const source = view.chatSource ?? thread?.source ?? '';
    const name = buddies[ctx.s.buddy].name;
    return `${heading('Buddy chat',`Discuss a topic, plan revision, or ask ${name} about your notes.`)}
      <div class="chat-layout"><aside class="card threads">${boxHead('Conversations',button('New','new-thread','','quiet','plus'))}<p class="muted chat-sync-note">${ctx.hosted ? 'Saved to your account and shared across signed-in devices.' : 'Saved on this device.'}</p>
        ${ctx.s.threads.map(item => `<button class="thread ${thread?.id === item.id && !view.newChat ? 'selected' : ''}" data-action="chat-thread" data-value="${item.id}">${icon('chat',16)}<span>${esc(item.title)}</span></button>`).join('') || '<p class="muted">Saved conversations will appear here.</p>'}
        ${thread && !view.newChat ? button('Delete conversation','thread-confirm',thread.id,'quiet danger') : ''}</aside>
      <section class="card chat-panel"><div class="chat-head">${sprite(ctx.s.buddy,'avatar')}<div><h2>${name}</h2><small id="chat-mode">${ctx.s.cloud && capabilities?.gemini ? 'Gemini chat' : 'Local study help'}</small></div>
        <div id="chat-cloud">${chatSwitch()}</div></div>
      <div class="chat-messages" id="messages" aria-live="polite">${!view.newChat && thread?.messages.length ? thread.messages.map(message => message.role === 'buddy' ? `<div class="bubble buddy study-markdown">${renderStudyMarkdown(message.text)}</div>` : `<div class="bubble user">${esc(message.text)}</div>`).join('') : `<div class="chat-intro"><span class="stat-icon lavender">${icon('chat')}</span><h2>What are we studying?</h2><div class="chips">${['Help me plan a revision session','Quiz me on Python','Explain stacks and queues'].map(text => button(text,'chat-prompt',text,'chip')).join('')}</div></div>`}${view.chatBusy ? '<p class="muted">Thinking…</p>' : ''}</div>
      <form class="chat-input" data-form="chat-send">${select('Study mode','mode',[['explain','Explain simply'],['steps','Step by step'],['quiz','Quiz me'],['flashcards','Make flashcards'],['summarize','Summarize notes'],['plan','Plan revision']],view.chatMode || 'explain')}${ctx.s.notes.length ? select('Source material','source',[['','All notes when relevant'],['none','No notes'],...ctx.s.notes.map(n => [n.id,n.name])],source) : '<input type="hidden" name="source" value="none">'}
      <div class="compose"><textarea name="question" rows="2" required maxlength="2000" aria-label="Your message" placeholder="Ask a study question…"></textarea><button class="btn primary" type="submit" ${view.chatBusy ? 'disabled' : ''}>${icon('send',18)} Send</button></div><div class="chips">${['Explain in detail with examples','Explain more simply','Show another example','Check my understanding'].map(text=>button(text,'chat-prompt',text,'quiet')).join('')}</div><small>Gemini receives your question, recent messages, and matching note excerpts when enabled. Free tier prompts may be used to improve Google products. If unavailable, local study help is clearly labelled.</small></form></section></div>
      <section class="card">${boxHead('Learn on YouTube','','Real topic results · India · English. Video relevance is based on search metadata, not a review of its content.')}<form class="stack" data-form="video-search">${field('Topic to watch','topic',view.videoTopic || '','text','required maxlength="180" placeholder="e.g. binary search for beginners"')}${submit(view.videosBusy?'Finding videos…':'Find 3 videos')}</form><p class="muted">Search only when you ask. Recent results are reused to save the shared daily quota. Only this topic is sent to YouTube.</p>${view.videoError?`<p role="status">${esc(view.videoError)}</p>`:''}<div class="career-grid">${(view.videos || []).map(video=>`<article class="resource-card"><h3>${esc(video.title)}</h3><p>${esc(video.channel)}</p><a class="btn secondary" href="https://www.youtube.com/watch?v=${esc(video.id)}" target="_blank" rel="noopener noreferrer">Watch on YouTube</a></article>`).join('')}</div></section>`;
  }

  function matches(question, source, mode='explain') {
    if (source === 'none') return [];
    const articles = ctx.s.notes.filter(note => !source || note.id === source);
    const words = [...new Set(question.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || [])]
      .filter(word => !['what','how','does','this','that','about','explain','from','notes','the','and','can','summarize','summary','with'].includes(word));
    const hits = [];
    for (const note of articles) {
      for (const page of note.pages) {
        for (let offset = 0; offset < page.text.length; offset += 560) {
          const chunk = page.text.slice(offset,offset+650);
          const lower = chunk.toLowerCase();
          const score = words.reduce((total,word) => total + Number(lower.includes(word)),0);
          if (score || (source && !words.length && offset === 0) || ['summarize','flashcards','quiz'].includes(mode) && offset === 0) hits.push({ label:noteLabel(note,page.page), text:chunk.trim(), score });
        }
      }
    }
    return hits.sort((a,b) => b.score-a.score).slice(0,3);
  }

  function localReply(question, hits, source, mode='explain') {
    if (hits.length && mode === 'summarize') {
      const sentences = hits.flatMap(hit => hit.text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || []).map(text => text.trim()).filter(Boolean);
      return `Quick summary from your notes:\n\n${sentences.slice(0,4).map(text => `• ${text}`).join('\n')}\n\nSource: ${hits.map(hit => hit.label).join(', ')}`;
    }
    if (hits.length && mode === 'flashcards') {
      return hits.slice(0,3).map((hit,index) => {
        const sentence = (hit.text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [hit.text])[0].trim();
        const topic = hit.label.split(' · ')[0];
        return `Card ${index+1}\nFront: What is one key idea from ${topic}?\nBack: ${sentence}\nSource: ${hit.label}`;
      }).join('\n\n');
    }
    if (hits.length && mode === 'quiz') {
      return hits.slice(0,3).map((hit,index) => {
        const sentence = (hit.text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [hit.text])[0].trim();
        return `Question ${index+1}: Explain this idea in your own words: “${sentence}”\nSource: ${hit.label}`;
      }).join('\n\n');
    }
    if (hits.length) return `I found these passages in your study material.\n\n${hits.map(hit => `“${hit.text}”\n${hit.label}`).join('\n\n')}`;
    if (source && source !== 'none') return 'I didn’t find that topic in the selected note. Try one of the terms used in the note or ask for a summary.';
    if (mode === 'quiz' || /quiz|practice question/i.test(question)) {
      const skill = Object.values(skills).find(item => question.toLowerCase().includes(item.name.split(' ')[0].toLowerCase()));
      return skill ? `${skill.questions[0][2]}\n\n${skill.questions[0][3].join(' · ')}\n\nOpen Learn → Practice to answer and get feedback.` : 'Try this retrieval exercise: close your notes and write three things you remember about the topic. Then check your notes, correct one gap, and explain the idea in your own words.';
    }
    if (mode === 'plan' || /revision|study plan|plan a/i.test(question)) {
      const next = [...ctx.s.events].filter(event => event.kind === 'Exam' && event.date >= today()).sort((a,b) => a.date.localeCompare(b.date))[0];
      return `${next ? `Let’s prepare for ${next.title} on ${formatDate(next.date)}.\n\n` : ''}Try a 25-minute revision session.\n\n1. Spend 5 minutes recalling the key ideas without notes.\n2. Spend 15 minutes practising two examples or answering questions.\n3. Use the last 5 minutes to correct a mistake and write what to revisit.\n\nAdd it as a study task so you can track your progress.`;
    }
    const match = localTopics.find(([pattern]) => pattern.test(question));
    return match ? match[1] : 'I can help with revision plans, practice prompts, common study topics, and passages from your notes. Add material about this topic in Study Space, then ask me to look it up. For an open-ended explanation, switch on Gemini when it’s connected.';
  }

  function mates() {
    return `${heading('Study mates','Create a study room to share a goal, schedule a session, and check in together.')}
      <div class="two-col"><section class="card">${boxHead('Create a room')}<form class="stack" data-form="room-create">${field('Room name','title','','text','required maxlength="70" placeholder="Discrete maths revision"')}${submit('Create room')}</form></section>
      <section class="card">${boxHead('Join a room')}<form class="stack" data-form="room-join">${field('Invite code','code','','text','required minlength="10" maxlength="10" placeholder="Enter the 10-character code"')}${submit('Join room')}</form></section></div>
      ${ctx.s.roomCodes.length ? `<section class="card">${boxHead('Your rooms')}<div class="chips">${ctx.s.roomCodes.map(item => button(esc(item.title),'open-room',item.code,room?.code === item.code ? 'primary' : 'secondary')).join('')}</div>${roomError ? `<p class="muted">${esc(roomError)}</p>` : ''}</section>` : ''}
      ${room ? `<section class="card">${boxHead(esc(room.title),button('Refresh','open-room',room.code,'quiet'),`Invite code ${room.code}`)}
      <div class="two-col"><div>${room.host ? `<form class="stack" data-form="room-update">${field('Shared goal','goal',room.goal,'text','maxlength="180"')}${field('Next session','meeting',room.meeting,'datetime-local')}${submit('Save room plan')}</form>` : `<h3>Shared goal</h3><p>${esc(room.goal || 'The host has not added a goal yet.')}</p><h3>Next session</h3><p>${room.meeting ? esc(new Date(room.meeting).toLocaleString('en-IN')) : 'To be scheduled'}</p>`}</div>
      <div><h3>Members</h3>${room.members.map(member => `<div class="record"><div class="record-content"><strong>${esc(member.name)}</strong></div><span class="pill">${member.check_ins} check-ins</span></div>`).join('')}${button('Check in today','room-check',room.code,'secondary','check')}</div></div>
      ${ctx.hosted ? `<div class="room-chat"><div class="card-head"><div><h3>Group chat</h3><p>Messages sync live between members.</p></div>${button('Refresh messages','room-chat-refresh',room.code,'quiet')}</div>${roomChatError ? `<p class="connection-status error" role="alert">${esc(roomChatError)}</p>` : ''}<div class="room-messages" aria-live="polite">${roomMessagesHtml()}</div><form class="compose" data-form="room-chat-send"><textarea name="text" rows="2" maxlength="1000" required aria-label="Group message" placeholder="Message your study mates…"></textarea><button class="btn primary" type="submit">Send</button></form></div>` : ''}</section>` : ''}`;
  }

  function roomMessagesHtml() {
    return roomMessages.length ? roomMessages.map(message => `<div class="room-message"><strong>${esc(message.name)}</strong><span>${esc(message.text)}</span></div>`).join('') : '<p class="muted">No messages yet. Say hello to your study mates.</p>';
  }
  function watchingRoom(code) {
    if(!ctx.hosted || watchedCode===code) return;
    stopRoomWatch?.();watchedCode=code;
    const show=()=>{if(ctx.route()==='mates' && !document.activeElement?.closest('[data-form="room-update"], [data-form="room-chat-send"]')) render();};
    stopRoomWatch=watchHostedRoom(code,{
      room:latest=>{if(room?.code!==code)return;room={...room,...latest};show();},
      members:list=>{if(room?.code!==code)return;room.members=list;show();},
      messages:list=>{if(room?.code!==code)return;roomMessages=list;roomChatError='';const area=document.querySelector('.room-messages');if(area) {area.innerHTML=roomMessagesHtml();area.scrollTop=area.scrollHeight;}},
      error:err=>{if(room?.code!==code)return;roomChatError=describeError(err);show();},
    });
  }

  async function roomCall(action,data) {
    const result = await api('rooms',{ ...data, action, token:ctx.s.token, name:ctx.s.name });
    if(room?.code!==result.code) {roomMessages=[];stopRoomWatch?.();stopRoomWatch=null;watchedCode='';}
    room = result; roomError = '';
    if (!ctx.s.roomCodes.some(item => item.code === room.code)) update(s => { s.roomCodes.push({ code:room.code,title:room.title }); });
    else render();
    watchingRoom(result.code);
    return result;
  }
  async function refreshRoomMessages(code) {
    try { const list=(await api('room-messages',{code})).messages;if(room?.code===code)roomMessages=list;roomChatError=''; }
    catch(error) {roomChatError=describeError(error);}
    if(room?.code===code && ctx.route()==='mates') render();
  }

  function addNote(name,pages) {
    if (!name.trim() || !pages.some(page => page.text.trim())) throw new Error('Enter a title and some notes.');
    update(s => {
      if (s.notes.length >= 12) throw new Error('Your Study Space holds up to 12 documents. Remove an older note to add another.');
      s.notes.unshift({ id:uuid(), name:name.trim(), pages });
    });
    toast('Material saved to Study Space.');
  }

  return {
    pages:{buddy:inventory,notes,chat,mates},
    refreshCapabilities() { capabilities=undefined; },
    reset() { stopRoomWatch?.();stopRoomWatch=null;watchedCode='';room=undefined; roomError=undefined; roomMessages=[]; roomChatError=''; previewItem=undefined; previewBuddy=undefined; capabilities=undefined; },
    afterRender(page) {
      if(page!=='mates' && stopRoomWatch) {stopRoomWatch();stopRoomWatch=null;watchedCode='';}
      if(page==='mates' && room) watchingRoom(room.code);
      if (page==='chat') { const messages = document.querySelector('#messages'); if (messages) messages.scrollTop = messages.scrollHeight; }
      if (['chat','notes'].includes(page) && !capabilities) {
        capabilities = {};
        api('status').then(value => {
          capabilities = value;
          const allowed = document.querySelector('#file-formats');
          if (allowed) allowed.textContent = formats();
          const cloud = document.querySelector('#chat-cloud');
          if (cloud) cloud.innerHTML = chatSwitch();
          const mode = document.querySelector('#chat-mode');
          if (mode && ctx.s.cloud && value.gemini) mode.textContent = 'Gemini chat';
        }).catch(() => { capabilities = { unavailable:true }; });
      }
      if (page === 'mates' && !room && !roomError && ctx.s.roomCodes.length && !view.loadingRoom) {
        view.loadingRoom = true;
        roomCall('get',{ code:ctx.s.roomCodes[0].code }).catch(err => { roomError=describeError(err); render(); }).finally(() => { view.loadingRoom=false; });
      }
    },
    actions:{
      'collection-view'(value) {if(!['store','inventory'].includes(value)) return;view.collectionView=value;view.characterGroup=value==='inventory'?'all':'sanrio';render();},
      'preview-item'(id) {const item=shop.find(item=>item.id===id);if(id && !item) return;if(item?.signedInOnly && !ctx.signedIn) throw new Error('Sign in to preview this item.');previewItem=id || undefined;previewBuddy=!id?undefined:item?.type==='buddy'?item.id:item?.forBuddy || previewBuddy;render();},
      'reward-history'() { view.allRewards=!view.allRewards; render(); },
      'shop-tab'(tab) { view.shopTab = tab; render(); },
      'filter-outfits'(_, input) {
        view.outfitsForBuddy = input.checked;
        render();
        document.querySelector('[data-action="filter-outfits"]')?.focus({preventScroll:true});
      },
      'character-group'(group) { if (group === 'all' || buddyCollections.some(([key]) => key === group)) { view.characterGroup=group; render(); } },
      'preview-buddy'(id) { if(buddies[id]?.signedInOnly && !ctx.signedIn) throw new Error('Sign in to view this character.');previewItem=buddies[id]?id:undefined;previewBuddy=previewItem;render(); },
      'buddy-action'(action) {
        if (!['wave','cheer','study','happy','dance','rest','highfive'].includes(action)) return;
        view.buddyAction=action;
        render();
        clearTimeout(view.buddyActionTimer);
        view.buddyActionTimer=setTimeout(() => { view.buddyAction=''; if (ctx.route()==='buddy') render(); },2800);
      },
      'buy-item'(id) {
        const item = shop.find(item => item.id === id);
        if (!item) return;
        if(item.signedInOnly && !ctx.signedIn) throw new Error('Sign in to unlock this item.');
        if(buddies[id]?.artPending) throw new Error('Generated artwork for this character is pending.');
        if(item.type === 'outfit' && !item.forBuddy && !outfitFits(item, ctx.s.buddy)) throw new Error('Select a compatible buddy before buying this outfit.');
        update(s => { if (s.owned.includes(id)) return; if (s.stars < item.cost) throw new Error(`You need ${item.cost - s.stars} more stars.`);
          spendStars(s,`buy-${id}`,`Bought ${item.name}`,item.cost,today());s.owned.push(id); });
        toast(`${item.name} unlocked!`);
      },
      'equip-item'(id) {
        const item = shop.find(item => item.id === id);
        if (!item) return;
        if(item.signedInOnly && !ctx.signedIn) throw new Error('Sign in to equip this item.');
        if (!ctx.s.owned.includes(id)) return;
        if (item.type === 'outfit' && !outfitFits(item, ctx.s.buddy)) throw new Error('Equip a compatible buddy first.');
        previewItem=undefined;
        previewBuddy=undefined;
        update(s => {
          if (item.type === 'outfit') {
            s.outfits ??= {};
            if (s.outfits[s.buddy] === id) delete s.outfits[s.buddy];
            else s.outfits[s.buddy] = id;
            return;
          }
          s[item.type] = item.type !== 'buddy' && s[item.type] === id ? '' : id;
        });
      },
      'note-preview'(id) {
        const note = ctx.s.notes.find(note => note.id === id);
        if (note) open(note.name,`<div class="note-preview">${note.pages.map(page => `<section>${page.page ? `<h3>Page or slide ${page.page}</h3>` : ''}<pre>${esc(page.text)}</pre></section>`).join('')}</div>`);
      },
      'note-ask'(id) { view.newChat=true; view.chatSource=id; go('chat'); },
      'note-confirm'(id) { open('Remove this material?',`<p>This removes the imported text from Study Space.</p><div class="form-actions">${button('Cancel','close')}${button('Remove','note-delete',id,'danger')}</div>`); },
      'note-delete'(id) { update(s => { s.notes=s.notes.filter(note => note.id!==id); for (const thread of s.threads) if (thread.source===id) thread.source=''; }); if (view.chatSource===id) view.chatSource=''; close(); },
      'chat-thread'(id) { view.thread=id; view.newChat=false; view.chatSource=undefined; render(); },
      'new-thread'() { view.newChat=true; view.chatSource=undefined; render(); document.querySelector('[name="question"]')?.focus(); },
      'thread-confirm'(id) { open('Delete this conversation?',`<p>The messages in this conversation will be removed.</p><div class="form-actions">${button('Cancel','close')}${button('Delete','thread-delete',id,'danger')}</div>`); },
      'thread-delete'(id) { if (view.chatBusy) throw new Error('Wait for your buddy to reply before deleting this conversation.'); update(s => { s.threads=s.threads.filter(t => t.id!==id); }); close(); },
      'chat-prompt'(text) { const input=document.querySelector('[name="question"]'); if(input) { input.value=text; input.focus(); } },
      'cloud-toggle'(_,target) {
        update(s => { s.cloud=target.checked; },false);
        const mode = document.querySelector('#chat-mode');
        if (mode) mode.textContent = target.checked ? 'Gemini chat' : 'Local study help';
        if (target.checked) toast('Gemini receives your messages and relevant note excerpts when you send.');
      },
      async 'open-room'(code) { await roomCall('get',{code}); },
      async 'room-check'(code) { await roomCall('check-in',{code}); toast('Today’s check-in is recorded.'); },
      'room-chat-refresh':code => refreshRoomMessages(code),
    },
    forms:{
      async 'video-search'({topic}) {
        if(view.videosBusy) return;
        view.videoTopic=topic.trim();view.videosBusy=true;view.videoError=''; render();
        try {view.videos=(await api('videos',{topic:view.videoTopic})).videos; if(!view.videos.length) view.videoError='No matching videos found. Try a more specific topic.';}
        catch(error) {view.videoError=describeError(error);view.videos=[];}
        finally {view.videosBusy=false;render();}
      },
      'note-paste':({name,text}) => addNote(name,[{page:null,text:text.trim()}]),
      async upload(_,form) {
        const file = form.elements.document.files[0];
        const limit = ctx.hosted ? 3 : 6;
        if (!file || file.size > limit*1024*1024) throw new Error(`Choose a file under ${limit} MB.`);
        const encoded = await new Promise((resolve,reject) => {
          const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]);
          reader.onerror = () => reject(new Error('The file could not be opened.')); reader.readAsDataURL(file);
        });
        const result = await api('extract',{name:file.name,content:encoded}); addNote(file.name,result.pages);
      },
      async 'chat-send'({question,source,mode='explain'}) {
        question = question.trim();
        if (!question || view.chatBusy) return;
        if (!['explain','steps','quiz','flashcards','summarize','plan'].includes(mode)) mode='explain';
        view.chatMode=mode;
        let thread = view.newChat ? null : activeThread();
        const id = thread?.id || uuid();
        const history = thread?.messages.map(message => ({ role:message.role==='user' ? 'user' : 'model',text:message.text })) || [];
        view.thread=id; view.newChat=false; view.chatSource=undefined; view.chatBusy=true;
        try {
          update(s => {
            thread = s.threads.find(item => item.id===id);
            if (!thread) { thread={ id,title:question.slice(0,55),source,messages:[] }; s.threads.unshift(thread); }
            thread.source=source; thread.messages.push({role:'user',text:question});
          });
          const hits = matches(question,source,mode);
          let answer;
          if (ctx.s.cloud && capabilities?.gemini) {
            try { answer=(await api('chat',{ question,mode,history:history.slice(-8),sources:hits.map(hit => `${hit.label}\n${hit.text}`).join('\n\n') })).answer; }
            catch (error) { toast(`Gemini could not reply. ${describeError(error)} Using local study help.`); }
          }
          if (!answer) answer='Local study help (not a Gemini response)\n\n'+localReply(question,hits,source,mode);
          update(s => { const record = s.threads.find(item => item.id===id); record?.messages.push({role:'buddy',text:answer}); },false);
        } finally { view.chatBusy=false; render(); }
      },
      async 'room-create'({title}) { await roomCall('create',{title}); toast('Room created. Share the invite code with your study mates.'); },
      async 'room-join'({code}) { await roomCall('join',{code}); toast('You joined the room.'); },
      async 'room-update'({goal,meeting}) { if (room) await roomCall('update',{code:room.code,goal,meeting}); toast('Room plan saved.'); },
      async 'room-chat-send'({text}) {
        if(!room || !ctx.hosted) throw new Error('Join a hosted study room to use group chat.');
        const code=room.code;
        await api('room-messages',{action:'send',code,text});
        if(room?.code===code) render();
      },
    },
  };
}

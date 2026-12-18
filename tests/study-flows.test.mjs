import test from 'node:test';
import assert from 'node:assert/strict';
import {queueReward,pendingRewards,claimRewards,spendStars} from '../web/rewards.js';
import {planner} from '../web/planner.js';
import {learning} from '../web/learn.js';
import {partner} from '../web/partner.js';
import {buddies,shop,today} from '../web/ui.js';
import {fittings,fittedAccessory,homeScene} from '../web/room-art.js';
import {fittedOutfit,outfitFits,repairLegacyOutfits} from '../web/wardrobe.js';
import {personalGemini} from '../web/firebase-hosted.js';
import {addPasswordToVerifiedUser} from '../web/password-link.js';
import {changeAccountPassword} from '../web/password-change.js';

globalThis.document={querySelector:()=>null};

test('verified email-link account adds a password to the same Firebase uid',async()=>{
  const user={uid:'student-1',email:'student@example.com',emailVerified:true,getIdToken:async()=> 'verified-token'};
  let captured;
  const result=await addPasswordToVerifiedUser(user,'public-browser-key','example-password',async(url,options)=>{
    captured={url,options};
    return {ok:true,json:async()=>({localId:'student-1'})};
  });
  assert.equal(result.localId,user.uid);
  assert.match(captured.url,/accounts:signUp\?key=public-browser-key$/);
  assert.deepEqual(JSON.parse(captured.options.body),{idToken:'verified-token',email:user.email,password:'example-password',returnSecureToken:true});
  assert.equal(captured.options.method,'POST');
});

test('password linking rejects unverified users, server errors, and a changed uid',async()=>{
  const user={uid:'student-1',email:'student@example.com',emailVerified:false,getIdToken:async()=> 'verified-token'};
  await assert.rejects(addPasswordToVerifiedUser(user,'key','password',()=>assert.fail('must not call network')),/Verify your email/);
  user.emailVerified=true;
  await assert.rejects(addPasswordToVerifiedUser(user,'key','password',async()=>({ok:false,json:async()=>({error:{message:'EMAIL_EXISTS'}})})),/already has a password/);
  await assert.rejects(addPasswordToVerifiedUser(user,'key','password',async()=>({ok:true,json:async()=>({localId:'different'})})),/different account/);
});

test('changing a password reauthenticates with the current password before updating it',async()=>{
  const calls=[];
  const user={email:'student@example.com'};
  const sdk={
    EmailAuthProvider:{credential:(email,password)=>{calls.push('credential');return {email,password};}},
    reauthenticateWithCredential:async(current,credential)=>{assert.equal(current,user);assert.deepEqual(credential,{email:user.email,password:'old-password'});calls.push('reauthenticate');},
    updatePassword:async(current,password)=>{assert.equal(current,user);assert.equal(password,'new-password');calls.push('update');},
  };
  await changeAccountPassword(sdk,{currentUser:user},'old-password','new-password','new-password');
  assert.deepEqual(calls,['credential','reauthenticate','update']);
  await assert.rejects(changeAccountPassword(sdk,{currentUser:user},'old-password','different','mismatch'),/do not match/);
  assert.deepEqual(calls,['credential','reauthenticate','update']);
});
const base=()=>({stars:10,rewards:[],tasks:[],sessions:[],timer:null,courses:[{id:'c',name:'Maths'}],marks:[],events:[],classes:[],attendance:{},roadmap:{},career:'',attempts:[],notes:[],threads:[],savedResources:[],roomCodes:[],owned:['chibi_boy'],buddy:'chibi_boy'});
function harness(){
  let state=base(),tick;
  const ctx={get s(){return state;},view:{},update:fn=>{const next=structuredClone(state);fn(next);state=next;},award:(s,id,title,stars)=>queueReward(s,id,title,stars,today()),open(){},close(){},toast(){},render(){},go(){},route:()=> 'focus',signedIn:true};
  const original=globalThis.setInterval;globalThis.setInterval=fn=>{tick=fn;return 0;};
  const plan=planner(ctx);globalThis.setInterval=original;
  return {ctx,plan,learn:learning(ctx),room:partner(ctx),tick:()=>tick()};
}

test('existing balances stay claimed; new rewards persist until claimed once',()=>{
  const s=base();s.rewards.push({id:'legacy',title:'Existing',date:today(),stars:10});
  assert.equal(pendingRewards(s).length,0);
  assert.equal(queueReward(s,'task-a','Task',3,today()),3);
  assert.equal(queueReward(s,'task-a','Task',3,today()),0);
  assert.equal(s.stars,10);
  const restored=JSON.parse(JSON.stringify(s));
  assert.equal(pendingRewards(restored).length,1);
  assert.equal(claimRewards(restored,'task-a'),3);
  assert.equal(claimRewards(restored,'task-a'),0);
  assert.equal(restored.stars,13);
  assert.equal(claimRewards(restored,'legacy'),0);
  queueReward(restored,'focus-a','Focus',5,today());queueReward(restored,'quiz-a','Quiz',4,today());
  assert.equal(claimRewards(restored),9);assert.equal(claimRewards(restored),0);assert.equal(restored.stars,22);
});

test('actual task completion, undo/redo and focus completion queue rewards without duplicates',()=>{
  const h=harness();h.ctx.s.tasks.push({id:'t',title:'Review notes',done:false});
  for(let i=0;i<3;i++)h.plan.actions['toggle-task']('t');
  assert.equal(h.ctx.s.tasks[0].done,true);assert.equal(pendingRewards(h.ctx.s).length,1);assert.equal(h.ctx.s.stars,10);
  h.ctx.s.timer={id:'f',end:Date.now()-1,minutes:25,title:'Focus'};
  h.tick();h.tick();
  assert.equal(h.ctx.s.sessions.length,1);assert.equal(pendingRewards(h.ctx.s).reduce((n,r)=>n+r.stars,0),8);
  assert.equal(h.ctx.s.timer,null);
  h.plan.forms['focus-start']({minutes:'1',course:'c'});h.plan.actions['stop-focus']();h.tick();
  assert.equal(h.ctx.s.sessions.length,1);assert.equal(claimRewards(h.ctx.s),8);assert.equal(h.ctx.s.stars,18);
});

test('Today shows and updates an active focus timer, then returns to the start prompt when ended',()=>{
  const h=harness();
  h.ctx.s.timer={id:'live',end:Date.now()+4*60_000,minutes:25,title:'Review algebra',course:'c'};
  let displayed='',displayedStudyTime='';
  const previousDocument=globalThis.document;
  globalThis.document={querySelector(selector){
    if(selector==='#clock')return {set textContent(value){displayed=value;}};
    if(selector==='#today-study-time')return {set textContent(value){displayedStudyTime=value;}};
    assert.fail(`Unexpected selector: ${selector}`);
  }};
  try { h.tick(); } finally { globalThis.document=previousDocument; }
  assert.match(displayed,/^\d+:\d{2}$/);
  assert.match(displayedStudyTime,/^\d+ min$/);
  const active=h.plan.pages.today();
  assert.match(active,/FOCUS SESSION IN PROGRESS/);
  assert.match(active,/id="clock"/);
  assert.match(active,/Review algebra/);
  assert.match(active,/Maths/);
  assert.match(active,/Open study timer/);
  assert.match(active,/End session early/);
  assert.match(active,/Last 7 days, including this session/);
  h.plan.actions['stop-focus']();
  assert.doesNotMatch(h.plan.pages.today(),/FOCUS SESSION IN PROGRESS/);
  assert.match(h.plan.pages.today(),/Start focus session/);
});

test('marks milestones, practice daily limits and roadmap completion reward once',()=>{
  const h=harness();
  for(const earned of ['60','80','95'])h.plan.forms.marks({id:'m',title:'Exam',course:'c',earned,total:'100',date:today()});
  assert.equal(pendingRewards(h.ctx.s).length,2);
  for(const status of ['Done','Learning','Done'])h.learn.actions['roadmap-status'](status,{dataset:{id:'python'}});
  for(let round=0;round<2;round++){
    h.learn.forms['start-quiz']({skill:'python',difficulty:'All levels'});
    while(h.ctx.view.quiz)h.learn.forms.answer({answer:'test'});
  }
  assert.equal(h.ctx.s.attempts.length,2);assert.equal(pendingRewards(h.ctx.s).length,4);
  assert.equal(claimRewards(h.ctx.s),19);assert.equal(h.ctx.s.stars,29);
});

test('pending stars cannot be spent; purchases deduct the balance exactly once',()=>{
  const h=harness();queueReward(h.ctx.s,'r','Reward',60,today());
  assert.throws(()=>h.room.actions['buy-item']('alien_x'),/more stars/);
  assert.equal(claimRewards(h.ctx.s),60);
  h.room.actions['buy-item']('alien_x');h.room.actions['buy-item']('alien_x');
  assert.equal(h.ctx.s.stars,10);assert.ok(h.ctx.s.owned.includes('alien_x'));
  assert.equal(h.ctx.s.rewards.find(r=>r.id==='buy-alien_x').stars,-60);
  assert.equal(pendingRewards(h.ctx.s).length,0);
  assert.throws(()=>spendStars(h.ctx.s,'bad','Bad',-10,today()));
});

test('all accessories have portrait fittings; home and item previews leave equipment and stars intact',()=>{
  const h=harness();const before=structuredClone(h.ctx.s);
  for(const [id,buddy] of Object.entries(buddies)){
    if(buddy.artPending)continue;
    assert.ok(fittings[id],id);
    for(const item of shop.filter(i=>i.type==='wear')){
      const html=fittedAccessory(id,item);assert.match(html,/accessory-art/);assert.doesNotMatch(html,/NaN|undefined/);
    }
  }
  const homes=shop.filter(i=>i.type==='home');assert.equal(new Set(homes.map(h=>homeScene(h.id))).size,homes.length);
  for(const item of shop.filter(i=>i.type!=='buddy')){
    h.room.actions['preview-item'](item.id);const html=h.room.pages.buddy();
    assert.match(html,/Preview only|This outfit does not fit/);assert.deepEqual(h.ctx.s,before);
  }
  h.room.actions['preview-item']('kuromi');
  h.room.actions['preview-item']('crown');
  assert.match(h.room.pages.buddy(),/sprite-kuromi room-sprite/);
  assert.match(h.room.pages.buddy(),/fitted-crown/);
  assert.deepEqual(h.ctx.s,before);
});

test('all supported outfit fits stay on the sprite and tailored previews put them on the intended buddy',()=>{
  const h = harness();
  const outfits = shop.filter(item => item.type === 'outfit');
  for (const [id, buddy] of Object.entries(buddies)) {
    if (buddy.artPending) continue;
    for (const item of outfits) {
      const markup = fittedOutfit(id, item);
      const fits = item.forBuddy ? item.forBuddy === id : ['chibi_boy','chibi_girl'].includes(id);
      assert.equal(outfitFits(item, id), fits, `${id} / ${item.id}`);
      if (!fits) {
        assert.equal(markup, '');
        continue;
      }
      const match = markup.match(/left:([\d.]+)%;top:([\d.]+)%;width:([\d.]+)%;height:([\d.]+)%/);
      assert.ok(match, `${id} / ${item.id}`);
      const [, x, y, width, height] = match.map(Number);
      assert.ok(x - width / 2 >= 0 && x + width / 2 <= 100 && y >= 0 && y + height <= 100);
      assert.ok(width > 0 && height > 0);
    }
  }
  h.room.actions['preview-item']('orbit_suit');
  assert.match(h.room.pages.buddy(), /sprite-orbit room-sprite/);
  assert.match(h.room.pages.buddy(), /dressed-orbit_suit/);
  assert.doesNotMatch(h.room.pages.buddy(), /fitted-outfit/);
  assert.equal(h.ctx.s.buddy, 'chibi_boy');
});

test('outfit purchases charge once and each buddy remembers its own outfit alongside accessories',()=>{
  const h = harness();
  Object.assign(h.ctx.s, {stars:100, wear:'glasses', owned:['chibi_boy','chibi_girl','glasses']});
  const {actions} = h.room;
  actions['buy-item']('akshu_cardigan');
  actions['buy-item']('akshu_cardigan');
  assert.equal(h.ctx.s.stars, 74);
  assert.throws(() => actions['equip-item']('akshu_cardigan'), /compatible buddy/);
  actions['buy-item']('campus_vest');
  actions['equip-item']('campus_vest');
  actions['equip-item']('chibi_girl');
  actions['equip-item']('akshu_cardigan');
  actions['equip-item']('chibi_boy');
  assert.deepEqual(h.ctx.s.outfits, {chibi_boy:'campus_vest', chibi_girl:'akshu_cardigan'});
  assert.match(h.room.pages.buddy(), /dressed-campus_vest/);
  assert.doesNotMatch(h.room.pages.buddy(), /fitted-outfit/);
  assert.match(h.room.pages.buddy(), /aria-label="Study glasses"/);
  actions['equip-item']('campus_vest');
  assert.deepEqual(h.ctx.s.outfits, {chibi_girl:'akshu_cardigan'});
  assert.equal(h.ctx.s.wear, 'glasses');
});

test('legacy outfits are repaired, removed character outfits are cleared and purchases refunded once',()=>{
  const state=base();
  state.outfits={my_melody:'campus_vest',ben_tennyson:'rain_jacket'};
  state.owned.push('my_melody','ben_tennyson','campus_vest','rain_jacket','ben_hoodie');
  state.rewards.push({id:'buy-ben_hoodie',title:'Bought Green mission vest',stars:-26,date:'2026-12-17',claimed:true});
  const before=state.stars;
  assert.equal(repairLegacyOutfits(state),true);
  assert.deepEqual(state.outfits,{my_melody:'melody_cape'});
  assert.ok(state.owned.includes('campus_vest') && state.owned.includes('rain_jacket'));
  assert.ok(state.owned.includes('melody_cape') && !state.owned.includes('ben_hoodie'));
  assert.equal(state.stars,before+26);
  assert.equal(repairLegacyOutfits(state),false);
  assert.equal(state.stars,before+26);
  assert.ok(!shop.some(item=>['gwen_hoodie','ben_hoodie','cosmic_vest'].includes(item.id)));
});

test('Gemini probe errors explain quota, rejected key, unavailable model, network and timeout',async()=>{
  const saved=globalThis.fetch;const key='test-key';
  try{
    for(const [status,message]of [[429,/free quota/],[403,/key was not accepted/],[404,/model is unavailable/],[503,/Google could not/]]){
      globalThis.fetch=async(url,options)=>{assert.ok(!url.includes(key));assert.equal(options.headers['x-goog-api-key'],key);return {ok:false,status};};
      await assert.rejects(personalGemini(key,'test',{question:'Ready'},true),message);
    }
    globalThis.fetch=async()=>{throw new TypeError('Failed to fetch');};
    await assert.rejects(personalGemini(key,'test',{question:'Ready'},true),/internet connection/);
    globalThis.fetch=async()=>{throw Object.assign(new Error(),{name:'TimeoutError'});};
    await assert.rejects(personalGemini(key,'test',{question:'Ready'},true),/30 seconds/);
    globalThis.fetch=async()=>({ok:true,json:async()=>({candidates:[{content:{parts:[{text:'Ready'}]}}]})});
    assert.deepEqual(await personalGemini(key,'test',{question:'Ready'},true),{answer:'Ready'});
  }finally{globalThis.fetch=saved;}
});

test('Gemini key shape accepts legacy keys and AQ auth keys, and rejects malformed values',()=>{
  const valid=/^(?:[A-Za-z0-9_-]{30,200}|AQ\.[A-Za-z0-9_-]{30,500})$/;
  assert.equal(valid.test('AIzaSy'+'A'.repeat(33)),true);
  assert.equal(valid.test('AQ.'+'A'.repeat(49)),true);
  for(const value of ['', 'AQ.', ' AQ.'+'A'.repeat(49), 'AQ.'+'A'.repeat(20), 'AIza with spaces'])assert.equal(valid.test(value),false);
});

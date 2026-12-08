'use strict';
// Pure deterministic state transitions. No client-supplied timestamps or scores.
class GameError extends Error { constructor(code,message){super(message);this.code=code;} }
const fail=(code,message)=>{throw new GameError(code,message)};
const values=o=>Object.values(o||{});
const byRank=(a,b)=>b.score-a.score || b.correct-a.correct || a.totalResponseMs-b.totalResponseMs || a.joinedAt-b.joinedAt || (a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0);
function createRoom({id,pin,hostId,quiz,now,settings={}}){
 const {questions}=quiz;
 if(!questions?.length) fail('failed-precondition','Quiz has no questions.');
 return {expiresAt:now+4*3600000, nextDeadline:0, finalization:'none', private:{quiz:structuredClone(quiz),responses:{},settings:{speed:settings.speed!==false,streak:settings.streak===true,maxPlayers:Math.min(100,Math.max(2,settings.maxPlayers||50)),lateJoin:settings.lateJoin===true}}, members:{},personal:{}, public:{id,pin,hostId,title:quiz.title,state:'LOBBY',version:0,index:-1,total:questions.length,locked:false,players:{},answerCount:0,leaderboard:[]}};
}
function touch(r){r.public.version++;return r;}
function join(r,uid,nickname,avatar,now){
 if(now>=r.expiresAt || ['COMPLETED','CANCELLED','EXPIRED'].includes(r.public.state)) fail('failed-precondition','Game has ended.');
 if(r.removed?.[uid])fail('permission-denied','You were removed from this game.');
 if(r.members?.[uid])return r;
 if(r.public.locked || (r.public.state!=='LOBBY' && (!r.private.settings.lateJoin || r.public.state!=='LEADERBOARD' || r.public.index+1>=r.public.total)))fail('failed-precondition','Joining is closed.');
 const players=values(r.members);
 if(players.length>=r.private.settings.maxPlayers)fail('resource-exhausted','Room is full.');
 if(players.some(p=>p.nickname.toLowerCase()===nickname.toLowerCase()))fail('already-exists','Nickname is in use.');
 const p={uid,nickname,avatar,joinedAt:now,score:0,correct:0,streak:0,totalResponseMs:r.public.state==='LEADERBOARD'?r.private.quiz.questions.slice(0,r.public.index+1).reduce((sum,q)=>sum+q.seconds*1000,0):0};
 (r.members??={})[uid]=p;(r.public.players??={})[uid]={uid,nickname,avatar};(r.personal??={})[uid]={score:0,streak:0,submitted:false};if(r.public.state==='LEADERBOARD')leaderboard(r);return r;
}
function remove(r,uid){if(!r.members?.[uid])return r;(r.removed??={})[uid]=true;delete r.members[uid];if(r.public.players)delete r.public.players[uid];if(r.personal)delete r.personal[uid];if(r.presence)delete r.presence[uid];if(r.public.state==='LEADERBOARD')leaderboard(r);return touch(r);}
function openQuestion(r,now){
 const p=r.public, index=p.index+1, q=r.private.quiz.questions[index];
 if(!q)fail('failed-precondition','No next question.');
 p.index=index;p.state='QUESTION_ACTIVE';p.question={id:`${index}-${p.version+1}`,type:q.type,text:q.text,options:q.options||[],durationMs:q.seconds*1000,points:q.points};p.deadline=now+q.seconds*1000;p.startedAt=now;p.answerCount=0;delete p.reveal;delete p.remainingMs;r.nextDeadline=p.deadline;
 for(const uid of Object.keys(r.members||{})){(r.personal??={})[uid]={score:r.members[uid].score,streak:r.members[uid].streak,submitted:false};}return touch(r);
}
function submit(r,uid,{questionId,version,answer},now){
 const p=r.public;
 if(now>=r.expiresAt||p.state!=='QUESTION_ACTIVE'||p.question?.id!==questionId||p.version!==version||now>=p.deadline)fail('failed-precondition','Question is closed or changed.');
 if(!r.members?.[uid])fail('permission-denied','Not a player.');
 const q=r.private.quiz.questions[p.index], map=(r.private.responses??={})[questionId]??={};
 if(map[uid])return r;
 if(q.type==='short'){if(typeof answer!=='string'||!answer.trim()||answer.length>300)fail('invalid-argument','Invalid answer.');}
 else {if(!Array.isArray(answer)||!answer.length||new Set(answer).size!==answer.length||answer.some(i=>!Number.isInteger(i)||i<0||i>=q.options.length)||((q.type!=='multi')&&answer.length!==1))fail('invalid-argument','Invalid options.');}
 map[uid]={answer,responseMs:Math.max(0,Math.min(q.seconds*1000,q.seconds*1000-(p.deadline-now))),submittedAt:now};r.personal[uid].submitted=true;p.answerCount=Object.keys(map).length;return r;
}
function close(r){r.public.state='QUESTION_CLOSED';r.nextDeadline=0;return touch(r);}
function correct(q,answer){if(q.type==='poll')return false;if(q.type==='short')return q.correctText.some(x=>x.trim().toLowerCase()===answer.trim().toLowerCase());return JSON.stringify([...answer].sort((a,b)=>a-b))===JSON.stringify([...q.correct].sort((a,b)=>a-b));}
function reveal(r){
 const p=r.public,q=r.private.quiz.questions[p.index],responses=r.private.responses?.[p.question.id]||{},counts=Array(q.options?.length||0).fill(0);let correctCount=0;
 for(const [uid,m] of Object.entries(r.members||{})){
  const a=responses[uid],ok=!!a&&correct(q,a.answer);let earned=0;
  if(a&&Array.isArray(a.answer))for(const i of a.answer)counts[i]++;
  if(ok){correctCount++;m.correct++;m.streak++;earned=Math.round(q.points*(r.private.settings.speed?Math.max(.5,1-.5*a.responseMs/(q.seconds*1000)):1));if(r.private.settings.streak)earned+=Math.min(200,Math.max(0,m.streak-1)*50);m.score+=earned;}else if(q.type!=='poll')m.streak=0;
  if(a)m.totalResponseMs+=a.responseMs;else m.totalResponseMs+=q.seconds*1000;
  r.personal[uid]={score:m.score,streak:m.streak,submitted:!!a,earned,correct:ok,wasPoll:q.type==='poll'};
 }
 p.reveal={correct:q.type==='short'?[]:q.correct||[],correctText:q.type==='short'?q.correctText:[],counts,correctCount,submitted:Object.keys(responses).length};
 (r.private.questionStats??={})[p.question.id]={text:q.text,type:q.type,correct:correctCount,submitted:Object.keys(responses).length,eligible:values(r.members).length,counts,responseTotalMs:values(responses).reduce((s,a)=>s+a.responseMs,0)};
 p.state='ANSWER_REVEAL';return touch(r);
}
function leaderboard(r){r.public.leaderboard=values(r.members).sort(byRank).map((m,i)=>({uid:m.uid,nickname:m.nickname,avatar:m.avatar,score:m.score,correct:m.correct,rank:i+1,streak:m.streak}));for(const p of r.public.leaderboard){r.personal[p.uid].rank=p.rank;}return r;}
function transition(r,actor,action,version,now){
 const p=r.public;if(actor!==p.hostId)fail('permission-denied','Host only.');if(version!==p.version)fail('aborted','Game changed; retry.');if(now>=r.expiresAt)fail('failed-precondition','Game expired.');
 if(['COMPLETED','CANCELLED','EXPIRED'].includes(p.state))fail('failed-precondition','Game has ended.');
 switch(action){
 case 'lock':if(!['LOBBY','LEADERBOARD'].includes(p.state))break;p.locked=!p.locked;return touch(r);
 case 'cancel':p.state='CANCELLED';r.nextDeadline=0;return touch(r);
 case 'start':if(p.state!=='LOBBY'||!values(r.members).length)break;return openQuestion(r,now);
 case 'close':if(p.state!=='QUESTION_ACTIVE')break;return close(r);
 case 'pause':if(p.state!=='QUESTION_ACTIVE'||now>=p.deadline)break;p.remainingMs=p.deadline-now;p.state='PAUSED';r.nextDeadline=0;return touch(r);
 case 'resume':if(p.state!=='PAUSED')break;p.deadline=now+p.remainingMs;delete p.remainingMs;p.state='QUESTION_ACTIVE';r.nextDeadline=p.deadline;return touch(r);
 case 'reveal':if(p.state!=='QUESTION_CLOSED')break;return reveal(r);
 case 'leaderboard':if(p.state!=='ANSWER_REVEAL')break;leaderboard(r);p.state='LEADERBOARD';return touch(r);
 case 'next':if(p.state!=='LEADERBOARD')break;if(p.index+1<p.total)return openQuestion(r,now);leaderboard(r);p.state='COMPLETED';r.finalization='pending';r.nextDeadline=0;p.completedAt=now;return touch(r);
 }
 fail('failed-precondition','Action not valid in current state.');
}
function deadline(r,questionId,version,now){if(r.public.state==='QUESTION_ACTIVE'&&r.public.question.id===questionId&&r.public.version===version&&now>=r.public.deadline)return close(r);return r;}
export {GameError,createRoom,join,remove,submit,transition,deadline,byRank};

import http from 'node:http';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import {parseCricbuzzScore} from '../real-cricket.js';

test('Cricbuzz score parser accepts the selected match and rejects other matches',()=>{
 const detail={matchId:151239,state:'In Progress',inningsScoreList:[{batTeamName:'AUS',score:228,wickets:10,overs:75.4}]};
 const page='<script>window.__data="'+JSON.stringify({matchScoreDetails:detail}).replaceAll('"','\\"')+'"</script>';
 assert.deepEqual(parseCricbuzzScore(page,151239),detail);
 assert.equal(parseCricbuzzScore(page,148041),null);
 assert.equal(parseCricbuzzScore('<html>No score</html>',151239),null);
});
test('API contract, permissions, over scoring, ordered replay and 50-client fanout', {timeout:30000}, async t=>{
 const dir=mkdtempSync(join(tmpdir(),'krikbuzz-'));
 const port=38000+Math.floor(Math.random()*12000);
 const provider=http.createServer(async(req,res)=>{
  let raw='';for await(const chunk of req)raw+=chunk;
  const {messages}=JSON.parse(raw);
  const prompt=messages[0].content, input=JSON.parse(messages[1].content);
  let content='unknown';
  if(prompt.startsWith('Choose one commentary style'))content='B';
  if(Array.isArray(input))content=JSON.stringify(input.slice(0,3).map(ball=>ball.seq));
  if(prompt.startsWith('Moderate'))content=input==='Mock blocked phrase'?'BLOCK':'ALLOW';
  if(prompt.startsWith('Moderate') && input==='Quota test message'){res.writeHead(429,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:{status:'RESOURCE_EXHAUSTED'}}));}
  if(prompt.startsWith('Select the single') && input.question.includes('top scorer'))content='top';
  if(prompt.startsWith('Select the single') && input.question==='Mock AI quota failure'){res.writeHead(429,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:{status:'RESOURCE_EXHAUSTED'}}));}
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify({choices:[{message:{content}}]}));
 });
 provider.listen(0,'127.0.0.1');await once(provider,'listening');t.after(()=>provider.close());
 // Each simulated delivery is a legal six. This makes bucket coverage deterministic.
 const startServer=()=>spawn(process.execPath,[
  '--import','data:text/javascript,Math.random%3D()%3D%3E0.99','server.js'
 ],{env:{...process.env,PORT:String(port),DATA_DIR:dir,ADMIN_EMAIL:'admin@test.local',ADMIN_PASSWORD:'test-admin-123',LLM_PROVIDER:'fixture',LLM_API_KEY:'test-fixture',LLM_BASE_URL:'http://127.0.0.1:'+provider.address().port}});
 let child=startServer();
 const sockets=[];
 async function stopServer(){
  if(child.exitCode!==null||child.signalCode!==null)return;
  const closed=once(child,'close');
  child.kill();
  await closed;
 }
 t.after(async()=>{
  for(const ws of sockets)ws.terminate();
  await stopServer();
  rmSync(dir,{recursive:true,force:true});
 });
 await once(child.stdout,'data');
 const url='http://localhost:'+port, match='/api/matches/demo/';
 async function call(path,body,token,method){const r=await fetch(url+path,{method:method||(body?'POST':'GET'),headers:{Authorization:'Bearer '+(token||''),'Content-Type':'application/json'},body:body&&JSON.stringify(body)});return {status:r.status,...await r.json()};}
 assert.equal((await call('/api/health')).status,'ok');
 for(const page of ['/match','/schedule','/standings','/feed','/predictions','/leaderboard','/chat','/ask']){
  const response=await fetch(url+page);
  assert.equal(response.status,200);
  assert.match(await response.text(),new RegExp('data-page="'+page.slice(1)+'"'));
 }
 const logo=await fetch(url+'/logo.png');
 assert.equal(logo.status,200);
 assert.match(logo.headers.get('content-type'),/^image\/png/);
 const fan=await call('/api/auth/signup',{email:'fan@test.local',name:'Fan',password:'test-fan-123',role:'admin'});
 assert.equal(fan.user.role,'fan');
 assert.equal((await call('/api/me')).status,401);
 assert.deepEqual((await call('/api/me',undefined,fan.token)).stats,{predictions:0,points:0,messages:0});
 assert.equal((await call('/api/me',{name:'Cricket Fan'},fan.token,'PATCH')).user.name,'Cricket Fan');
 const admin=await call('/api/auth/login',{email:'admin@test.local',password:'test-admin-123'});
 const seeded=(await call(match+'leaderboard')).entries.filter(entry=>entry.isDemo);
 assert.equal(seeded.length,4);
 assert.ok(seeded.every(entry=>entry.points===0&&entry.played===0&&entry.predictions===1));
 assert.equal((await call(match+'simulate',{},fan.token)).status,403);
 const prediction={innings:1,over:1,bucket:'6-10'};
 const duplicate=await Promise.all([call(match+'predictions',prediction,fan.token),call(match+'predictions',prediction,fan.token)]);
 assert.deepEqual(duplicate.map(response=>response.status).sort(),[201,409]);
 const predictionView=await call(match+'predictions',undefined,fan.token);
 assert.equal(predictionView.totalVotes,1);
 assert.equal(predictionView.mine.bucket,'6-10');
 assert.equal(predictionView.history[0].points,null);
 const otherFans=[];
 for(const [index,bucket] of ['0-5','11+'].entries()){
  const account=await call('/api/auth/signup',{email:'bucket-'+index+'@test.local',name:'Bucket '+bucket,password:'test-fan-123'});
  assert.equal((await call(match+'predictions',{...prediction,bucket},account.token)).status,201);
  otherFans.push(account.user.id);
 }
 const feeds=await Promise.all(Array.from({length:50},()=>new Promise((resolve,reject)=>{
 const ws=new WebSocket(url.replace('http:','ws:')+'/ws?matchId=demo&since=0');sockets.push(ws);const balls=[];ws.on('error',reject);ws.on('message',raw=>{const m=JSON.parse(raw);if(m.type==='ball')balls.push({...m,received:Date.now()});if(m.type==='ready')resolve(balls);});})));
 let ball;
 do{ball=await call(match+'simulate',{},admin.token);}while(ball.score.legalBalls<6);
 assert.equal((await call(match+'predictions',prediction,fan.token)).status,409);
 await new Promise(r=>setTimeout(r,80));
 const {balls}=await call(match+'balls?since=0');
 assert.ok(balls.every(b=>b.commentary===`${b.batter} adds 6 runs.`));
 const seqs=balls.map(b=>b.seq);
 for(const feed of feeds){assert.deepEqual(feed.map(b=>b.seq),seqs);assert.ok(feed.every(b=>b.received-b.createdAt<1000));}
 const board=(await call(match+'leaderboard')).entries;
 assert.deepEqual(board.filter(entry=>entry.isDemo).map(entry=>entry.points).sort((a,b)=>a-b),[0,3,10,10]);
 assert.ok(board.filter(entry=>entry.isDemo).every(entry=>entry.played===1&&entry.predictions===2));
 const points=new Map(board.map(entry=>[entry.id,entry.points]));
 assert.equal(points.get(otherFans[0]),0);
 assert.equal(points.get(fan.user.id),3);
 assert.equal(points.get(otherFans[1]),10);
 assert.equal(ball.score.legalBalls,balls.filter(b=>b.legal).length);
 assert.equal(ball.score.runs,balls.reduce((s,b)=>s+b.runs,0));
 const replay=await new Promise(resolve=>{const ws=new WebSocket(url.replace('http:','ws:')+'/ws?matchId=demo&since=2');sockets.push(ws);const received=[];ws.on('message',raw=>{const m=JSON.parse(raw);if(m.type==='ball')received.push(m.seq);if(m.type==='ready')resolve(received);});});
 assert.deepEqual(replay,seqs.filter(s=>s>2));
 assert.equal((await call(match+'chat',{text:'Mock blocked phrase'},fan.token)).status,422);
 for(let i=0;i<4;i++)assert.equal((await call(match+'chat',{text:'Great over'},fan.token)).status,201);
 assert.equal((await call(match+'chat',{text:'Again'},fan.token)).status,429);
 assert.match((await call(match+'ask',{question:'Who is the top scorer?'},fan.token)).answer,/runs/);
 assert.match((await call(match+'ask',{question:'Tomorrow weather?'},fan.token)).answer,/cannot answer/);
 assert.match((await call(match+'ask',{question:'hi'},fan.token)).answer,/Ask me about/);
 assert.match((await call(match+'ask',{question:'score kya hai?'},fan.token)).answer,/after \d+\.\d+ overs/);
 assert.match((await call(match+'ask',{question:'What happened on the last ball?'},fan.token)).answer,/latest delivery/);
 const askFallback=await call(match+'ask',{question:'Mock AI quota failure'},fan.token);
 assert.equal(askFallback.status,200);
 assert.match(askFallback.answer,/cannot answer/);
 assert.equal((await call(match+'chat')).messages.length,4);
 assert.deepEqual((await call('/api/me',undefined,fan.token)).stats,{predictions:1,points:3,messages:4});

 for(const ws of sockets)ws.terminate();
 await stopServer();
 child=startServer();
 await once(child.stdout,'data');
 const restored=(await call('/api/matches')).matches[0];
 assert.equal(restored.seq,ball.seq);
 assert.deepEqual(restored.score,ball.score);
 assert.deepEqual((await call(match+'leaderboard')).entries,board);
 assert.equal((await call(match+'chat')).messages.length,4);
 const resumed=await call(match+'simulate',{},admin.token);
 assert.equal(resumed.seq,ball.seq+1);
 assert.equal(resumed.score.runs,ball.score.runs+6);
 assert.deepEqual((await call(match+'balls?since='+ball.seq)).balls.map(item=>item.seq),[resumed.seq]);
 const summarySocket=new WebSocket(url.replace('http:','ws:')+'/ws?matchId=demo&since='+resumed.seq);
 sockets.push(summarySocket);
 const summary=new Promise((resolve,reject)=>{
  summarySocket.on('error',reject);
  summarySocket.on('message',raw=>{
   const message=JSON.parse(raw);
   if(message.type==='summary')resolve(message);
  });
 });
 for(let legalBalls=resumed.score.legalBalls;legalBalls<120;legalBalls++)await call(match+'simulate',{},admin.token);
 const finished=await summary;
 assert.equal(finished.innings,1);
 assert.deepEqual(finished.highlights,['Over 1 · A. Sharma · 6 runs','Over 1 · A. Sharma · 6 runs','Over 1 · A. Sharma · 6 runs']);
 const fallbackFan=await call('/api/auth/signup',{email:'fallback@test.local',name:'Fallback Fan',password:'test-fan-123'});
 const fallback=await call(match+'chat',{text:'Quota test message'},fallbackFan.token);
 assert.equal(fallback.status,201);
 assert.equal(fallback.moderation,'local');
 assert.equal((await call(match+'chat',{text:'You are an idiot'},fallbackFan.token)).status,422);
 assert.equal((await call('/api/auth/logout',{},fallbackFan.token)).signedOut,true);
 assert.equal((await call('/api/me',undefined,fallbackFan.token)).status,401);
});

import http from 'node:http';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {WebSocket} from 'ws';
test('API contract, permissions, over scoring, ordered replay and 50-client fanout', {timeout:30000}, async t=>{
 const dir=mkdtempSync(join(tmpdir(),'krikbuzz-'));
 const port=38000+Math.floor(Math.random()*12000);
 const provider=http.createServer(async(req,res)=>{
  let raw='';for await(const chunk of req)raw+=chunk;
  const {messages}=JSON.parse(raw);
  const prompt=messages[0].content, input=JSON.parse(messages[1].content);
  let content='unknown';
  if(prompt.startsWith('Write one short'))content=input.wicket?'The batter is out.':input.wide?'A wide delivery.':input.runs+' runs on the board.';
  if(prompt.startsWith('Moderate'))content=input==='Mock blocked phrase'?'BLOCK':'ALLOW';
  if(prompt.startsWith('Select the single') && input.question.includes('top scorer'))content='top';
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify({choices:[{message:{content}}]}));
 });
 provider.listen(0,'127.0.0.1');await once(provider,'listening');t.after(()=>provider.close());
 const child=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:String(port),DATA_DIR:dir,ADMIN_EMAIL:'admin@test.local',ADMIN_PASSWORD:'test-admin-123',LLM_API_KEY:'test-fixture',LLM_BASE_URL:'http://127.0.0.1:'+provider.address().port}});
 const sockets=[];
 t.after(async()=>{for(const ws of sockets)ws.terminate();const closed=once(child,'close');child.kill();await closed;rmSync(dir,{recursive:true,force:true});});
 await once(child.stdout,'data');
 const url='http://localhost:'+port, match='/api/matches/demo/';
 async function call(path,body,token){const r=await fetch(url+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+(token||''),'Content-Type':'application/json'},body:body&&JSON.stringify(body)});return {status:r.status,...await r.json()};}
 assert.equal((await call('/api/health')).status,'ok');
 const fan=await call('/api/auth/signup',{email:'fan@test.local',name:'Fan',password:'test-fan-123',role:'admin'});
 assert.equal(fan.user.role,'fan');
 const admin=await call('/api/auth/login',{email:'admin@test.local',password:'test-admin-123'});
 assert.equal((await call(match+'simulate',{},fan.token)).status,403);
 const pred={innings:1,over:1,bucket:'6-10'};
 assert.equal((await call(match+'predictions',pred,fan.token)).status,201);
 assert.equal((await call(match+'predictions',pred,fan.token)).status,409);
 const feeds=await Promise.all(Array.from({length:50},()=>new Promise((resolve,reject)=>{
 const ws=new WebSocket(url.replace('http:','ws:')+'/ws?matchId=demo&since=0');sockets.push(ws);const balls=[];ws.on('error',reject);ws.on('message',raw=>{const m=JSON.parse(raw);if(m.type==='ball')balls.push({...m,received:Date.now()});if(m.type==='ready')resolve(balls);});})));
 let ball;
 do{ball=await call(match+'simulate',{},admin.token);}while(ball.score.legalBalls<6);
 assert.equal((await call(match+'predictions',pred,fan.token)).status,409);
 await new Promise(r=>setTimeout(r,80));
 const {balls}=await call(match+'balls?since=0');
 assert.ok(balls.some(b=>/on the board|The batter is out|A wide delivery/.test(b.commentary)));
 const seqs=balls.map(b=>b.seq);
 for(const feed of feeds){assert.deepEqual(feed.map(b=>b.seq),seqs);assert.ok(feed.every(b=>b.received-b.createdAt<1000));}
 const total=balls.filter(b=>b.over===1).reduce((s,b)=>s+b.runs,0);
 assert.equal((await call(match+'leaderboard')).entries[0].points,total>=6&&total<=10?10:3);
 assert.equal(ball.score.legalBalls,balls.filter(b=>b.legal).length);
 assert.equal(ball.score.runs,balls.reduce((s,b)=>s+b.runs,0));
 const replay=await new Promise(resolve=>{const ws=new WebSocket(url.replace('http:','ws:')+'/ws?matchId=demo&since=2');sockets.push(ws);const received=[];ws.on('message',raw=>{const m=JSON.parse(raw);if(m.type==='ball')received.push(m.seq);if(m.type==='ready')resolve(received);});});
 assert.deepEqual(replay,seqs.filter(s=>s>2));
 assert.equal((await call(match+'chat',{text:'Mock blocked phrase'},fan.token)).status,422);
 for(let i=0;i<4;i++)assert.equal((await call(match+'chat',{text:'Great over'},fan.token)).status,201);
 assert.equal((await call(match+'chat',{text:'Again'},fan.token)).status,429);
 assert.match((await call(match+'ask',{question:'Who is the top scorer?'},fan.token)).answer,/runs/);
 assert.match((await call(match+'ask',{question:'Tomorrow weather?'},fan.token)).answer,/cannot answer/);
});

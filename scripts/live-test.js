import assert from 'node:assert/strict';
import {WebSocket} from 'ws';
const host=new URL(process.argv[2]||'http://localhost:3000');
const get=async path=>{const res=await fetch(new URL(path,host));assert.ok(res.ok);return res.json();};
const start=(await get('/api/matches')).matches.find(m=>m.id==='demo').seq;
const peers=[];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const limit=setTimeout(()=>{console.error('Timed out waiting for deliveries');process.exit(1);},75000);
function connect(since){
 const url=new URL('/ws',host);url.protocol=host.protocol==='https:'?'wss:':'ws:';url.search=new URLSearchParams({matchId:'demo',since});
 const ws=new WebSocket(url);const peer={ws,balls:[],live:[],ready:false};peers.push(peer);
 ws.on('message',raw=>{const m=JSON.parse(raw);if(m.type==='ready')peer.ready=true;if(m.type==='ball'){peer.balls.push(m.seq);if(peer.ready)peer.live.push(Date.now()-m.createdAt);}});
 return peer;
}
try{
 const clients=Array.from({length:50},()=>connect(start));
 while(clients.some(c=>c.live.length<3))await sleep(50);
 const cursor=clients[0].balls.at(-1);clients[0].ws.close();
 while(clients[1].balls.at(-1)<cursor+2)await sleep(50);
 const recovered=connect(cursor);
 while(!recovered.live.length)await sleep(50);
 const history=(await get('/api/matches/demo/balls?since='+start)).balls.map(b=>b.seq);
 for(const client of peers){const begin=client===recovered?cursor:start;assert.deepEqual(client.balls,history.filter(n=>n>begin&&n<=client.balls.at(-1)));assert.ok(client.live.every(ms=>ms>=0&&ms<1000));}
 assert.ok(recovered.balls.includes(cursor+1)&&recovered.balls.includes(cursor+2));
 console.log('PASS: 50 clients, ordered replay after disconnect, worst observed live latency',Math.max(...peers.flatMap(p=>p.live)),'ms (requires synchronized clocks).');
}finally{clearTimeout(limit);for(const p of peers)p.ws.terminate();}

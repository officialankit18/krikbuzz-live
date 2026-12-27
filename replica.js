import http from 'node:http';
import {WebSocket, WebSocketServer} from 'ws';
import {createClient} from 'redis';

// The primary owns storage and the clock. Replicas forward HTTP and serve socket fan-out.
const primary=new URL(process.env.PRIMARY_URL || 'http://127.0.0.1:3000');
const subscriber=createClient({url:process.env.REDIS_URL});
const fans=new Set();
function disconnect(){for(const fan of fans)fan.ws.close(1013,'Resuming from primary storage');}
subscriber.on('error',disconnect);
subscriber.on('reconnecting',disconnect);
await subscriber.connect();
function deliver(fan,event){
 if(event.type==='ball'){
  if(event.seq<=fan.seq)return;
  if(event.seq!==fan.seq+1){fan.ws.close(1013,'Replay required');return;}
  fan.seq=event.seq;
 }
 if(fan.ws.bufferedAmount>1048576){fan.ws.close(1013,'Replay required');return;}
 fan.ws.send(JSON.stringify(event));
}
await subscriber.subscribe('krikbuzz.demo',raw=>{
 const event=JSON.parse(raw);
 for(const fan of fans){
  if(fan.ws.readyState!==WebSocket.OPEN)continue;
  if(fan.buffer){if(fan.buffer.length<1024)fan.buffer.push(event);else fan.ws.close(1013);}
  else deliver(fan,event);
 }
});
const server=http.createServer((req,res)=>{
 const upstream=http.request({hostname:primary.hostname,port:primary.port,path:req.url,method:req.method,headers:req.headers},incoming=>{
  res.writeHead(incoming.statusCode,incoming.headers);incoming.pipe(res);
 });
 upstream.on('error',()=>{res.writeHead(503);res.end();});req.pipe(upstream);
});
const hub=new WebSocketServer({noServer:true,maxPayload:1024});
server.on('upgrade',(req,socket,head)=>{
 const url=new URL(req.url,'http://localhost'),seq=Number(url.searchParams.get('since')||0);
 if(!subscriber.isReady||url.pathname!=='/ws'||url.searchParams.get('matchId')!=='demo'||!Number.isSafeInteger(seq)||seq<0){socket.destroy();return;}
 hub.handleUpgrade(req,socket,head,ws=>{
  const fan={ws,seq,buffer:[]};fans.add(fan);
  const upstream=new WebSocket(new URL(req.url,primary.href.replace('http:','ws:')));
  ws.on('error',()=>{});ws.on('close',()=>{fans.delete(fan);upstream.terminate();});
  upstream.on('error',()=>ws.close(1013));
  upstream.on('close',()=>{if(fan.buffer)ws.close(1013);});
  upstream.on('message',raw=>{
   if(!fan.buffer||ws.readyState!==WebSocket.OPEN)return;
   const event=JSON.parse(raw);
   if(event.type==='ready'){
    for(const queued of fan.buffer)deliver(fan,queued);
    fan.buffer=null;ws.send(raw.toString());upstream.close();
   }else deliver(fan,event);
  });
 });
});
server.listen(Number(process.env.PORT||3001));

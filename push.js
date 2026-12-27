import * as webpush from 'web-push';
export function setupPush(db) {
 db.exec('CREATE TABLE IF NOT EXISTS push_keys(id INTEGER PRIMARY KEY, secret TEXT); CREATE TABLE IF NOT EXISTS subscriptions(endpoint TEXT PRIMARY KEY, userId INTEGER, subscription TEXT)');
 let record=db.prepare('SELECT secret FROM push_keys WHERE id=1').get();
 if(!record){const secret=JSON.stringify(webpush.generateVAPIDKeys());db.prepare('INSERT INTO push_keys VALUES(1,?)').run(secret);record={secret};}
 const keys=JSON.parse(record.secret);
 webpush.setVapidDetails(process.env.VAPID_SUBJECT||'mailto:admin@example.com',keys.publicKey,keys.privateKey);
 return {
  publicKey:keys.publicKey,
  subscribe(userId,sub){
   const url=new URL(sub.endpoint);
   const trusted=['fcm.googleapis.com','updates.push.services.mozilla.com','notify.windows.com','push.apple.com'];
   if(url.protocol!=='https:'||url.username||url.password||url.port||!trusted.some(host=>url.hostname===host||url.hostname.endsWith('.'+host)))throw Error('Invalid push endpoint');
   if(typeof sub.keys?.p256dh!=='string'||typeof sub.keys?.auth!=='string'||Buffer.from(sub.keys.p256dh,'base64url').length!==65||Buffer.from(sub.keys.auth,'base64url').length!==16)throw Error('Invalid push keys');
   db.prepare('INSERT OR REPLACE INTO subscriptions VALUES(?,?,?)').run(url.href,userId,JSON.stringify(sub));
  },
  async wicket(ball){
   const payload=JSON.stringify({title:'Wicket · Krikbuzz Live',body:ball.batter+' is out. Score '+ball.score.runs+'/'+ball.score.wickets+'.'});
   for(const row of db.prepare('SELECT * FROM subscriptions').all()){
    try{await webpush.sendNotification(JSON.parse(row.subscription),payload,{TTL:60,timeout:5000});}
    catch(e){if(e.statusCode===404||e.statusCode===410)db.prepare('DELETE FROM subscriptions WHERE endpoint=?').run(row.endpoint);}
   }
  }
 };
}

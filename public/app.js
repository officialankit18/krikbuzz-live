const $ = id => document.getElementById(id);
const base='/api/matches/demo/';
let token=sessionStorage.token||'', user=null, seq=0, state, next, signup=false, socket;
const rows=new Map();
async function api(url,data,method){
 const response=await fetch(url,{method:method||(data?'POST':'GET'),headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:data?JSON.stringify(data):undefined});
 const value=await response.json();
 if(!response.ok)throw Error(value.error||'Request failed');
 return value;
}
function paint(s){
 state=s;
 const scoreNode=$('score');
 if(scoreNode.textContent!==s.runs+' / '+s.wickets){scoreNode.textContent=s.runs+' / '+s.wickets;scoreNode.classList.remove('score-pop');void scoreNode.offsetWidth;scoreNode.classList.add('score-pop');}
 $('batting').replaceChildren(teamLabel(s.innings%2?'India':'Australia'),document.createTextNode(' batting · Innings '+(s.innings%2?1:2)));
 $('overs').textContent=Math.floor(s.legalBalls/6)+'.'+s.legalBalls%6;
 $('pitchOver').textContent='OVER '+$('overs').textContent;
 $('rate').textContent=(s.legalBalls?s.runs*6/s.legalBalls:0).toFixed(2);
 $('target').textContent=s.target||'—';
 $('mobileScore').textContent=(s.innings%2?'IND':'AUS')+' '+s.runs+'/'+s.wickets;
 $('mobileBattingFlag').src=s.innings%2?'/flags/in.svg':'/flags/au.svg';
 $('mobileBattingFlag').alt=(s.innings%2?'India':'Australia')+' batting';
 $('mobileOvers').textContent='('+Math.floor(s.legalBalls/6)+'.'+s.legalBalls%6+')';
 $('mobileRate').textContent=$('rate').textContent;
 $('mobileTarget').textContent=$('target').textContent;
 $('mobileWickets').textContent=s.wickets+'/10';
 $('mobileSituation').textContent=(s.innings%2?'India':'Australia')+' batting · Innings '+(s.innings%2?1:2)+(s.target?' · '+Math.max(0,s.target-s.runs)+' to win':'');
 const end=s.wickets>=10||s.legalBalls>=120||(s.target&&s.runs>=s.target);
 next={innings:s.innings+(end?1:0),over:end?1:Math.floor(s.legalBalls/6)+1+Number(Boolean(s.legalBalls%6||s.overRuns))};
 $('upcoming').textContent=next.over>20?'Prediction window opens at the innings break.':'How many runs in over '+next.over+'?';
 $('mobileUpcoming').textContent=next.over>20?'Prediction opens at innings break.':'Over '+next.over+' · Innings '+next.innings;
 for(const button of $('buckets').children)button.disabled=next.over>20;
 for(const button of $('mobileBuckets').children)button.disabled=next.over>20;
}
let replaying=true, replayScore;
function delivery(b){
 if(b.seq<=seq)return;
 seq=b.seq;
 if(replaying)replayScore=b.score;
 else {paint(b.score);window.animateDelivery(b);localStorage.score=JSON.stringify(b.score);}
 if(!rows.size)$('balls').replaceChildren();
 const item=document.createElement('li'), chip=document.createElement('span'), desc=document.createElement('div'), meta=document.createElement('small');
 item.className='delivery';chip.className='chip'+(b.wicket||b.runs>=4?' boundary':'');
 chip.textContent=b.wicket?'W':b.legal?b.runs:'Wd';
 desc.textContent=b.commentary||(b.wicket?'Wicket':!b.legal?'Wide ball':b.runs+' run'+(b.runs===1?'':'s'));
 meta.textContent='Over '+b.over+' · '+b.batter+' · #'+seq;
 desc.append(meta);item.append(chip,desc);if(!replaying)item.classList.add('ball-enter');$('balls').prepend(item);rows.set(seq,desc);
 if(!replaying){
  $('mobileBall').textContent='Over '+b.over+' · '+b.batter+' · '+(b.wicket?'Wicket':b.runs+' run'+(b.runs===1?'':'s'));
  $('mobileComment').textContent=b.commentary||'Commentary pending…';
  const recent=$('mobileRecent'), result=document.createElement('span');result.textContent=b.wicket?'W':b.legal?b.runs:'Wd';result.className=b.wicket?'wicket':b.runs>=4?'boundary':'';
  if(recent.firstElementChild?.textContent==='Waiting for the next ball')recent.replaceChildren();
  recent.append(result);while(recent.children.length>6)recent.firstElementChild.remove();
 }
 if(rows.size>40){rows.delete(rows.keys().next().value);$('balls').lastChild.remove();}
}
function list(id,items,format,empty){
 const nodes=(items.length?items.map(format):[empty]).map(text=>{const li=document.createElement('li');li.textContent=text;return li;});
 $(id).replaceChildren(...nodes);
}
let lastLeaders=[];
function leaders(items){
 lastLeaders=items;
 if(!items.length){list('leaders',[],x=>x,'No predictions yet.');$('mobileRank').textContent='See fan standings ↗';return;}
 $('leaders').replaceChildren(...items.map((entry,index)=>{
  const row=document.createElement('li');row.className='leader-row';
  if(user?.id===entry.id)row.classList.add('leader-you');
  const rank=document.createElement('span');rank.className='leader-rank';rank.textContent='#'+(index+1);
  const avatar=document.createElement('span');avatar.className='leader-avatar';avatar.setAttribute('aria-hidden','true');avatar.textContent=initials(entry.name);
  const identity=document.createElement('span');identity.className='leader-identity';
  const name=document.createElement('strong');name.textContent=entry.name;identity.append(name);
  if(entry.isDemo||user?.id===entry.id){const badge=document.createElement('span');badge.className='leader-badge';badge.textContent=entry.isDemo?'Simulated':'You';identity.append(badge);}
  const detail=document.createElement('small');detail.textContent=entry.played+' over'+(entry.played===1?'':'s')+' scored';identity.append(detail);
  const points=document.createElement('strong');points.className='leader-points';points.textContent=entry.points+' pts';
  row.append(rank,avatar,identity,points);
  return row;
 }));
 const own=items.findIndex(entry=>entry.id===user?.id);
 $('mobileRank').textContent=own<0?'See fan standings ↗':'Your rank #'+(own+1)+' · '+items[own].points+' points ↗';
 $('rankSummary').textContent=own<0?'Predict the next over to join the rankings.':'Your rank #'+(own+1)+' · '+items[own].points+' points · '+items[own].played+' overs scored';
}
let chats=[];
function showChats(){
 const nodes=chats.length?chats.map(message=>{const item=document.createElement('li');item.className='chat-message'+(message.userId===user?.id?' own':'');const name=document.createElement('strong');name.textContent=message.name;const body=document.createElement('span');body.textContent=message.text;const time=document.createElement('small');time.textContent=new Intl.DateTimeFormat('en-IN',{hour:'numeric',minute:'2-digit'}).format(message.createdAt);item.append(name,body,time);return item;}):[document.createElement('li')];
 if(!chats.length)nodes[0].textContent='Start the match conversation.';
 $('messages').replaceChildren(...nodes);$('messages').scrollTop=$('messages').scrollHeight;$('mobileChat').textContent=chats.length?chats.at(-1).name+': '+chats.at(-1).text:'Open match conversation ↗';
}
async function refreshPredictions(){
 try{const data=await api(base+'predictions');const counts=new Map(data.votes.map(row=>[row.bucket,row.count]));$('voteStatus').textContent=data.totalVotes+' real fan vote'+(data.totalVotes===1?'':'s')+' for the upcoming over';
 $('voteBars').replaceChildren(...['0-5','6-10','11+'].map(bucket=>{const row=document.createElement('div');const label=document.createElement('span');label.textContent=bucket+' runs';const count=document.createElement('strong');count.textContent=(counts.get(bucket)||0)+' votes';const track=document.createElement('div');track.className='vote-track';const fill=document.createElement('span');fill.style.width=(data.totalVotes?100*(counts.get(bucket)||0)/data.totalVotes:0)+'%';track.append(fill);row.append(label,count,track);return row;}));
 list('predictionHistory',data.history,row=>'Innings '+row.innings+' · Over '+row.over+' · '+row.bucket+' runs · '+(row.points==null?'Pending':row.points+' pts'),'Sign in to see your predictions.');
 for(const button of $('buckets').children)button.classList.toggle('selected',button.textContent===data.mine?.bucket);
 for(const button of $('mobileBuckets').children)button.classList.toggle('selected',button.dataset.bucket===data.mine?.bucket);
 }catch{$('voteStatus').textContent='Fan votes unavailable. Retry after reconnecting.';}
}
async function sync(){
 try{
 if(!seq){const data=await api('/api/matches');const m=data.matches[0];paint(m.score);seq=Math.max(0,m.seq-40);}
 replaying=true;replayScore=null;
 socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws?matchId=demo&since='+seq);
 socket.onmessage=async e=>{
 const m=JSON.parse(e.data);
 if(m.type==='ball'){delivery(m);if(!replaying){void refreshSeries();if(page==='predictions')void refreshPredictions();}}
 if(m.type==='ready'){
 replaying=false;if(replayScore){paint(replayScore);localStorage.score=JSON.stringify(replayScore);}
 $('connection').textContent='Live now';$('mobileConnection').textContent='WebSocket connected · Live';
 void refreshSeries();
 if(page==='predictions')void refreshPredictions();
 try{const [board,history]=await Promise.all([api(base+'leaderboard'),api(base+'chat')]);leaders(board.entries);chats=Array.from(new Map([...history.messages,...chats].map(x=>[x.id,x])).values()).sort((a,b)=>a.id-b.id).slice(-80);showChats();}catch{$('chatResult').textContent='Could not load fan zone.';}
 }
 if(m.type==='commentary'&&rows.has(m.seq)){rows.get(m.seq).firstChild.textContent=m.commentary;if(m.seq===seq)$('mobileComment').textContent=m.commentary;}
 if(m.type==='summary'){$('summary').hidden=false;list('highlights',m.highlights,x=>x,'');}
 if(m.type==='leaderboard')leaders(m.entries);
 if(m.type==='chat'){chats.push(m.message);chats=chats.slice(-80);showChats();}
 };
 socket.onclose=retry;
 }catch{retry();}
}
function retry(){$('connection').textContent='Reconnecting…';$('mobileConnection').textContent='Reconnecting to live match…';setTimeout(sync,1500);}
try{if(localStorage.score)paint(JSON.parse(localStorage.score));}catch{}
function initials(name){return name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase();}
function account(){
 const button=$('account');
 button.replaceChildren();
 if(!token){button.textContent='Sign in ↗';button.setAttribute('aria-label','Sign in');return;}
 const avatar=document.createElement('span');avatar.className='account-avatar';avatar.textContent=initials(user?.name||'Fan');
 const name=document.createElement('span');name.textContent=user?.name||'My profile';
 button.append(avatar,name);button.setAttribute('aria-label','Open profile for '+(user?.name||'your account'));
}
function showProfile(data){
 user=data.user;account();
 if(lastLeaders.length)leaders(lastLeaders);
 if(page==='predictions')void refreshPredictions();
 $('profileAvatar').textContent=initials(user.name);
 $('profileRole').textContent=user.role==='admin'?'Admin':'Fan';
 $('profileEmail').textContent=user.email;
 $('profileForm').elements.name.value=user.name;
 $('profilePoints').textContent=data.stats.points;
 $('profilePredictions').textContent=data.stats.predictions;
 $('profileMessages').textContent=data.stats.messages;
}
async function refreshProfile(){
 try{showProfile(await api('/api/me'));}
 catch(error){if(error.message==='Please sign in'){delete sessionStorage.token;token='';user=null;account();}else $('profileStatus').textContent='Could not load profile. Try again.';}
}
account();
if(token)void refreshProfile();
$('account').onclick=()=>{if(token){$('profileModal').showModal();void refreshProfile();}else $('modal').showModal();};
$('profileClose').onclick=()=>$('profileModal').close();
$('profileSignout').onclick=async()=>{
 try{await api('/api/auth/logout',{},'POST');}catch{}
 delete sessionStorage.token;token='';user=null;account();$('profileModal').close();
};
$('profileForm').onsubmit=async event=>{
 event.preventDefault();$('profileStatus').textContent='Saving…';
 try{
  showProfile(await api('/api/me',{name:event.target.elements.name.value},'PATCH'));
  for(const chat of chats)if(chat.userId===user.id)chat.name=user.name;
  showChats();
  void api(base+'leaderboard').then(board=>leaders(board.entries)).catch(()=>{});
  $('profileStatus').textContent='Name updated.';
 }
 catch(error){$('profileStatus').textContent=error.message;}
};
$('close').onclick=()=>$('modal').close();
$('switch').onclick=()=>{signup=!signup;$('nameLabel').hidden=!signup;$('auth').elements.name.required=signup;$('submitAuth').textContent=$('title').textContent=signup?'Create account':'Sign in';$('switch').textContent=signup?'Use existing account':'Create account';};
$('auth').onsubmit=async e=>{e.preventDefault();try{const r=await api('/api/auth/'+(signup?'signup':'login'),Object.fromEntries(new FormData(e.target)));token=sessionStorage.token=r.token;user=r.user;account();void refreshProfile();e.target.reset();$('authResult').textContent='';$('modal').close();}catch(err){$('authResult').textContent=err.message;}};
async function action(path,data,id,done){if(!token){$('modal').showModal();return;}$(id).textContent='Sending…';try{const r=await api(base+path,data);$(id).textContent=done(r);if(path==='predictions')void refreshPredictions();}catch(err){$(id).textContent=err.message;}}
$('buckets').onclick=e=>{if(e.target.tagName==='BUTTON'&&next){const bet={...next,bucket:e.target.textContent};action('predictions',bet,'prediction',()=> 'Saved '+bet.bucket+' for over '+bet.over+'.');}};
 $('mobileBuckets').onclick=e=>{const button=e.target.closest('[data-bucket]');if(!button||!next)return;const bet={...next,bucket:button.dataset.bucket};action('predictions',bet,'mobilePrediction',()=>{for(const option of $('mobileBuckets').children)option.classList.toggle('selected',option===button);return 'Saved '+bet.bucket+' for over '+bet.over+'.';});};
 $('mobileAskForm').onsubmit=e=>{e.preventDefault();action('ask',Object.fromEntries(new FormData(e.target)),'mobileAskResult',r=>r.answer);};
 for(const button of document.querySelectorAll('[data-mobile-question]'))button.onclick=()=>{$('mobileQuestion').value=button.dataset.mobileQuestion;$('mobileAskForm').requestSubmit();};
for(const key of ['ask','chat'])$(key==='ask'?'askForm':key).onsubmit=e=>{e.preventDefault();const payload=Object.fromEntries(new FormData(e.target));action(key,payload,key+'Result',r=>{if(key==='chat'){e.target.reset();return r.moderation==='local'?'Sent · local safety filter active; AI moderation unavailable.':'Sent';}const log=$('askConversation');log.querySelector('.ask-hint')?.remove();for(const [kind,content] of [['question',payload.question],['answer',r.answer]]){const bubble=document.createElement('p');bubble.className='ask-bubble '+kind;bubble.textContent=content;log.append(bubble);}log.scrollTop=log.scrollHeight;e.target.reset();return r.answer||'Sent';});};
document.querySelector('.ask-prompts').addEventListener('click',event=>{
 const button=event.target.closest('[data-question]');
 if(!button)return;
 $('askForm').elements.question.value=button.dataset.question;
 $('askForm').elements.question.focus();
});
const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
if(Speech){$('voice').hidden=false;$('mobileVoice').hidden=false;const listen=(input,result)=>{const rec=new Speech();rec.lang='en-IN';rec.onresult=e=>{input.value=e.results[0][0].transcript;input.focus();};rec.onerror=()=>result.textContent='Microphone unavailable. Type your question.';rec.start();};$('voice').onclick=()=>listen($('askForm').elements.question,$('askResult'));$('mobileVoice').onclick=()=>listen($('mobileQuestion'),$('mobileAskResult'));}
sync();
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
if('PushManager' in window && 'serviceWorker' in navigator){
 $('alerts').hidden=false;
 $('mobileAlerts').hidden=false;
 $('mobileAlerts').onclick=()=>$('alerts').click();
 $('alerts').onclick=async()=>{
  if(!token){$('modal').showModal();return;}
  try{
   if(await Notification.requestPermission()!=='granted')throw Error('Allow notifications in your browser to receive alerts.');
   const reg=await navigator.serviceWorker.ready;
   const {publicKey}=await api('/api/push');
   const key=Uint8Array.from(atob(publicKey.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
   const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
   await api('/api/push',sub.toJSON());$('alertStatus').textContent='Wicket alerts enabled.';
  }catch(e){$('alertStatus').textContent=e.message;}
 };
}

(async()=>{
 try{
  const {clientId}=await api('/api/auth/google/config');
  if(!clientId)return;
  const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;
  script.onload=()=>{google.accounts.id.initialize({client_id:clientId,callback:async response=>{
   try{const result=await api('/api/auth/google',{credential:response.credential});token=sessionStorage.token=result.token;user=result.user;account();void refreshProfile();$('modal').close();}
   catch(error){$('authResult').textContent=error.message;}
  }});google.accounts.id.renderButton($('googleButton'),{theme:'outline',size:'large',width:300});};
  document.head.append(script);
 }catch{}
})();
const page=location.pathname==='/'?'match':location.pathname.slice(1).replace(/\/$/,'');
document.body.dataset.page=page;
$('mobileDashboard').hidden=page!=='match';
for(const section of document.querySelectorAll('[data-page]'))section.hidden=section.dataset.page!==page;
for(const link of document.querySelectorAll('.bottom-nav a')){if(link.pathname==='/'+page){link.classList.add('active');link.setAttribute('aria-current','page');}}
for(const link of document.querySelectorAll('header nav a')){
 const active=link.pathname==='/'+page;
 link.classList.toggle('active',active);
 if(active)link.setAttribute('aria-current','page');
}
const currentTitle=document.querySelector('[data-page="'+page+'"] h1');
if(currentTitle)document.title=currentTitle.textContent.trim()+' · Krikbuzz Live';

let seriesData, realData, fixtureFilter='all', seriesRequest;
const fixtureDate=new Intl.DateTimeFormat('en-IN',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata',timeZoneName:'short'});
function fixtureText(tag,value,className) {
 const node=document.createElement(tag);
 node.textContent=value;
 if(className)node.className=className;
 return node;
}
function teamLabel(team){
 const label=document.createElement('span');
 label.className='team-label';
 const flags={India:'in',Australia:'au','New Zealand':'nz','South Africa':'za',England:'eng'};
 if(flags[team]){
  const flag=document.createElement('img');
  flag.className='country-flag';flag.src='/flags/'+flags[team]+'.svg';flag.alt='';flag.width=28;flag.height=28;
  label.append(flag);
 }else label.append(fixtureText('span',initials(team),'team-monogram'));
 label.append(document.createTextNode(team));
 return label;
}
function renderSeries(){
 $('standingsStatus').textContent='';
 $('seriesTable').replaceChildren(...seriesData.table.map(row=>{
  const tr=document.createElement('tr');
  const heading=document.createElement('th');heading.scope='row';heading.append(teamLabel(row.team));tr.append(heading);
  for(const value of [row.played,row.won,row.lost,row.tied,row.points])tr.append(fixtureText('td',value));
  return tr;
 }));
}
function renderReal(){
 const filtered=realData.matches.filter(match=>fixtureFilter==='all'||match.status===fixtureFilter);
 const refreshed=realData.matches.filter(match=>match.fetchedAt).map(match=>match.fetchedAt);
 const latest=refreshed.length?Math.max(...refreshed):null;
 const stale=realData.matches.some(match=>match.status==='stale');
 $('seriesStatus').textContent=(latest?'Scores checked '+fixtureDate.format(latest)+'. ':'')+(stale?'Some source scores are stale; open Cricbuzz for the latest. ':'')+(filtered.length?'':`No ${fixtureFilter==='completed'?'completed':fixtureFilter} matches available.`);
 $('fixtures').replaceChildren(...filtered.map(match=>{
  const card=document.createElement('li');
  const top=document.createElement('div');top.className='fixture-header';
  top.append(fixtureText('span',match.series),fixtureText('span',match.status,'fixture-badge '+match.status));
  card.append(top);
  card.append(fixtureText('h2',match.teams.join(' vs ')+' · '+match.fixture,'fixture-title'));
  const matchup=document.createElement('div');matchup.className='fixture-teams';
  for(const [index,team] of match.teams.entries()){
   const score=match.scores?.[index];
   const line=document.createElement('div');line.className='real-team';
   line.append(teamLabel(team),fixtureText('strong',score||'—'));
   matchup.append(line);
  }
  card.append(matchup);
  const start=match.startsAt?' · '+fixtureDate.format(Date.parse(match.startsAt)):'';
  card.append(fixtureText('small',match.venue+start));
  if(match.result)card.append(fixtureText('p',match.result,'fixture-result'));
  if(match.status==='unavailable'||match.status==='stale')card.append(fixtureText('p',match.status==='stale'?'Last available score; source update is delayed.':'Score temporarily unavailable. Open the source for the latest update.','fixture-result'));
  const watch=fixtureText('a','View on Cricbuzz ↗','fixture-link');watch.href=match.sourceUrl;watch.target='_blank';watch.rel='noopener noreferrer';card.append(watch);
  return card;
 }));
}
async function refreshReal(){
 try{realData=await api('/api/real-matches');renderReal();}
 catch{$('seriesStatus').textContent='Real match scores are unavailable. Open Cricbuzz for the latest results.';}
}
async function refreshSeries(){
 if(seriesRequest)return seriesRequest;
 seriesRequest=(async()=>{
  try{seriesData=await api('/api/series/demo');renderSeries();}
  catch{if(!seriesData)$('standingsStatus').textContent='Points table unavailable. Reconnect to try again.';}
  finally{seriesRequest=null;}
 })();
 return seriesRequest;
}
document.querySelector('.fixture-filters').addEventListener('click',event=>{
 const button=event.target.closest('[data-fixture]');
 if(!button)return;
 fixtureFilter=button.dataset.fixture;
 for(const option of button.parentElement.children)option.setAttribute('aria-pressed',String(option===button));
 if(realData)renderReal();
});
refreshSeries();
if(page==='schedule'){void refreshReal();setInterval(refreshReal,120000);}
if(page==='predictions')void refreshPredictions();

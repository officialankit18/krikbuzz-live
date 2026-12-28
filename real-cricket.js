// Only compact match facts are read. Commentary, images and player content stay on Cricbuzz.
export const realFixtureSources=[
 {id:'aus-nz-3',series:'New Zealand tour of Australia, 2026-27',fixture:'3rd Test',teams:['Australia','New Zealand'],codes:['AUS','NZ'],venue:'Melbourne Cricket Ground',startsAt:'2026-12-25T23:30:00Z',matchId:151239,sourceUrl:'https://www.cricbuzz.com/live-cricket-scores/151239/aus-vs-nz-3rd-test-new-zealand-tour-of-australia-2026-27'},
 {id:'sa-eng-2',series:'England tour of South Africa, 2026-27',fixture:'2nd Test',teams:['South Africa','England'],codes:['RSA','ENG'],venue:'SuperSport Park, Centurion',startsAt:'2026-12-26T08:00:00Z',matchId:148041,sourceUrl:'https://www.cricbuzz.com/live-cricket-scores/148041/rsa-vs-eng-2nd-test-day-2-england-tour-of-south-africa-2026-27'},
 {id:'brh-ads-15',series:'Big Bash League 2026-27',fixture:'15th Match',teams:['Brisbane Heat','Adelaide Strikers'],codes:['BRH','ADS'],venue:'The Gabba, Brisbane',startsAt:'2026-12-28T08:15:00Z',matchId:167537,sourceUrl:'https://www.cricbuzz.com/live-cricket-scores/167537/15th-match-big-bash-league-2026-27'},
 {id:'aus-nz-4',series:'New Zealand tour of Australia, 2026-27',fixture:'4th Test',teams:['Australia','New Zealand'],codes:['AUS','NZ'],venue:'Sydney Cricket Ground',startsAt:'2027-01-03T23:30:00Z',matchId:151250,sourceUrl:'https://www.cricbuzz.com/live-cricket-scores/151250/aus-vs-nz-4th-test-new-zealand-tour-of-australia-2026-27'},
 {id:'sa-eng-3',series:'England tour of South Africa, 2026-27',fixture:'3rd Test',teams:['South Africa','England'],codes:['RSA','ENG'],venue:'Newlands, Cape Town',startsAt:'2027-01-03T08:30:00Z',matchId:148050,sourceUrl:'https://www.cricbuzz.com/live-cricket-scores/148050/rsa-vs-eng-3rd-test-england-tour-of-south-africa-2026-27'}
];
export const realKnownFixtures=[
 {id:'aus-nz-1',series:'New Zealand tour of Australia, 2026-27',fixture:'1st Test',teams:['Australia','New Zealand'],venue:'Perth Stadium',status:'completed',scores:['379 & 307/6 dec','480'],result:'Match drawn',sourceUrl:'https://www.cricbuzz.com/cricket-series/11858/new-zealand-tour-of-australia-2026-27/matches'},
 {id:'aus-nz-2',series:'New Zealand tour of Australia, 2026-27',fixture:'2nd Test',teams:['Australia','New Zealand'],venue:'Adelaide Oval',status:'completed',scores:['363 & 273','384 & 329/8 dec'],result:'New Zealand won by 77 runs',sourceUrl:'https://www.cricbuzz.com/cricket-series/11858/new-zealand-tour-of-australia-2026-27/matches'},
 {id:'sa-eng-1',series:'England tour of South Africa, 2026-27',fixture:'1st Test',teams:['South Africa','England'],venue:'The Wanderers, Johannesburg',status:'completed',scores:['150 & 332','372 & 328/8 dec'],result:'England won by 218 runs',sourceUrl:'https://www.cricbuzz.com/cricket-series/11612/thu-17-dec-2026-mon-21-dec-2026/matches'}
];
function jsonObjectAfter(text,marker){
 const at=text.indexOf('"'+marker+'":');
 if(at<0)return null;
 const start=text.indexOf('{',at+marker.length+3);
 if(start<0)return null;
 let depth=0,quoted=false,escaped=false;
 for(let i=start;i<text.length;i++){
  const char=text[i];
  if(quoted){if(escaped)escaped=false;else if(char==='\\')escaped=true;else if(char==='"')quoted=false;continue;}
  if(char==='"'){quoted=true;continue;}
  if(char==='{')depth++;
  if(char==='}' && --depth===0){try{return JSON.parse(text.slice(start,i+1));}catch{return null;}}
 }
 return null;
}
export function parseCricbuzzScore(html,expectedId){
 if(typeof html!=='string'||html.length>2_000_000)return null;
 const unescaped=html.replace(/\\"/g,'"');
 const score=jsonObjectAfter(unescaped,'matchScoreDetails');
 if(!score||score.matchId!==expectedId||!Array.isArray(score.inningsScoreList))return null;
 return score;
}
const cached=new Map();
let lastAttempt=0,pending;
async function refresh(){
 lastAttempt=Date.now();
 await Promise.all(realFixtureSources.map(async fixture=>{
  if(Date.now()<Date.parse(fixture.startsAt)-3600000)return;
  try{
   const response=await fetch(fixture.sourceUrl,{signal:AbortSignal.timeout(10000),headers:{Accept:'text/html','User-Agent':'Mozilla/5.0 (compatible; KrikbuzzLive/1.0)'}});
   if(!response.ok)throw Error('Source returned '+response.status);
   const parsed=parseCricbuzzScore(await response.text(),fixture.matchId);
   if(!parsed)throw Error('Source format changed');
   cached.set(fixture.id,{score:parsed,fetchedAt:Date.now()});
  }catch(error){console.error('Cricbuzz score unavailable for '+fixture.id+': '+error.message);}
 }));
}
function asFixture(fixture){
 const entry=cached.get(fixture.id),score=entry?.score;
 const state=score?.state||'';
 const hasInnings=Boolean(score?.inningsScoreList.length);
 const stale=entry && Date.now()-entry.fetchedAt>300000;
 const status=/complete|result|finished/i.test(state)?'completed':stale?'stale':hasInnings?'live':Date.now()<Date.parse(fixture.startsAt)?'upcoming':'unavailable';
 const scores=fixture.codes.map(code=>score?.inningsScoreList.filter(row=>row.batTeamName===code).map(row=>`${row.score}${row.wickets!=null?'/'+row.wickets:''}${row.overs?' ('+row.overs+')':''}`).join(' & ')||'');
 return {id:fixture.id,series:fixture.series,fixture:fixture.fixture,teams:fixture.teams,venue:fixture.venue,startsAt:fixture.startsAt,status,scores,result:score?.customStatus||null,sourceUrl:fixture.sourceUrl,fetchedAt:entry?.fetchedAt||null};
}
export async function realMatchFeed(){
 if(Date.now()-lastAttempt>120000 && !pending){
  pending=refresh().finally(()=>{pending=null;});
 }
 if(!cached.size && pending)await pending;
 return {source:'Cricbuzz',matches:[...realFixtureSources.map(asFixture),...realKnownFixtures],checkedAt:Date.now()};
}

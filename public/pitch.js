const field = document.getElementById('pitch');
const pen = field.getContext('2d');
pen.scale(2, 2);
let frame;
function stroke(points, color, width) {
  pen.strokeStyle=color; pen.lineWidth=width; pen.lineCap='round'; pen.lineJoin='round';
  pen.beginPath();points.forEach(([x,y],i)=>i?pen.lineTo(x,y):pen.moveTo(x,y));pen.stroke();
}
function dot(x,y,r,color) {
  pen.fillStyle=color;pen.beginPath();pen.arc(x,y,r,0,Math.PI*2);pen.fill();
}
function person(x, color, arm, bat) {
  const hand=[x+Math.cos(arm)*23,113+Math.sin(arm)*23];
  stroke([[x,130],[x-8,146],[x-14,158]],'#283759',7);
  stroke([[x,130],[x+11,145],[x+15,157]],'#364369',7);
  stroke([[x,111],[x,131]],color,15);
  dot(x,97,8,'#95665b');stroke([[x-6,94],[x+7,94]],'#283759',5);
  stroke([[x,111],hand],color,6);
  if(bat)stroke([hand,[hand[0]+Math.cos(arm)*24,hand[1]+Math.sin(arm)*24]],'#d09a68',7);
}
function draw(t,ball) {
  pen.clearRect(0,0,430,200);
  const sky=pen.createLinearGradient(0,0,0,160);sky.addColorStop(0,'#d7efff');sky.addColorStop(1,'#f7fcff');
  pen.fillStyle=sky;pen.fillRect(0,0,430,200);dot(350,45,19,'#ffffff');
  for(let i=0;i<4;i++)stroke([[0,92+i*7],[85,101+i*6],[213,105+i*6],[345,99+i*6],[430,88+i*7]],i%2?'#b6daf2':'#cde6f6',6);
  pen.fillStyle='#a9d9ed';pen.fillRect(0,124,430,76);
  pen.fillStyle='#f4fbff';pen.beginPath();pen.moveTo(45,147);pen.lineTo(360,147);pen.lineTo(391,170);pen.lineTo(26,170);pen.fill();
  for(const x of [56,350])for(let i=0;i<3;i++)stroke([[x+i*3,158],[x+i*3,135]],'#846651',2);
  const swing=Math.min(1,Math.max(0,(t-.53)/.16));
  person(77,'#2679b5',-2.4+2.5*Math.min(1,t/.24),false);
  person(331,'#f5faff',-2.15-2.8*Math.sin(swing*Math.PI),true);
  if(!ball)return;
  let x,y;
  if(t<.23){x=77+23*Math.cos(-2.4+2.5*t/.24);y=113+23*Math.sin(-2.4+2.5*t/.24);}
  else if(t<.62){const u=(t-.23)/.39;x=100+205*u;y=u<.7?113+42*(u/.7)**2:155-32*(u-.7)/.3;}
  else {const u=(t-.62)/.38;const hit=ball.legal&&!ball.wicket&&ball.runs>0;x=305+(hit?-225:54)*u;y=123+(hit?-90*Math.sin(u*Math.PI):28*u);}
  dot(x,y,4.2,'#ad3e41');stroke([[x-1.7,y+1.7],[x+1.7,y-1.7]],'#ffdcc8',1);
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const pitchResult = document.getElementById('pitchResult');
const pitchProgress = document.getElementById('pitchProgress');
let lastBall = null;
let idleStart = performance.now();
function setResult(ball) {
  const label = ball.wicket ? 'W' : !ball.legal ? 'WD' : ball.runs === 0 ? '●' : '+' + ball.runs;
  pitchResult.textContent = label;
  pitchResult.className = ball.wicket ? 'wicket' : ball.runs >= 4 ? 'boundary' : '';
}
window.animateDelivery = ball => {
  lastBall = ball;
  cancelAnimationFrame(frame);
  document.getElementById('pitchCaption').textContent = ball.batter + ' · ' + (ball.wicket ? 'Wicket!' : !ball.legal ? 'Wide ball' : ball.runs === 0 ? 'Dot ball' : ball.runs + ' run' + (ball.runs === 1 ? '' : 's'));
  setResult(ball);
  pitchResult.classList.remove('result-pop');
  void pitchResult.offsetWidth;
  pitchResult.classList.add('result-pop');
  if (reducedMotion.matches) {
    draw(1, ball);
    pitchProgress.style.transform = 'scaleX(1)';
    return;
  }
  const start = performance.now();
  function step(now) {
    const t = Math.min(1, (now - start) / 2700);
    pitchProgress.style.transform = 'scaleX(' + t + ')';
    draw(t, ball);
    if (t < 1) frame = requestAnimationFrame(step);
    else idleStart = now;
  }
  frame = requestAnimationFrame(step);
};
function idle(now) {
  if (!lastBall && !reducedMotion.matches) {
    draw(0, null);
    const phase = (now - idleStart) / 1000;
    dot(180 + Math.sin(phase * 1.4) * 14, 143 + Math.sin(phase * 2.5) * 2, 4, '#ad3e41');
  }
  if (!lastBall) frame = requestAnimationFrame(idle);
}
frame = requestAnimationFrame(idle);

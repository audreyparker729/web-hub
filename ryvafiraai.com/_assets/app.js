'use strict';
const $ = s => document.querySelector(s);
const menu = $('#menu');
menu.onclick = () => menu.setAttribute('aria-expanded', $('nav').classList.toggle('open'));
$('#help').onclick = () => $('dialog').showModal();
$('#close').onclick = () => $('dialog').close();
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    $('nav').classList.remove('open');
    menu.setAttribute('aria-expanded', false);
  }
});
if ($('canvas')) pool();

function pool() {
  const canvas = $('canvas'), ctx = canvas.getContext('2d');
  const cloth = document.createElement('canvas'), g = cloth.getContext('2d');
  cloth.width = 2000;
  cloth.height = 1000;
  g.scale(2,2);
  const pi = Math.PI, tau = pi*2, R = 15, edge = 43;
  const portrait = matchMedia('(max-width: 600px) and (orientation: portrait)');
  const pockets = [[47,47],[500,40],[953,47],[47,453],[500,460],[953,453]];
  const palette = ['#fffefa','#ffbe00','#1961ff','#ff2920','#9139ef','#ff7409','#05b77e','#b52446','#242632','#ffd01b','#2260ef','#ff3028'];
  const levels = [
    [[291,310,0],[584,193,1],[748,326,3],[835,134,8],[412,119,2],[201,171,5],[512,369,6],[670,102,9],[868,371,4],[365,391,11]],
    [[287,342,0],[630,190,1]],
    [[242,267,0],[578,152,3],[745,342,9]],
    [[282,340,0],[575,202,8],[728,347,2],[371,111,4]]
  ];
  const cards = [...document.querySelectorAll('.card')];
  const requested = Number(new URLSearchParams(location.search).get('level'));
  let level = $('#level') ? ([1,2,3].includes(requested) ? requested : 1) : 0;
  const tabs = [...document.querySelectorAll('.tabs button')], label = $('.hint span');
  let difficulty = 0, balls, cue, angle, shots, sunk, radius, state, start, frame, last, audio, sound = false;
  if(level) cards.forEach((card,i)=>{
    card.onclick=e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      level=i+1;
      if(location.protocol!=='file:') history.replaceState(null,'',card.href);
      reset();
      if(!$('.full')) $('#studio').scrollIntoView();
      canvas.focus({preventScroll:true});
    };
  });
  const budget = () => [Infinity,3,5,7][level];
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  function circle(c,x,y,r,fill) {
    c.beginPath(); c.arc(x,y,r,0,tau);
    c.fillStyle=fill; c.fill();
  }
  function gradient(gr,...colors) {
    colors.forEach((v,i)=>gr.addColorStop(i/(colors.length-1),v));
    return gr;
  }
  function rect(x,y,w,h,r,fill) {
    g.beginPath(); g.roundRect(x,y,w,h,r); g.fillStyle=fill; g.fill();
  }
  function drawTable() {
    g.clearRect(0,0,1000,500);
    rect(0,0,1000,500,40,gradient(g.createLinearGradient(0,0,0,500),'#89909a','#242933','#11141a','#5f6570','#080a10'));
    rect(2,2,996,493,38,'#080b10');
    rect(4,4,992,488,36,gradient(g.createLinearGradient(0,0,0,492),'#464b55','#232631','#12151c','#2e333d','#161920'));
    rect(29,29,942,438,12,'#05131c');
    rect(31,31,938,434,10,gradient(g.createRadialGradient(500,222,10,500,235,520),'#119ac9','#0689bc','#006096'));
    // Fine cloth grain, cached along with the rails.
    const texture=g.getImageData(64,64,1872,864), data=texture.data;
    for(let i=0;i<data.length;i+=4) {
      const t=(Math.random()-.5)*21;
      data[i]+=t; data[i+1]+=t; data[i+2]+=t;
    }
    g.putImageData(texture,64,64);
    g.save();
    g.globalAlpha=.12;
    g.fillStyle='#002241';g.font='italic 900 39px Arial';g.textAlign='center';
    g.fillText('Ryvafira',500,263);
    g.restore();
    function rail(x,y,rot,len) {
      g.save();g.translate(x,y);g.rotate(rot);
      rect(0,5,len,23,3,gradient(g.createLinearGradient(0,5,0,28),'#565d68','#323743','#232733','#13161e'));
      rect(0,7,len,1,0,'#ffffff27');
      g.beginPath();g.moveTo(-2,30);g.lineTo(len+2,30);g.lineTo(len-10,43);g.lineTo(10,43);g.closePath();
      g.shadowColor='#001424aa';g.shadowBlur=14;g.shadowOffsetY=5;
      g.fillStyle=gradient(g.createLinearGradient(0,30,0,43),'#004571','#0b9ed1','#006da1','#004873');
      g.fill();g.shadowBlur=0;g.shadowOffsetY=0;
      for(const f of [.22,.5,.78]) {
        g.save();g.translate(len*f,16);g.rotate(pi/4);
        rect(-2,-2,4,4,.5,'#c7ccd5');g.restore();
      }
      g.restore();
    }
    for(const x of [69,526]) {rail(x,0,0,405);rail(1000-x,496,pi,405)}
    rail(1000,68,pi/2,364);rail(0,432,-pi/2,364);
    for(const [x,y] of pockets) {
      const r=radius+3;
      circle(g,x,y,r+3,gradient(g.createLinearGradient(x,y-r,x,y+r),'#0a111c','#454b57','#161c25','#647181'));
      circle(g,x,y,r,gradient(g.createRadialGradient(x,y+5,4,x,y,r),'#010205','#020409','#0c1018','#010103'));
    }
  }
  function ball(b) {
    const {x,y,n}=b;
    ctx.save();ctx.translate(x,y);
    ctx.shadowBlur=10;ctx.shadowOffsetY=8;ctx.shadowOffsetX=3;ctx.shadowColor='#00152fd9';
    circle(ctx,0,0,R,'#050813');ctx.shadowColor='transparent';
    ctx.beginPath();ctx.arc(0,0,R,0,tau);ctx.clip();
    circle(ctx,0,0,R,n>8?'#fff':palette[n]);
    if(n>8){
      ctx.rotate(n===9?.42:-.52);
      ctx.fillStyle=palette[n];ctx.fillRect(-16,-9,32,18);
    }
    if(n) {
      ctx.save();ctx.rotate((portrait.matches?-pi/2:0)+.16*Math.sin(n*3.8));
      circle(ctx,0,-.5,7,'#fffdf4');
      ctx.fillStyle='#10121b';ctx.font='900 10px Arial';ctx.textAlign='center';
      ctx.fillText(n,0,3);ctx.restore();
    }
    circle(ctx,0,0,R,gradient(ctx.createRadialGradient(-4,-6,1,-2,-3,18),'#ffffff39','#ffffff00','#00000805','#00031960','#020414c9'));
    ctx.rotate(-.43);ctx.beginPath();ctx.ellipse(-2,-10,5.6,2.1,0,0,tau);
    ctx.fillStyle='#ffffffaa';ctx.fill();ctx.restore();
  }
  function aim() {
    const dx=Math.cos(angle),dy=Math.sin(angle);
    let len=Math.min([570,220,95][difficulty],((dx>0?942:58)-cue.x)/dx || Infinity,((dy>0?442:58)-cue.y)/dy || Infinity);
    if(Math.abs(dy)<1e-8) len=Math.min([570,220,95][difficulty],((dx>0?942:58)-cue.x)/dx);
    for(const b of balls.slice(1)) {
      const x=b.x-cue.x,y=b.y-cue.y,along=x*dx+y*dy,cross=x*dy-y*dx;
      if(along>0 && Math.abs(cross)<2*R) len=Math.min(len,along-Math.sqrt(4*R*R-cross*cross));
    }
    ctx.save();ctx.translate(cue.x,cue.y);ctx.rotate(angle);
    ctx.strokeStyle='#ffffffe6';ctx.lineWidth=1.8;
    ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(20,0);ctx.lineTo(Math.max(20,len-R),0);ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.arc(len,0,R,0,tau);ctx.stroke();
    ctx.translate(-24-(state==='charge'?power()*42:0),0);
    ctx.shadowColor='#001522ba';ctx.shadowBlur=8;ctx.shadowOffsetY=6;
    ctx.beginPath();ctx.moveTo(0,-3.6);ctx.lineTo(-510,-9);ctx.lineTo(-510,9);ctx.lineTo(0,3.6);ctx.closePath();
    ctx.fillStyle=gradient(ctx.createLinearGradient(0,-6,0,6),'#824627','#ffdd98','#ffeab5','#c18246','#6e361b');ctx.fill();
    ctx.clip();ctx.shadowColor='transparent';
    for(const [x,w,c] of [[-510,315,'#191622'],[-204,6,'#efca72'],[-194,3,'#211d26'],[-186,3,'#4b3023'],[-16,12,'#fff5d9'],[-4,4,'#22576a']]){
      ctx.fillStyle=c;ctx.fillRect(x,-10,w,20);
    }
    ctx.fillStyle='#ffffff44';ctx.fillRect(-510,-3,504,1.3);ctx.restore();
  }
  function draw() {
    ctx.setTransform(2,0,0,2,0,0);
    if(portrait.matches){ctx.translate(500,0);ctx.rotate(pi/2)}
    ctx.clearRect(0,0,1000,500);ctx.drawImage(cloth,0,0,1000,500);
    if(state==='ready'||state==='charge') aim();
    balls.forEach(ball);
    if(state==='charge'){
      ctx.fillStyle='#050910';ctx.fillRect(400,474,200,9);
      ctx.fillStyle='#42ddff';ctx.fillRect(401,475,power()*198,7);
    }
  }
  function counters() {
    $('#shots').textContent=shots+(level?' / '+budget():'');
    $('#pots').textContent=sunk+' / '+(levels[level].length-1);
  }
  function hint() {
    label.textContent=matchMedia('(pointer: coarse)').matches?'Touch to aim · Hold and release to shoot':'Move to aim · Hold and release to shoot';
  }
  function reset() {
    cancelAnimationFrame(frame);
    $('#result').hidden=true;
    state='ready';shots=sunk=0;radius=[26,23,20][difficulty];
    balls=levels[level].map(([x,y,n])=>({x,y,n,vx:0,vy:0}));
    cue=balls[0];angle=Math.atan2(balls[1].y-cue.y,balls[1].x-cue.x);
    tabs.forEach((t,i)=>t.setAttribute('aria-pressed',i===difficulty));
    if(level){
      $('#level').textContent=level;
      $('h1').textContent=cards[level-1].querySelector('strong').textContent;
      cards.forEach((a,i)=>a.setAttribute('aria-current',i===level-1?'true':'false'));
    }
    canvas.width=portrait.matches?1000:2000;canvas.height=portrait.matches?2000:1000;
    counters();hint();drawTable();draw();
  }
  $('#audio').onclick=()=>{
    if(!audio) audio=new AudioContext();
    audio.resume();sound=!sound;$('#audio').setAttribute('aria-pressed',sound);click(670);
  };
  function click(hz) {
    if(!sound)return;
    const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
    o.frequency.value=hz;v.gain.value=.12;v.gain.exponentialRampToValueAtTime(.0001,t+.08);
    o.connect(v).connect(audio.destination);o.start();o.stop(t+.09);
  }
  // Two short steps per 60 Hz frame keep fast shots inside collision range.
  function step() {
    for(const b of balls) {
      b.x+=b.vx;b.y+=b.vy;
      if(pockets.some(([x,y])=>Math.hypot(b.x-x,b.y-y)<radius)){
        balls=balls.filter(a=>a!==b);
        if(b.n)sunk++;else shots++;
        click(145);counters();continue;
      }
      for(const [k,v,max] of [['x','vx',942],['y','vy',442]]) {
        if(b[k]<58 || b[k]>max) {
          b[k]=Math.max(58,Math.min(max,b[k]));
          b[v]*=-.83;
        }
      }
      b.vx*=.991;b.vy*=.991;
      if(Math.hypot(b.vx,b.vy)<.055)b.vx=b.vy=0;
    }
    balls.forEach((a,i)=>{
      for(const b of balls.slice(i+1)){
        const d=distance(a,b);
        if(d>=2*R||!d)continue;
        const x=(b.x-a.x)/d,y=(b.y-a.y)/d,shift=(2*R-d)/2;
        a.x-=x*shift;a.y-=y*shift;b.x+=x*shift;b.y+=y*shift;
        const impulse=((a.vx-b.vx)*x+(a.vy-b.vy)*y)*.98;
        if(impulse<=0)continue;
        if(impulse>.5)click(920);
        a.vx-=impulse*x;a.vy-=impulse*y;b.vx+=impulse*x;b.vy+=impulse*y;
      }
    });
  }
  function settle() {
    const scratch=!balls.includes(cue);
    if(scratch){
      cue.vx=cue.vy=0;cue.y=250;cue.x=260;
      while(balls.some(b=>distance(cue,b)<32))cue.x+=34;
      balls.unshift(cue);
    }
    const win=balls.length===1 && shots<=budget();
    if(win||shots>=budget()){
      state='end';$('#result').hidden=false;
      $('#result h2').textContent=win?'Table cleared!':'Out of shots';
      $('#result p').textContent=shots+' shots · '+sunk+' potted';
      const next=win && level>0 && level<3;
      $('#result button').textContent=next?'Next level':'Play again';
      $('#result button').onclick=()=>next?cards[level].click():reset();
      label.textContent=win?'Table cleared':'Try a different angle';
    } else {
      state='ready';hint();
      if(scratch)label.textContent='Scratch · One extra shot counted';
      angle=Math.atan2(balls[1].y-cue.y,balls[1].x-cue.x);
    }
  }
  function tick(t) {
    if(state==='rolling'){
      last=Math.max(last,t-60);
      while(last<t){step();last+=1000/120}
      if(!balls.some(b=>b.vx||b.vy))settle();
    }
    draw();
    if(state==='charge'||state==='rolling')frame=requestAnimationFrame(tick);
  }
  const power=()=>1-Math.abs(1-((performance.now()-start)/1100)%2);
  function charge(){
    if(state!=='ready')return;
    state='charge';start=performance.now();label.textContent='Release to shoot';
    frame=requestAnimationFrame(tick);
  }
  function shoot(){
    if(state!=='charge')return;
    const speed=1.8+power()*10;
    cue.vx=Math.cos(angle)*speed;cue.vy=Math.sin(angle)*speed;
    shots++;counters();click(430);state='rolling';last=performance.now();
    label.textContent='Balls in motion';
  }
  function cancel(){
    if(state==='charge'){state='ready';cancelAnimationFrame(frame);hint();draw()}
  }
  function point(e){
    if(state!=='ready'&&state!=='charge')return;
    const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
    const dx=(portrait.matches?y:x)*1000-cue.x,dy=(portrait.matches?1-x:y)*500-cue.y;
    if(Math.hypot(dx,dy)>R)angle=Math.atan2(dy,dx);
    draw();
  }
  canvas.onpointermove=point;
  canvas.onpointerdown=e=>{
    if(e.button||!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);point(e);charge();
  };
  canvas.onpointerup=e=>{if(e.isPrimary)shoot()};
  canvas.onpointercancel=cancel;window.addEventListener('blur',cancel);
  canvas.onkeydown=e=>{
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)charge()}
    if(e.key.startsWith('Arrow')){
      e.preventDefault();angle+=(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)*.012;draw();
    }
  };
  canvas.onkeyup=e=>{if(e.code==='Space')shoot()};
  canvas.onblur=cancel;
  tabs.forEach((t,i)=>t.onclick=()=>{difficulty=i;reset()});
  $('#reset').onclick=reset;
  $('#expand').onclick=()=>{
    const full=$('#studio').classList.toggle('full');
    $('#expand').setAttribute('aria-pressed',full);
    $('header').inert=$('.levels').inert=$('footer').inert=full;
    document.querySelectorAll('.guide,.notes').forEach(el=>el.inert=full);
  };
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(state==='charge')cancel();
      else if($('.full'))$('#expand').click();
    }
  });
  portrait.addEventListener('change',()=>{
    canvas.width=portrait.matches?1000:2000;canvas.height=portrait.matches?2000:1000;draw();
  });
  reset();
}

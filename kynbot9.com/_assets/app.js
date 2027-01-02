const $ = id => document.getElementById(id);
function menu(open) {
  $('nav').classList.toggle('open', open);
  $('menu').setAttribute('aria-expanded', open);
}
menu(false);
$('menu').onclick = () => menu(!$('nav').classList.contains('open'));
document.addEventListener('click', e => { if (!e.target.closest('#menu')) menu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

// Cell numbers use column * 10 + row. Ordered waypoints describe a valid route.
const levels = [
  ['First Light',[3,33,31,71,73,103],[2],[11,53,90],[]],
  ['High Pass',[1,21,24,64,61,101],[0,2],[13,41,83,70],[80]],
  ['Low Tide',[4,44,40,80,83,103],[1,2],[21,62,94,12],[23]],
  ['Switchback',[2,62,60,90,94,34,33,3],[0,2,4],[11,43,71,83],[20,73]],
  ['Twin Spires',[0,30,34,74,71,91,93,103],[1,2,5],[12,51,82,63],[22,50,42]],
  ['Afterglow',[4,24,21,81,84,64,62,102],[0,3,4],[40,13,54,93],[30,73,43]],
  ['Crossfire',[1,81,84,34,30,60,63,103],[0,2,3,5],[22,42,90,14],[12,70,53,92]],
  ['Labyrinth',[3,93,90,40,42,72,74,14,11,101],[1,3,5,7],[20,82,32,10],[30,22,84]],
  ['Eclipse',[2,82,80,20,24,64,61,91,94,104],[0,1,3,4,6,7],[10,33,53,74],[41,13,14,83]]
];
const col = p => Math.floor(p/10), row = p => p%10;
function setup(i) {
  const [name,path,flips,stones,extras] = levels[i];
  const mirrors = new Map();
  path.slice(1,-1).forEach((p,j) => {
    const slope = Math.sign((p-path[j])*(path[j+2]-p));
    mirrors.set(p,flips.includes(j) ? -slope : slope);
  });
  extras.forEach((p,j) => mirrors.set(p,j%2 ? 1 : -1));
  return {name,source:path[0],goal:path[path.length-1],stones,mirrors};
}
function trace(game) {
  let x=0, y=row(game.source), dx=1, dy=0;
  const points=[[x,y]], visited=new Set();
  while(true) {
    x+=dx; y+=dy;
    const p=x*10+y;
    if(x<0 || x>10 || y<0 || y>4 || game.stones.includes(p)) {
      points.push([x-dx*.56,y-dy*.56]);
      return {points,won:false};
    }
    points.push([x,y]);
    const key=[p,dx,dy].join(',');
    if(p===game.goal || visited.has(key) || p===game.source) return {points,won:p===game.goal};
    visited.add(key);
    if(game.mirrors.has(p)){
      const slope=game.mirrors.get(p);
      [dx,dy]=[dy*slope,dx*slope];
    }
  }
}

function paint(canvas,g,portrait=false) {
  const c=canvas.getContext('2d'), scale=Math.min(3,window.devicePixelRatio || 1);
  canvas.width=Math.round(canvas.clientWidth*scale);
  canvas.height=Math.round(canvas.clientHeight*scale);
  c.scale(canvas.width/(portrait?500:1100),canvas.height/(portrait?1100:500));
  if(portrait)c.transform(0,1,1,0,0,0);
  const gold='#ffb136',ice='#75e6ff';
  function line(points,color,width,glow=0) {
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.strokeStyle=color;c.lineWidth=width;c.shadowColor=color;c.shadowBlur=glow*canvas.width/(portrait?500:1100);c.stroke();c.shadowBlur=0;
  }
  function disk(r,fill,edge,w=1){
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
    if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke();}
  }
  function halo(size,color){
    const glow=c.createRadialGradient(0,0,0,0,0,size);
    glow.addColorStop(0,color);glow.addColorStop(1,color.slice(0,7)+'00');disk(size,glow);
  }
  function polygon(points,color) {
    c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fillStyle=color;c.fill();
  }
  function metal(colors) {
    const grad=c.createLinearGradient(-22,-29,18,30);
    colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));return grad;
  }
  function at(p,draw) {
    c.save();c.translate(col(p)*100+50,row(p)*100+50);draw();c.restore();
  }
  const path=trace(g), beam=path.points.map(([x,y])=>[x*100+50,y*100+50]);
  c.fillStyle='#111216';c.fillRect(0,0,1100,500);
  for(let x=0;x<11;x++)for(let y=0;y<5;y++){
    at(x*10+y,()=>{
      c.fillStyle=['#202126','#1e2025','#202227','#1d1f24'][(x*x+y*7+x*y)%4];
      c.fillRect(-49,-49,98,98);
      c.strokeStyle='#ffffff0a';c.strokeRect(-48.5,-48.5,97,97);
      for(let j=0;j<20;j++){
        c.fillStyle=j%3?'#dfceac19':'#05050440';
        c.fillRect((j*37+x*17)%94-47,(j*j*19+y*13)%94-47,1.3,1.3);
      }
      if(x&&y){c.translate(-50,-50);c.rotate(Math.PI/4);c.fillStyle='#837765';c.fillRect(-2,-2,4,4);}
    });
  }
  for(const p of g.stones)at(p,()=>{
    const shape=[[-33,-43],[33,-43],[43,-33],[43,33],[33,43],[-33,43],[-43,33],[-43,-33]];
    c.shadowColor='#000';c.shadowBlur=8;polygon(shape,metal(['#77716b','#484746','#242326','#101115']));c.shadowBlur=0;
    c.scale(.91,.91);polygon(shape,metal(['#39393b','#2d2c30']));
    line([[-30,-33],[30,-33],[33,-30],[33,30],[30,33],[-30,33],[-33,30],[-33,-30],[-30,-33]],'#514e4c',1);
    line([[0,-22],[17,0],[0,22],[-17,0],[0,-22],[0,22]],'#1b1b20',4);
    line([[0,-21],[16,0],[0,21],[-16,0],[0,-21]],'#605951',1);
  });
  const brass=()=>metal(['#fff1ba','#a57139','#50351f','#e9ba76','#64411f']);
  for(const p of g.mirrors.keys())at(p,()=>{
    disk(39,'#101116','#070809',2);disk(36,'#222327',brass(),3);disk(29,'#15171a','#524738');
    for(let i=0;i<16;i++){c.rotate(Math.PI/8);line([[0,29],[0,i%4?31:34]],'#d2a463',1.5);}
  });
  c.lineJoin='round';
  line(beam,'#ff76002a',30,35);line(beam,'#ff8b1655',14,22);line(beam,gold,6,12);line(beam,'#fff8cb',2.6);
  for(const [p,slope] of g.mirrors)at(p,()=>{
    const lit=path.points.some(([x,y])=>x===col(p)&&y===row(p));
    if(lit)halo(56,'#ffa02e66');
    c.rotate(slope*Math.PI/4);
    c.fillStyle='#08090b';c.fillRect(-45,-8,90,18);
    c.fillStyle=metal(['#aacde2','#f8ffff','#789ab6','#f7ffff','#8ba5b6']);c.fillRect(-42,-6,84,12);
    line([[-40,-5],[40,-5]],'#f6ffff',2.5,6);
    for(const x of [-45,38]){c.fillStyle=brass();c.fillRect(x,-10,7,20);}
    if(lit){halo(25,'#fff5bccc');disk(4,'#fffbe6');}
  });
  at(g.source,()=>{
    halo(99,'#ff840096');disk(34,'#382318',brass(),4);disk(26,'#512800',gold,2);
    for(let i=0;i<16;i++){c.rotate(Math.PI/8);polygon([[-3,14],[0,i%2?25:32],[3,14]],'#ffca55');}
    halo(36,'#ffb900ff');disk(14,'#fff9cd',gold,3);
  });
  at(g.goal,()=>{
    halo(88,'#00afff80');disk(37,'#10273b','#48829c',2);disk(32,'#112739',ice);
    halo(52,'#1dbdffb0');
    const top=[0,-37],bottom=[0,37],left=[-25,0],right=[25,0],a=[-10,0],b=[10,0];
    [[top,left,a,'#9afaff'],[top,a,b,'#efffff'],[top,b,right,'#46bcff'],[bottom,left,a,'#248be9'],[bottom,a,b,'#62eaff'],[bottom,b,right,'#125fc6']].forEach(([x,y,z,color])=>polygon([x,y,z],color));
    line([top,right,bottom,left,top],ice,2,10);
  });
  return path.won;
}

function studio() {
  const canvas=document.querySelector('.board canvas'), modes=[...document.querySelectorAll('.modes button')];
  const narrow=matchMedia('(max-width:620px) and (orientation:portrait)');
  let index,game,history,won,best={};
  try { best=JSON.parse(localStorage.getItem('kynbot-scores')) || {}; } catch {}
  function draw(){
    paint(canvas,game,narrow.matches);
    document.querySelectorAll('#cards canvas').forEach(el=>paint(el,setup(Number(el.dataset.index))));
  }
  function gallery(){
    const group=Math.floor(index/3);
    modes.forEach((button,j)=>button.setAttribute('aria-pressed',j===group));
    $('cards').replaceChildren();
    for(let i=group*3;i<group*3+3;i++){
      const link=document.createElement('a');
      link.href='play.html?level='+(i+1)+'#studio';
      if(i===index)link.className='active';
      link.innerHTML='<canvas aria-hidden="true" data-index="'+i+'"></canvas><span>'+modes[group].textContent+' · Level 0'+(i+1)+'</span><h3>'+levels[i][0]+'</h3><span>'+(best[i]===undefined?'Play level →':'Best score · '+best[i]+' / 100')+'</span>';
      $('cards').append(link);
    }
    draw();
  }
  function update(){
    won=paint(canvas,game,narrow.matches);
    const points=Math.max(0,100-5*history.length);
    $('moves').textContent=history.length;
    $('score').textContent=won?points:0;
    $('undo').disabled=!history.length;
    $('win').hidden=!won;
    $('mirrors').hidden=won;
    $('hint').textContent=won?'Crystal lit!':history.length?'Rotate a mirror · '+points+' points possible':'Tap a mirror to rotate it 90°';
    if(won){
      best[index]=Math.max(best[index]||0,points);
      try { localStorage.setItem('kynbot-scores',JSON.stringify(best)); } catch {}
      $('result').textContent=history.length+(history.length===1?' move':' moves')+' · '+points+' points';
      $('next').textContent=index===8?'Back to level 1':'Next level';
      gallery();
      $('next').focus({preventScroll:true});
    }
  }
  function controls(){
    $('mirrors').replaceChildren();
    game.mirrors.forEach((angle,p)=>{
      const button=document.createElement('button');
      const [x,y,w,h]=narrow.matches?[row(p),col(p),5,11]:[col(p),row(p),11,5];
      button.style.cssText='left:'+x*100/w+'%;top:'+y*100/h+'%;width:'+100/w+'%;height:'+100/h+'%';
      const label=()=>button.setAttribute('aria-label','Rotate mirror in row '+(y+1)+', column '+(x+1)+(game.mirrors.get(p)>0?', descending':', ascending'));
      button.onclick=()=>{
        history.push(p);
        game.mirrors.set(p,-game.mirrors.get(p));
        label();update();
      };
      label();$('mirrors').append(button);
    });
  }
  function load(i){
    index=i;game=setup(i);history=[];
    $('name').textContent=game.name;
    $('number').textContent='Level 0'+(index+1);
    controls();gallery();update();
    if(document.body.classList.contains('play') && location.search!=='?level='+(index+1)){
      window.history.replaceState(null,'','?level='+(index+1)+location.hash);
    }
  }
  modes.forEach((b,j)=>b.onclick=()=>load(j*3));
  $('reset').onclick=()=>load(index);
  $('undo').onclick=()=>{
    if(!history.length)return;
    const p=history.pop();
    game.mirrors.set(p,-game.mirrors.get(p));
    controls();update();
  };
  $('next').onclick=()=>{load((index+1)%levels.length);$('mirrors').firstChild.focus({preventScroll:true});};
  $('left').onclick=()=>load((Math.floor(index/3)*3+6)%9);
  $('right').onclick=()=>load((Math.floor(index/3)*3+3)%9);
  function expand(on){
    $('studio').classList.toggle('full',on);
    $('expand').setAttribute('aria-pressed',on);
    document.querySelectorAll('header,footer,main > :not(#studio),.skip').forEach(el=>el.inert=on);
    draw();
  }
  $('expand').onclick=()=>expand(!$('studio').classList.contains('full'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')expand(false);});
  window.addEventListener('resize',draw);
  narrow.addEventListener('change',()=>{controls();draw();});
  const level=Number(new URLSearchParams(location.search).get('level'));
  load(Number.isInteger(level)&&level>=1&&level<=9?level-1:0);
}
if($('studio'))studio();

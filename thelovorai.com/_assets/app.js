const $ = s => document.querySelector(s);
const puzzles = [
  // Name, source, ordered turns, target, flipped turns, blocks, spare mirrors
  ['First Light',40,[42,12,16,36],38,[2,3],[4,20,24,28,33,47,55],[51,18]],
  ['Blue Canyon',30,[33,13,17,47],49,[1,3],[2,11,26,35,39,44,52],[21,56]],
  ['Solar Rise',50,[54,24,21,11,18],48,[0,2,4],[3,26,32,35,46,57],[37]],
  ['Violet Ridge',20,[22,42,45,15,18],38,[1,2,3],[4,13,24,27,36,49,53],[31,57]],
  ['Ember Falls',40,[43,13,17,37,35,55],59,[0,2,3,5],[2,11,25,29,32,46,48],[21,8]],
  ['Midnight Peak',50,[52,12,16,36,34,44,48,18],19,[1,2,4,5,7],[4,21,23,27,39,41,55],[31,9]]
];
const difficulty = i => ['Easy','Medium','Hard'][Math.floor(i/2)];
const number = i => String(i+1).padStart(2,'0');
const solved = new Set();
try {
  for (const id of JSON.parse(localStorage.getItem('lovor-solved') || '[]'))
    if (Number.isInteger(id) && puzzles[id]) solved.add(id);
} catch {}
function score(){
  $('#score').textContent = solved.size+' / 6';
  document.querySelectorAll('[data-level]').forEach((el,i)=>{
    if(solved.has(i)) el.querySelector('i').textContent='✓';
  });
}
score();
$('#menu').onclick = e => e.currentTarget.setAttribute('aria-expanded',$('#links').classList.toggle('open'));
$('#links').onclick = () => {
  $('#links').classList.remove('open');
  $('#menu').setAttribute('aria-expanded','false');
};
function search(){
  const results=$('#results');
  results.replaceChildren();
  puzzles.forEach(([name],i)=>{
    const label=number(i)+' · '+name+' — '+difficulty(i);
    if(!label.toLowerCase().includes($('#query').value.trim().toLowerCase())) return;
    const link=document.createElement('a');
    link.href='play.html?level='+(i+1);
    link.textContent=label;
    results.append(link);
  });
  if(!results.childElementCount) results.textContent='No levels found. Try Easy or Hard.';
}
$('#search').onclick=()=>{search();$('dialog').showModal()};
$('#query').oninput=search;

// A square is encoded as row * 10 + column. Each diagonal swaps the axes.
function setup([name,start,turns,end,flips,blocks,extras]){
  const route=[start,...turns,end];
  const solution=turns.map((pos,i) => Math.sign((pos-route[i])*(route[i+2]-pos)));
  return {name,start,end,blocks,solution,mirrors:[...turns,...extras],
    angles:[...solution.map((v,i)=>flips.includes(i)?-v:v),...extras.map(()=>-1)]};
}
function trace({start,end,mirrors,angles,blocks}){
  let p=start,d=1;
  const path=[p],seen=new Set();
  while(!seen.has(p+':'+d)){
    seen.add(p+':'+d);
    if((d===1 && p%10===9)||(d===-1 && p%10===0)||p+d<0||p+d>=60)break;
    p+=d;
    path.push(p);
    if(p===end||blocks.includes(p)) break;
    const m=mirrors.indexOf(p);
    if(m>=0)d=angles[m]*10/d;
  }
  return path;
}
if($('canvas')) studio();
function studio(){
  const canvas=$('canvas'),c=canvas.getContext('2d'),rows=[...document.querySelectorAll('[data-level]')];
  let index,board,moves,selected,won,filter='All';
  const center=p=>[p%10*100+50,Math.floor(p/10)*100+50];
  const tip='Click a mirror to rotate it and guide the beam to the target.';
  function load(i){
    index=i;
    board=setup(puzzles[i]);
    moves=0;selected=-1;
    $('#name').textContent=board.name;
    $('#level').textContent='Level '+number(i);
    $('#tip').textContent=tip;
    rows.forEach((el,k)=>el.setAttribute('aria-pressed',k===i));
    render();
  }
  function preset(value,i){
    filter=value;
    document.querySelectorAll('.filters button').forEach(b=>b.setAttribute('aria-pressed',value===b.textContent));
    rows.forEach((el,k)=>el.hidden=value!=='All'&&difficulty(k)!==value);
    load(i??rows.findIndex(el=>!el.hidden));
  }
  rows.forEach((el,i)=>el.onclick=()=>{
    load(i);
    if(innerWidth<900) $('#game').scrollIntoView();
  });
  document.querySelectorAll('.filters button').forEach(b=>b.onclick=()=>preset(b.textContent));
  $('#reset').onclick=()=>load(index);
  $('#hint').onclick=()=>{
    if(won)return;
    selected=board.solution.findIndex((v,i)=>board.angles[i]!==v);
    $('#tip').textContent='Turn the highlighted mirror at row '+(Math.floor(board.mirrors[selected]/10)+1)+', column '+(board.mirrors[selected]%10+1)+'.';
    render();
  };
  $('#next').onclick=()=>{
    const i=(index+1)%puzzles.length;
    preset(filter===difficulty(i)?filter:'All',i);
    canvas.focus();
  };
  $('#expand').onclick=()=>{
    const game=$('#game');
    const active=game.classList.toggle('wide');
    document.body.classList.toggle('locked',active);
    $('#expand').setAttribute('aria-pressed',active);
  };
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&$('#game').classList.contains('wide'))$('#expand').click();
  });
  function turn(i){
    if(won||i<0)return;
    board.angles[i]*=-1;
    moves++;selected=-1;
    $('#tip').textContent=tip;
    render();
  }
  canvas.onclick=e=>{
    const r=canvas.getBoundingClientRect();
    const p=Math.floor((e.clientX-r.left)*10/r.width)+10*Math.floor((e.clientY-r.top)*6/r.height);
    turn(board.mirrors.indexOf(p));
  };
  canvas.onkeydown=e=>{
    if(won)return;
    const n=board.mirrors.length;
    if(['Enter',' '].includes(e.key)){
      const i=Math.max(0,selected);
      turn(i);selected=i;
    }else if(e.key.startsWith('Arrow')){
      selected=selected<0?0:(selected+n+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1))%n;
    }else return;
    e.preventDefault();render();
  };
  function render(){
    const path=trace(board);
    won=path.at(-1)===board.end;
    $('#moves').textContent=moves;
    $('#win').hidden=!won;
    $('#next').textContent=index===5?'Back to first level':'Next level';
    if(won){
      solved.add(index);score();
      try{localStorage.setItem('lovor-solved',JSON.stringify([...solved]))}catch{}
      $('#tip').textContent='Level complete in '+moves+(moves===1?' move!':' moves!');
    }
    const pos=p=>'row '+(Math.floor(p/10)+1)+', column '+(p%10+1);
    $('#state').textContent='Source '+pos(board.start)+'. Target '+pos(board.end)+'. '+(selected<0?'': 'Mirror '+pos(board.mirrors[selected])+(board.angles[selected]>0?' descending':' ascending'));
    draw(c,board,path,selected,won,center);
  }
  const id=Number(new URLSearchParams(location.search).get('level'))-1;
  preset('All',puzzles[id]?id:0);
}
function draw(c,b,path,selected,won,center){
  c.setTransform(1.8,0,0,1.8,0,0);
  c.lineCap='round';c.lineJoin='round';
  function line(points,color,width,glow=0){
    c.beginPath();points.forEach(([x,y])=>c.lineTo(x,y));
    c.strokeStyle=c.shadowColor=color;c.lineWidth=width;c.shadowBlur=glow;c.stroke();c.shadowBlur=0;
  }
  function disk(r,color,x=0,y=0){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function box(x,y,w,h,r,color){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
  }
  function light(color,r){
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');disk(r,g);
  }
  function at(p,fn){c.save();c.translate(...center(p));fn();c.restore()}
  const bg=c.createLinearGradient(0,0,1000,600);
  bg.addColorStop(0,'#101c30');bg.addColorStop(.52,'#172a43');bg.addColorStop(1,'#0c182b');
  c.fillStyle=bg;c.fillRect(0,0,1000,600);
  for(let p=0;p<60;p++)at(p,()=>{
    box(-49,-49,98,98,5,'#08122255');
    disk(2,'#53627a',-50,-50);
    if(b.blocks.includes(p)){
      box(-36,-33,72,74,10,'#060e1d');
      box(-36,-36,72,70,9,'#51647c');
      box(-35,-33,70,67,8,'#2c3d56');
      box(-28,-26,56,52,5,'#23344b');
      for(let j=-1;j<2;j++)line([[-13+j*10,10],[3+j*10,-10]],'#344761',4);
      for(const x of [-29,29])for(const y of [-27,27])disk(2,'#132136',x,y);
    }
  });
  const points=path.map(center);
  for(const [w,color,blur] of [[22,'#95ff282a',55],[10,'#91ff00',30],[5,'#caff49',10],[2.5,'#ffffff',0]])line(points,color,w,blur);
  for(let k=1;k<path.length;k++)at(path[k],()=>{
    const [x,y]=points[k-1], [a,d]=points[k];
    c.rotate(Math.atan2(d-y,a-x));
    line([[-56,-7],[-48,0],[-56,7]],'#edffac',3);
  });
  at(b.start,()=>{
    light('#9cff0088',86);
    box(-29,-28,48,59,9,'#080f1c');
    box(-29,-30,48,57,9,'#9bfa27');
    box(-24,-25,38,47,5,'#243c30');
    box(15,-14,12,28,3,'#cdff6a');
    line([[-12,-11],[1,0],[-12,11]],'#beff47',6);
    disk(6,'white',27,0);
  });
  b.mirrors.forEach((p,i)=>at(p,()=>{
    const active=path.includes(p);
    light(active?'#72ff5555':'#19caff38',68);
    if(i===selected){disk(46,'#ffec77');disk(42,'#172739')}
    disk(35,'#081020');disk(33,'#365775');disk(31,'#13263c');
    for(let j=0;j<8;j++){c.rotate(Math.PI/4);disk(1.6,'#719dbb',0,27)}
    c.rotate(b.angles[i]*Math.PI/4);
    box(-42,-7,84,18,5,'#060f22');
    box(-41,-9,82,17,4,'#1579bc');
    line([[-35,0],[35,0]],'#25dfff',10,20);
    line([[-34,-3],[34,-3]],'#ebffff',4);
    for(const x of [-41,32])box(x,-10,9,20,3,'#93b7d5');
    if(active){light('#eaff89dd',23);disk(5,'white')}
  }));
  at(b.end,()=>{
    const color=won?'#b4ff31':'#ffb526';
    light(color+'77',76);
    disk(35,color);disk(32,'#332b24');disk(25,color);disk(19,'#412910');
    light(color+'ee',24);disk(10,'#fffcad');
    for(let i=0;i<4;i++){c.rotate(Math.PI/2);line([[0,29],[0,41]],color,4)}
  });
}

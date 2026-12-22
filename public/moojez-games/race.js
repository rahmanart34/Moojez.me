// Moojez race v2: run, dodge, then steer through the gate with the right answer.
// One canvas, no answer cards, no modal between questions.
(function(){
'use strict';
const INK='#171a3a',GC=['#ffd23f','#5cc8ff','#ff7ab3'],KEYS=['أ','ب','ج'];
const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const r=Math.floor(Math.random()*(i+1));[a[i],a[r]]=[a[r],a[i]]}return a};
const esc=t=>String(t??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

function race(host,opts){
 const G=window.MoojezGames;
 const {questions,format=esc,onScore=()=>{},onEnd=()=>{},onQuit=()=>{},onSound=()=>{}}=opts;
 const plain=opts.plain||(t=>String(t??'').replace(/<[^>]*>/g,'').replace(/[⟪⟫]/g,'').replace(/\s+/g,' ').trim());
 const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let audio=opts.sound!==false;
 const sound=n=>{if(audio)G.synth(n)};

 const root=document.createElement('div');root.className='mzr';root.dir='rtl';root.lang='ar';
 root.innerHTML=`<div class="mzr-bar">
  <button class="mzr-ic" data-k="exit" aria-label="إيقاف مؤقت"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg></button>
  <span class="mzr-prog" data-k="prog"></span>
  <span class="mzr-gems"><img alt="" src="${G.paths('gem')}"><b data-k="gems">0</b></span>
 </div>
 <div class="mzr-stage" data-k="stage">
  <canvas data-k="cv" aria-hidden="true"></canvas>
  <div class="mzr-q" data-k="q" role="status" aria-live="polite"></div>
  <div class="mzr-toast" data-k="toast" aria-live="assertive"></div>
  <div class="mzr-help" data-k="help" aria-hidden="true"><i>⟵</i><i>⟶</i></div>
  <div class="mzr-pause" data-k="pause" hidden><div><h2>وقفة</h2>
   <button class="mzr-btn pri" data-k="resume">كمّل</button>
   <button class="mzr-btn" data-k="snd"></button>
   <button class="mzr-btn" data-k="quit">اطلع من المرحلة</button></div></div>
 </div>`;
 host.replaceChildren(root);
 const $=k=>root.querySelector(`[data-k="${k}"]`);
 const cv=$('cv'),c=cv.getContext('2d'),stage=$('stage');

 // art
 const art={};const need=['palm','gem','crate','wall','rail','happy',...Array.from({length:16},(_,j)=>'run'+j),...Array.from({length:5},(_,j)=>'jump'+j),...Array.from({length:4},(_,j)=>'slide'+j),...Array.from({length:3},(_,j)=>'hit'+j)];
 need.forEach(n=>{const im=new Image();im.decoding='async';im.src=G.paths(n);art[n]=im});
 const ok=n=>art[n]&&art[n].complete&&art[n].naturalWidth;
 function sprite(n,x,y,w,rot=0,alpha=1){if(!ok(n))return;c.save();c.globalAlpha=alpha;c.translate(x,y);if(rot)c.rotate(rot);c.drawImage(art[n],-w/2,-.932*w,w,w);c.restore()}

 // size + cached background
 let W=360,H=560,dpr=1,bg=null;
 function size(){const r=stage.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);W=Math.max(1,r.width);H=Math.max(1,r.height);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);c.setTransform(dpr,0,0,dpr,0,0);bg=paintBg()}
 const HZ=()=>H*.34;
 function paintBg(){
  const o=document.createElement('canvas');o.width=cv.width;o.height=Math.ceil(HZ()*dpr)+4;const b=o.getContext('2d');b.setTransform(dpr,0,0,dpr,0,0);
  const g=b.createLinearGradient(0,0,0,HZ());g.addColorStop(0,'#5cc8ff');g.addColorStop(1,'#fff1c2');b.fillStyle=g;b.fillRect(0,0,W,HZ()+2);
  const u=Math.min(W,H);b.fillStyle='#fff7bb';b.beginPath();b.arc(W*.78,HZ()*.36,u*.07,0,7);b.fill();b.fillStyle='#fff7bb55';b.beginPath();b.arc(W*.78,HZ()*.36,u*.105,0,7);b.fill();
  b.fillStyle='#fffdf6';for(const [x,y,s] of [[.18,.25,1],[.55,.14,.7]]){const X=W*x,Y=HZ()*y,S=u*.05*s;b.beginPath();b.ellipse(X,Y,S*2.2,S*.55,0,0,7);b.ellipse(X-S*.6,Y-S*.4,S*.8,S*.65,0,0,7);b.ellipse(X+S*.5,Y-S*.55,S,S*.8,0,0,7);b.fill()}
  const dune=(col,pts)=>{b.fillStyle=col;b.beginPath();b.moveTo(0,HZ()+2);pts.forEach(([x,y])=>b.lineTo(W*x,HZ()*y));b.lineTo(W,HZ()+2);b.fill()};
  dune('#f2b77c',[[0,.8],[.15,.66],[.32,.78],[.5,.62],[.7,.76],[.86,.64],[1,.74]]);
  // two najdi towers far away
  for(const [x,s] of [[.13,1],[.86,.8]]){const tw=u*.05*s,th=u*.075*s,X=W*x,Y=HZ()*.86;b.fillStyle='#e59a62';b.fillRect(X-tw/2,Y-th,tw,th);b.fillStyle='#c7774a';b.fillRect(X+tw*.22,Y-th,tw*.28,th);for(let j=0;j<3;j++){b.fillStyle='#e59a62';b.fillRect(X-tw/2+j*tw*.38,Y-th-tw*.16,tw*.22,tw*.16)}b.fillStyle='#7a3e4f';b.fillRect(X-tw*.12,Y-th*.55,tw*.2,th*.18)}
  dune('#ffd690',[[0,.9],[.22,.82],[.45,.92],[.66,.84],[.88,.93],[1,.88]]);
  return o
 }
 const ro=new ResizeObserver(size);ro.observe(stage);size();

 // world
 const ZM=58,D=10;
 const proj=(lane,z)=>{const k=D/(D+Math.max(-D*.6,z)),y=HZ()+(H*.985-HZ())*k,half=W*(.56*k+.035*(1-k));return{x:W/2+lane*half*.6,y,k,half}};
 let anim=0,t=0,dist=0,spd=0,target=22,phase='intro',phaseT=0,qi=0,objs=[],parts=[],floats=[];
 let lane=0,x=0,jump=0,slide=0,hit=0,inv=0,lean=0,shake=0,flash=0,flashCol='';
 let hearts=3,correct=0,answered=0,gems=0,coins=0,cur=null,dead=false,paused=false,raf=0,prev=0,ended=false,nextSpawn=0,lastLane=0,spawned=0;
 const runLen=i=>i===0?8:11;

 function hud(){
  $('prog').textContent=`${Math.min(qi+1,questions.length)} / ${questions.length}`;
  $('gems').textContent=gems;
 }
 function toast(html,kind,ms){const el=$('toast');el.innerHTML=html;el.className='mzr-toast on '+kind;clearTimeout(toast.t);toast.t=setTimeout(()=>el.className='mzr-toast',ms)}
 function setQ(on){const el=$('q');if(on){el.innerHTML=`<small>سؤال ${qi+1} من ${questions.length}</small><div>${format(cur.q.q)}</div>`;el.classList.add('on')}else el.classList.remove('on')}

 function spawnRun(){
  // obstacle in a random lane, gems in another
  const types=spawned<2?['crate','rail']:['crate','rail','wall'];
  const ty=types[Math.floor(Math.random()*types.length)];
  let l=Math.floor(Math.random()*3)-1;if(l===lastLane&&Math.random()<.5)l=((l+2)%3)-1;lastLane=l;
  objs.push({t:ty,lane:l,z:ZM,len:ty==='wall'?1.2:0});
  if(spawned>=3&&Math.random()<.35){const l2=[-1,0,1].filter(v=>v!==l)[Math.floor(Math.random()*2)],t2=['crate','rail'][Math.floor(Math.random()*2)];objs.push({t:t2,lane:l2,z:ZM+.4,len:0})}
  if(Math.random()<.75){let g=((l+1+1+Math.floor(Math.random()*2))%3)-1;for(let j=0;j<4;j++)objs.push({t:'gem',lane:g,z:ZM+1.8+j*2.2})}
  spawned++
 }
 function startQuestion(){
  const q=questions[qi];const others=mix(q.o.map((_,k)=>k).filter(k=>k!==q.a)).slice(0,2);
  const ids=mix([q.a,...others]);
  cur={q,ids,txt:ids.map(k=>plain(q.o[k])),ans:ids.indexOf(q.a)};
  objs.push({t:'gate',z:ZM*.55,born:t,lanes:[-1,0,1]});
  setQ(true);sound('start');phase='gate';phaseT=0
 }
 function resolveGate(){
  const l=Math.round(x);const j=1-l;const good=j===cur.ans;answered++;
  const P=proj(l,0);
  if(good){correct++;coins+=10;sound('ok');burst(P.x,P.y-H*.25,GC[j],26);floats.push({x:P.x,y:P.y-H*.3,txt:'+10',a:1});flash=.35;flashCol='#3be8b066';}
  else{sound('bad');hit=.6;inv=1.4;shake=rm?0:.35;flash=.45;flashCol='#ff5c7a55';toast(`<b>${format(cur.q.o[cur.q.a])}</b>`,'bad',2600)}
  onScore({index:qi,ok:good,choice:cur.ids[j],score:good?10:0,hearts,hp:0,coins});
  setQ(false);qi++;hud();
  if(qi>=questions.length){phase='done';phaseT=0}else{phase='run';phaseT=0;spawned=0;nextSpawn=.6}
 }
 function burst(px,py,col,n){if(rm)return;for(let i=0;i<n;i++){const a=Math.random()*6.28,s=60+Math.random()*220;parts.push({x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s-120,l:.8,c:i%3?col:'#fff6bc',r:2+Math.random()*4})}}
 function crash(){if(inv>0||window.__raceGod)return;const lost=Math.min(3,gems);gems-=lost;hit=.6;inv=1.6;shake=rm?0:.3;flash=.35;flashCol='#ff5c7a44';sound('hit');if(lost){const P=proj(x,0);floats.push({x:P.x,y:P.y-H*.3,txt:'-'+lost,a:1,bad:1})}hud()}

 function update(dt){
  t+=dt;phaseT+=dt;
  if(phase==='intro'&&phaseT>2.2){$('help').classList.add('off');phase='run';phaseT=0;nextSpawn=.4}
  const gt0=phase==='gate'&&objs.find(o=>o.t==='gate');if(gt0&&!gt0.go&&gt0.z<19&&!gt0.slow){gt0.slow=true;$('q').classList.add('slow');objs=objs.filter(o=>o.t==='gate')}
  target=phase==='gate'?(gt0&&gt0.go?26:gt0&&gt0.slow?.7:6.5):phase==='done'?0:phase==='intro'?14:22+qi*.8;
  spd+=(target-spd)*(1-Math.exp(-(phase==='gate'?3:1.6)*dt));
  const dz=spd*dt;dist+=dz;
  if(phase==='run'){nextSpawn-=dt;if(phaseT<runLen(qi)-1.4&&nextSpawn<=0){spawnRun();nextSpawn=Math.max(.6,.95-qi*.04)+Math.random()*.3}
   if(phaseT>=runLen(qi)&&!objs.some(o=>o.t!=='gem'&&o.z>-1))startQuestion()}
  if(phase==='done'&&phaseT>1.4&&!ended){ended=true;finish()}
  // move objects + collisions
  const L=Math.round(x),airborne=jump>.12,low=slide>0;
  for(const o of objs){const before=o.z;o.z-=dz;
   if(before>0&&o.z<=0){
    if(o.t==='gate'){$('q').classList.remove('slow');resolveGate();o.passed=true}
    else if(o.t==='gem'){if(o.lane===L&&!o.got){o.got=true;gems++;sound('gem');hud();burst(proj(o.lane,0).x,proj(o.lane,0).y-H*.12,'#68dcfc',8)}}
    else if(o.lane===L&&!(o.t==='crate'&&airborne)&&!(o.t==='rail'&&low)&&o.t!=='wall')crash()}
   if(o.t==='wall'&&o.lane===L&&o.z<=0&&o.z+o.len>0)crash()}
  objs=objs.filter(o=>o.z+(o.len||0)>-4&&!o.got);
  // runner
  anim+=dt*(5+spd*.55);x+=(lane-x)*(1-Math.exp(-14*dt));lean+=((lane-x)*.5-lean)*(1-Math.exp(-10*dt));
  jump=Math.max(0,jump-dt);slide=Math.max(0,slide-dt);hit=Math.max(0,hit-dt);inv=Math.max(0,inv-dt);shake=Math.max(0,shake-dt);flash=Math.max(0,flash-dt);
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=520*dt;p.l-=dt}parts=parts.filter(p=>p.l>0);
  for(const f of floats){f.y-=60*dt;f.a-=dt*1.1}floats=floats.filter(f=>f.a>0)
 }

 function roadPoly(z0,z1,l0,l1,col){const a=proj(l0,z0),b=proj(l1,z0),d=proj(l0,z1),e=proj(l1,z1);c.fillStyle=col;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(e.x,e.y);c.lineTo(d.x,d.y);c.fill()}
 function draw(){
  c.save();
  if(shake>0){c.translate((Math.random()-.5)*10*shake,(Math.random()-.5)*8*shake)}
  c.drawImage(bg,0,0,bg.width/dpr,bg.height/dpr);
  // sand + road
  const g=c.createLinearGradient(0,HZ(),0,H);g.addColorStop(0,'#ffd690');g.addColorStop(1,'#f0af6c');c.fillStyle=g;c.fillRect(0,HZ(),W,H-HZ());
  roadPoly(-D*.55,ZM+40,-1.75,1.75,'#e8a463');
  const seg=4,off=dist%(seg*2);
  for(let z=-off-seg*2;z<ZM+40;z+=seg*2){roadPoly(z,z+seg,-1.75,-1.62,'#ff7466');roadPoly(z,z+seg,1.62,1.75,'#ff7466');roadPoly(z+seg,z+seg*2,-1.75,-1.62,'#fff1c4');roadPoly(z+seg,z+seg*2,1.62,1.75,'#fff1c4')}
  for(let z=-off;z<ZM+40;z+=seg*2){roadPoly(z,z+seg*.9,-.52,-.48,'#fff0bd99');roadPoly(z,z+seg*.9,.48,.52,'#fff0bd99')}
  // world objects far → near (palms are sparse: one each side every 20 units)
  const list=objs.slice();
  const pd=34,po=dist%pd;for(let z=pd-po-pd;z<ZM+10;z+=pd){list.push({t:'palm',lane:-2.35,z},{t:'palm',lane:2.35,z:z+pd/2})}
  list.sort((a,b)=>b.z-a.z);
  for(const o of list){if(o.z<-D*.5||o.z>ZM+12)continue;const p=proj(o.lane??0,o.z);const fade=Math.min(1,(ZM+12-o.z)/10);
   if(o.t==='palm')sprite('palm',p.x,p.y,p.half*.95,o.lane<0?.06:-.06,fade);
   else if(o.t==='gem')sprite('gem',p.x,p.y-p.half*.08+Math.sin(t*5+o.z)*p.half*.02,p.half*.2,0,fade);
   else if(o.t==='crate'){shadow(p);sprite('crate',p.x,p.y,p.half*.5,0,fade)}
   else if(o.t==='rail'){shadow(p);sprite('rail',p.x,p.y,p.half*.6,0,fade)}
   else if(o.t==='wall'){shadow(p);sprite('wall',p.x,p.y,p.half*.56,0,fade)}
   else if(o.t==='gate')drawGates(o,Math.min(1,(t-o.born)/.35))}
  drawRunner();
  for(const p of parts){c.globalAlpha=Math.min(1,p.l*1.6);c.fillStyle=p.c;c.beginPath();c.arc(p.x,p.y,p.r,0,7);c.fill()}c.globalAlpha=1;
  c.textAlign='center';c.textBaseline='middle';c.font=`800 ${Math.round(Math.min(W,H)*.09)}px "Readex Pro",sans-serif`;
  for(const f of floats){c.globalAlpha=Math.max(0,f.a);c.lineWidth=6;c.strokeStyle=INK;c.strokeText(f.txt,f.x,f.y);c.fillStyle=f.bad?'#ff7a8e':'#ffd23f';c.fillText(f.txt,f.x,f.y)}c.globalAlpha=1;
  c.restore();
  if(phase==='gate'){const gt=objs.find(o=>o.t==='gate');if(gt&&gt.z<ZM*.7){const sl=gt.slow&&!gt.go;const v=c.createRadialGradient(W/2,H*.6,Math.min(W,H)*.35,W/2,H*.6,Math.max(W,H)*.75);v.addColorStop(0,'#0000');v.addColorStop(1,sl?'#1c2a6b70':'#1c2a6b38');c.fillStyle=v;c.fillRect(0,0,W,H)}}
  if(flash>0){c.fillStyle=flashCol;c.globalAlpha=Math.min(1,flash*2.5);c.fillRect(0,0,W,H);c.globalAlpha=1}
 }
 function shadow(p){c.fillStyle='#9e50273a';c.beginPath();c.ellipse(p.x,p.y,p.half*.2,p.half*.035,0,0,7);c.fill()}
 function rr(x,y,w,h,r){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)}
 function fit(txt,maxW,maxH,size){
  const lines0=w=>{const out=[];let line='';for(const word of txt.split(' ')){let wd=word;
    while(c.measureText(wd).width>maxW&&wd.length>1){let k=wd.length-1;while(k>1&&c.measureText(wd.slice(0,k)).width>maxW)k--;if(line){out.push(line);line=''}out.push(wd.slice(0,k));wd=wd.slice(k)}
    const tr=line?line+' '+wd:wd;if(c.measureText(tr).width<=maxW)line=tr;else{if(line)out.push(line);line=wd}}if(line)out.push(line);return out};
  for(let f=size;f>=7;f-=1){c.font=`700 ${f}px "Readex Pro",sans-serif`;const out=lines0();if(out.length*f*1.15<=maxH)return{f,lines:out}}
  c.font='700 7px "Readex Pro",sans-serif';const out=lines0(),n=Math.max(1,Math.floor(maxH/(7*1.15)));if(out.length>n){out.length=n;out[n-1]=out[n-1].replace(/.$/,'…')}return{f:7,lines:out}}
 function drawGates(o,fade){
  const lw=Math.max(1.5,4*proj(0,o.z).k);
  [1,0,-1].forEach((l,j)=>{
   const p=proj(l,o.z),gw=p.half*.58,ph=gw*1.25,x0=p.x-gw/2;
   c.globalAlpha=fade;c.lineWidth=lw;c.strokeStyle=INK;
   // posts
   for(const s of[-1,1]){rr(p.x+s*gw*.44-gw*.05,p.y-ph,gw*.1,ph,gw*.03);c.fillStyle='#b87a45';c.fill();c.stroke()}
   // sign
   const sy=p.y-ph*1.04,sh=ph*.66;rr(x0,sy,gw,sh,gw*.08);c.fillStyle='#fffdf6';c.fill();c.stroke();
   rr(x0,sy,gw,sh*.24,[gw*.08,gw*.08,0,0]);c.fillStyle=GC[j];c.fill();c.stroke();
   c.fillStyle=INK;c.textAlign='center';c.textBaseline='middle';c.direction='rtl';
   c.font=`800 ${Math.max(7,sh*.17)}px "Readex Pro",sans-serif`;c.fillText(KEYS[j],p.x,sy+sh*.125);
   const bodyH=sh*.76,ft=fit(cur?cur.txt[j]:'',gw*.86,bodyH*.86,Math.max(8,Math.min(34,sh*.3)));c.font=`700 ${ft.f}px "Readex Pro",sans-serif`;
   c.save();rr(x0+lw,sy+sh*.24,gw-lw*2,bodyH-lw,gw*.06);c.clip();
   const cy=sy+sh*.24+bodyH/2;ft.lines.forEach((ln,i)=>c.fillText(ln,p.x,cy+(i-(ft.lines.length-1)/2)*ft.f*1.15));c.restore();
   // selection glow on the lane the runner is heading to
   if(l===lane&&o.slow&&!o.go){const b=Math.sin(t*6)*sh*.06,ax=p.x,ay=sy-sh*.22+b,aw=gw*.16;c.lineWidth=lw*1.6;c.strokeStyle=INK;c.fillStyle='#fff';c.beginPath();c.moveTo(ax-aw,ay+aw*.6);c.lineTo(ax,ay-aw*.4);c.lineTo(ax+aw,ay+aw*.6);c.lineTo(ax+aw*.55,ay+aw*.95);c.lineTo(ax,ay+aw*.35);c.lineTo(ax-aw*.55,ay+aw*.95);c.closePath();c.fill();c.stroke()}
   if(l===lane&&o.z<ZM*.8){c.strokeStyle='#fff';c.lineWidth=lw*1.2;rr(x0-lw*2,sy-lw*2,gw+lw*4,sh+lw*4,gw*.1);c.stroke()}
   c.globalAlpha=1})
 }
 function drawRunner(){
  const p=proj(x,0),sz=Math.min(W*.31,H*.36),jy=jump>0?Math.sin(Math.PI*(1-jump/.72))*H*.2:0;
  c.fillStyle='#9e50274a';c.beginPath();c.ellipse(p.x,p.y-H*.02,sz*(.3-jy/H*.5),sz*.05,0,0,7);c.fill();
  if(inv>0&&!hit&&Math.floor(t*14)%2)return;
  const n=phase==='done'&&hearts>0?'happy':hit?'hit'+Math.min(2,Math.floor((.6-hit)*5)):jump?'jump'+Math.min(4,Math.floor((.72-jump)*7)):slide?'slide'+Math.min(3,Math.floor((.75-slide)*5.4)):'run'+(Math.floor(anim)%16);
  sprite(n,p.x,p.y-H*.02-jy,sz,Math.max(-.2,Math.min(.2,lean*.35)))
 }

 // input
 function act(a){if(paused||phase==='done')return;
  if(phase==='intro'){$('help').classList.add('off');phase='run';phaseT=0;nextSpawn=.4}
  if(a==='left'&&lane>-1){lane--;sound('move')}else if(a==='right'&&lane<1){lane++;sound('move')}
  else if(a==='jump'&&phase==='gate'){const g=objs.find(o=>o.t==='gate');if(g&&g.slow&&!g.go){g.go=true;$('q').classList.remove('slow');sound('jump')}}
  else if(a==='jump'&&!jump&&!slide){jump=.72;sound('jump')}else if(a==='slide'&&!jump&&!slide){slide=.75;sound('move')}}
 let drag=null;
 stage.addEventListener('pointerdown',e=>{if(e.target.closest('button,.mzr-pause'))return;drag={x:e.clientX,y:e.clientY,id:e.pointerId,done:false,t:performance.now()};stage.setPointerCapture?.(e.pointerId)});
 stage.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||drag.done)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)<22)return;drag.done=true;act(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy<0?'jump':'slide'))});
 stage.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;if(!drag.done&&performance.now()-drag.t<300){const r=stage.getBoundingClientRect();act(e.clientX-r.left>r.width/2?'right':'left')}drag=null});
 stage.addEventListener('pointercancel',()=>drag=null);
 const key=e=>{if(dead)return;const a={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'slide',' ':'jump'}[e.key];if(e.key==='Escape'){pause(!paused);return}if(a){e.preventDefault();act(a)}};
 window.addEventListener('keydown',key);
 const vis=()=>{if(document.hidden)pause(true)};document.addEventListener('visibilitychange',vis);

 function pause(on){if(dead||ended)return;paused=on;$('pause').hidden=!on;prev=0;if(on){$('snd').textContent=audio?'اكتم الصوت':'شغّل الصوت';$('resume').focus()}}
 $('exit').onclick=()=>pause(true);$('resume').onclick=()=>pause(false);
 $('snd').onclick=()=>{audio=!audio;onSound(audio);$('snd').textContent=audio?'اكتم الصوت':'شغّل الصوت'};
 $('quit').onclick=()=>{stop();onQuit()};

 function frame(now){if(dead)return;const dt=prev?Math.min(.05,(now-prev)/1000):0;prev=now;if(!paused&&bg){update(dt);draw()}raf=requestAnimationFrame(frame)}
 function finish(){const won=correct>=Math.ceil(questions.length*.5)&&hearts>0;if(won)sound('win');stop();onEnd({type:'r',hearts,hp:0,answered,correct,coins,fruit:gems,total:questions.length,won})}
 function stop(){if(dead)return;dead=true;cancelAnimationFrame(raf);ro.disconnect();window.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',vis);root.remove()}
 if(location.hostname==='localhost')window.__race={get cur(){return cur},get phase(){return phase},get lane(){return lane},act,get hearts(){return hearts}};
 hud();raf=requestAnimationFrame(frame);
 return {root,stop,pause:()=>pause(true)}
}
window.MoojezRace=race;
})();

// Moojez. Lanes use physical screen coordinates, independent of page direction.
(function(){
'use strict';
function oasis({canvas,art,choose,lose,fruit,sound,reduced,announce,initial,mark}){
 const c=canvas.getContext('2d'),PI=Math.PI,clamp=x=>Math.max(0,Math.min(1,x));
 let W=400,H=420,clock=0,dist=0,mode='read',lane=initial,x=lane,jump=0,slide=0,hit=0,age=0,round=0,dash=0,coin=0,obstacle='crate',hazard=1,done=false,won=false;
 const size=()=>{const rect=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2); W=Math.max(1,rect.width);H=Math.max(1,rect.height);canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);c.setTransform(d,0,0,d,0,0);paint()};
 const fill=(color)=>{c.fillStyle=color;c.fill()};
 function poly(color,...a){c.beginPath();for(let j=0;j<a.length;j+=2)c.lineTo(a[j]*W,a[j+1]*H);c.closePath();fill(color)}
 function oval(color,x,y,w,h){c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);fill(color)}
 function ramp(y,h,a,b){const g=c.createLinearGradient(0,H*y,0,H*h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
 function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x*W,y*H,w*W,h*H)}
 function image(n,x,y,w,rot=0){const pic=art[n];if(!pic||!pic.naturalWidth)return;c.save();c.translate(x,y);c.rotate(rot);c.drawImage(pic,-w/2,-.932*w,w,w);c.restore()}
 function scenery(){
  rect(ramp(0,.39,'#65cafb','#fff5c8'),0,0,1,1);
  const u=Math.min(W,H);
  oval('#fffab952',W*.75,.156*H,.115*u,.115*u);oval('#fff7bb',W*.75,H*.156,.079*u,.079*u);
  for(const [p,y,sc] of [[.16,.146,.86],[.87,.204,.7],[.36,.083,.56]]){
   let a=W*(p+.014*Math.sin(clock*.3+p*10)),z=H*y,w=sc*u;
   oval('#fffdf6',a,z,w*.13,w*.024);for(const [dx,dy,r] of [[-.06,-.018,.038],[0,-.031,.058],[.065,-.01,.034]])oval('#fffdf6',a+dx*w,z+dy*w,w*r,w*r*.83)
  }
  poly('#f2b77c',0,.31,.13,.24,.23,.273,.33,.226,.46,.316,.57,.305,.75,.233,.85,.25,1,.197,1,.44,0,.44);
  poly('#ffdc91',0,.24,.18,.32,.26,.301,.42,.36,.53,.35,.68,.283,.94,.342,1,.3,1,.51,0,.51);
  for(const [a,b,r] of [[.28,.321,.068],[.35,.327,.05],[.642,.341,.084],[.717,.339,.058],[.194,.343,.071]]){
   const y=b-r*1.12;rect('#ec9964',a,y,r,r*1.22);rect('#d67c51',a+r*.76,y,r*.24,r*1.22);rect('#ffcd83',a-.005,y-.012,r+.01,.02);
   for(let j=0;j<3;j++)rect('#ffc37b',a+r*.37*j,y-.023,.24*r,.023);
   for(let j=0;j<2;j++)rect('#874061',a+r*(.15+.34*j),y+.017,r*.155,.018)
  }
  rect(ramp(.33,.56,'#55c9be','#34b6c3'),0,.337,1,.22);
  for(let i=0;i<22;i++)rect('#fffad792',(i*.317+1+.018*Math.sin(clock+i))%1,.355+(i*.217)% .172,.019+(i%4)*.014,.005);
  poly('#ffe0a0',0,.486,.5,.333,1,.486,1,1,0,1);
  poly('#f0af6c',0,.614,.5,.333,1,.614,1,1,0,1);
  const a=.332,b=.89,Y=t=>a+(b-a)*t,R=t=>.072+.391*t,X=(t,l)=>.5+R(t)*l/1.5;
  poly('#ac5d47',.5-R(0),a,.5+R(0),a,1.103,1,-.103,1);
  poly(ramp(.32,1,'#ffd690','#ffb763'),.5-R(0),a,.5+R(0),a,1.034,1,-.034,1);
  const p=(i,n)=>((i+dist)%n)/n;
  for(let i=0;i<17;i++){
   let t=1.29*p(i,17)**2.14,d=t+.02+.128*t**.74;
   for(let sign of [-1,1]){
    poly(i%2?'#ff7466':'#fff1c4',X(t,sign*1.45),Y(t),X(t,sign*1.58),Y(t),X(d,sign*1.58),Y(d),X(d,sign*1.45),Y(d));
    poly('#fff0bd',X(t,.48*sign),Y(t),X(t,.516*sign),Y(t),X((d+t)/2,.516*sign),Y((d+t)/2),X((d+t)/2,.48*sign),Y((d+t)/2));
    const xx=X(t,sign*(.17+(i%4)*.308));oval('#b2672f30',xx*W,Y(t)*H,1+t*W*.015,.5+t*H*.003)
   }
  }
  for(let side of [-1,1])for(let i=0;i<5;i++){
   let t=1.24*p(i*3.4+(side>0?1.4:0),17)**2.1,xx=X(t,side*2.12)*W,yy=Y(t)*H,sz=(.117+t*.573)*Math.min(H,W*1.39);
   oval('#16724c40',xx,yy,.37*sz,.061*sz);image('palm',xx,yy,sz,-side*.14)
  }
  if(mode=='run'){
   const r=age/dash;
   for(let i=0;i<3;i++){
    let d=(r+.54-i*.22);
    if(d>0&&d<1&&!coinDone[i]){let t=d*d;image('gem',X(t,(hazard+1)%3-1)*W,(Y(t)-.038)*H,(t*.108+.05)*u,.16*Math.sin(4*clock+i))}
   }
   if(r<1.18&&!hit){let t=r*r,sz=R(t)*W*(obstacle==='crate'?.545:.635),xx=X(t,hazard-1)*W,yy=Y(t)*H;
    oval('#ae5d4377',xx,yy,sz*.43,sz*.069);image(obstacle,xx,yy,sz)}
  }
 }
 let coinDone=[];
 function paint(){
  if(!W||!H)return;
  scenery();
  let z=Math.sin(PI*jump/.86),a=(x-1)*.296,xx=(.5+a)*W,y=.89*H,sz=Math.min(W*.319,H*.356);
  oval('#9e50274a',xx,y,sz*(.365-z*.12),.06*sz);
  if(!reduced)for(let j=0;j<7;j++){
   const f=(clock*2+j/7)%1;
   oval('rgba(255,241,184,'+(.86*(1-f))+')',xx+sz*(j%2?-1:1)*(.13+f*.295),y+sz*(f*.19-.051),sz*.047*(1-f),sz*.032*(1-f))
  }
  const n=hit?'hit'+Math.min(2,Math.floor((.64-hit)*4.68)):jump?'jump'+Math.min(4,Math.floor((.86-jump)*5.81)):slide?'slide'+Math.min(3,Math.floor((.89-slide)*4.49)):won&&age>.41?'happy':'run'+(Math.floor(clock*24)%16);
  image(n,xx,y-H*.243*z,sz,Math.max(-.22,Math.min(.22,(lane-x)*.32)));
 }
 function update(dt){
  if(!reduced){clock+=dt;dist=(dist+dt*(mode==='run'?3.8:1.64))%17}
  age+=dt;x+=(lane-x)*(reduced?1:1-Math.exp(-17*dt));jump=Math.max(0,jump-dt);slide=Math.max(0,slide-dt);hit=Math.max(0,hit-dt);
  if(mode==='run'){
   for(let i=0;i<3;i++)if(!coinDone[i]&&age/dash>=.46+.22*i){
    coinDone[i]=true;if(lane===(hazard+1)%3){coin++;fruit(coin);sound('gem')}
   }
   if(age>=dash&&!done){
    done=true;
    if(lane===hazard&&!(obstacle==='crate'&&jump>.05)&&!(obstacle==='rail'&&slide>.03)){
     hit=.64;lose()
    }
   }
   if(age>=dash+.68&&mode==='run'){mode='read';age=0;announce()}
  }
  paint()
 }
 function move(n){if(mode==='feedback')return;lane=Math.max(0,Math.min(2,n));mark(lane);sound('move')}
 function action(a){
  if(a==='left'||a==='right')move(lane+(a==='left'?-1:1));
  if(a==='jump'&&!jump&&!slide){jump=.86;sound('jump')}
  if(a==='slide'&&!jump&&!slide){slide=.89;sound('move')}
  if(a==='enter'&&mode==='read')choose(lane)
 }
 const ro=new ResizeObserver(size);ro.observe(canvas);size();
 return {update,move,action,stop:()=>ro.disconnect(),lane:()=>lane,reduce(v){reduced=v},
    read(){mode='read';age=0;won=false;hit=0;mark(lane)},
    result(ok){mode='feedback';age=0;won=ok;if(!ok)hit=.64},
    race(i){round=i;age=0;won=false;mode='run';coinDone=[];done=false;hazard=lane;dash=Math.max(2.12,3.12-round*.14);obstacle=['crate','rail','wall'][(round-1)%3];return obstacle}
 }
}
window.MoojezOasis=oasis;
})();

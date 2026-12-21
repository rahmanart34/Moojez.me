/* Moojez games • classic script, no runtime dependencies */
(function(){
'use strict';
const base=new URL('art/',document.currentScript.src),paths=x=>new URL(x+'.webp',base).href;
const titles={r:'سباق الواحة',b:'البالونات',t:'صح أو غلط',k:'الحارس',K:'الزعيم'};
const help={r:'اختر مسار الإجابة، ثم أكّد. بين الأسئلة اسحب يمين أو يسار لتتفادى العوائق، لفوق للقفز ولتحت للانزلاق.',b:'اقرأ السؤال واختر البالون اللي يحمل الإجابة الصحيحة.',t:'هل الإجابة المعروضة صحيحة؟ اسحب البطاقة يمين للصح أو يسار للغلط، أو استخدم الأزرار.',k:'كل إجابة صحيحة تنقص طاقة الحارس. انتبه، معك ثلاثة قلوب.',K:'واجه الزعيم في مرحلتين. أجب صح حتى تنفد طاقته، وحافظ على قلوبك.'};
const colors=['#ffd23f','#5cc8ff','#ff7ab3','#3be8b0'];
const keys=['أ','ب','ج','د'];
const range=n=>Array.from({length:n},(_,j)=>j);
const esc=t=>String(t??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const sprite=(n,cls='')=>`<img class="${cls}" src="${paths(n)}" alt="" draggable="false">`;
const ico=k=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${({exit:'M6 6l12 12M18 6 6 18',pause:'M8 5v14M16 5v14',sound:'M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8M19 5q7 7 0 14',mute:'M3 9v6h4l5 4V5L7 9zM16 9l6 6M16 15l6-6',right:'M4 12h16m-7-7 7 7-7 7',left:'M20 12H4m7-7-7 7 7 7',jump:'M12 20V4m-7 7 7-7 7 7',slide:'M12 4v16m-7-7 7 7 7-7',yes:'M4 13l5 5L20 6',no:'M5 5l14 14M19 5 5 19'})[k]}"/></svg>`;
const heart=on=>`<svg width="21" height="22" viewBox="0 0 26 26" fill="${on?'#ff5c9e':'#9997aa'}" stroke="#171a3a" stroke-width="2" aria-hidden="true"><path d="M13 23C-7 10 6 -3 13 7C20 -3 33 10 13 23Z"/></svg>`;
const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){let r=Math.floor(Math.random()*(i+1));[a[i],a[r]]=[a[r],a[i]]}return a};
let ctx,active;
function synth(n){
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  if(!ctx)ctx=new Audio();
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  const notes={gem:[784,1318],jump:[466,659,880],ok:[523,659,784,1047],bad:[392,311],move:[410],pop:[880,329],hit:[165,110],win:[523,659,784,1047,1318,1568],tick:[730],start:[392,523,659]}[n]||[];
  notes.forEach((freq,i)=>{
   let a=ctx.currentTime+i*(n==='jump'?.048:.078),osc=ctx.createOscillator(),env=ctx.createGain();
   osc.type=n==='hit'||n==='gem'?'triangle':'sine';osc.frequency.value=freq;
   if(n==='pop'||n==='hit')osc.frequency.exponentialRampToValueAtTime(freq*.33,a+.095);
   env.gain.setValueAtTime(.00001,a);env.gain.exponentialRampToValueAtTime(n==='move'?.028:.095,a+.008);env.gain.exponentialRampToValueAtTime(.0001,a+(n==='move'?.10:.26));osc.connect(env).connect(ctx.destination);osc.start(a);osc.stop(a+.29)
  })
 }catch{}
}
const assets={};
function load(n){
 if(assets[n]?.naturalWidth)return Promise.resolve();
 const im=assets[n]=new Image();return new Promise((yes,no)=>{im.onload=yes;im.onerror=()=>no(new Error('Missing '+n));im.src=paths(n)})
}
function mount(host,opts){
 if(active)active.stop();
 if(opts.type==='r'&&window.MoojezRace){const r=window.MoojezRace(host,opts);active=r;return r}
 const {type:t,questions,format=esc,onScore=()=>{},onEnd=()=>{},onQuit=()=>{},onSound=()=>{}}=opts;
 const run=t==='r',boss=t==='k'||t==='K',monster=t==='K'?'king':'guard',tf=t==='t',ball=t==='b';
 const root=document.createElement('div');root.dir='rtl';root.className='mz-game mz-'+t;root.lang='ar';
 const rm=matchMedia('(prefers-reduced-motion:reduce)'),ac=new AbortController(),signal=ac.signal;
 const $=n=>root.querySelector('[data-el="'+n+'"]'),all=sel=>Array.from(root.querySelectorAll(sel));
 const listen=(el,key,cb)=>el.addEventListener(key,cb,{signal});
 let i=0,hearts=3,hp=opts.hp||(t==='K'?7:5),maxHp=hp,streak=0,coins=0,correct=0,fruit=0,won=false,mode='loading',paused=false,timed=!!opts.timed,low=rm.matches||!!opts.reduced,audio=opts.sound!==false,dead=false,raf=0,runner,elapsed=0,duration=0,prev=0,lastTick=0,still=0;
 let q,answer,ids=[],truth,view,stage=1,drag=null,tip='',lastFocus,answered=0;
 const sound=n=>{if(audio)synth(n)};
 const finish=()=>{const data={type:t,hearts,hp,answered,correct,coins,fruit,total:questions.length,won};stop();onEnd(data)};
 const quit=()=>{stop();onQuit()};
 function stop(){if(dead)return;dead=true;ac.abort();cancelAnimationFrame(raf);runner?.stop();root.remove();if(active?.root===root)active=null}
 const api=active={root,stop,pause:()=>pause(true)};
 host.replaceChildren(root);
 const tool=(n,desc)=>`<button class="mz-icon" data-el="${n}" aria-label="${desc}">${ico(n)}</button>`;
 root.innerHTML=`<div class="mz-bar">${tool('exit','الخروج من المرحلة')}<b>${titles[t]}</b><span class="mz-counter" data-el="counter"></span><span class="mz-lives" data-el="lives"></span>${tool('sound','الصوت')}${tool('pause','إيقاف مؤقت')}</div>
 <div class="mz-meter" data-el="meter"></div>
 <div class="mz-main" data-el="main">
 <div data-el="question" class="mz-q" tabindex="-1"><small>موجزي</small>نجهّز لك اللعبة…</div>
 <div class="mz-time" data-el="timer" hidden><div></div></div>
 <div class="mz-field" data-el="field"></div>
 <div data-el="controls" class="mz-controls"></div>
 </div>
 <div class="mz-layer" data-el="review" hidden></div>
 <div class="mz-layer" data-el="pauseMenu" hidden></div>
 <div class="mz-sr" data-el="live" role="status"></div>`;
 function syncSound(){
  $('sound').innerHTML=ico(audio?'sound':'mute');$('sound').setAttribute('aria-label',audio?'اكتم الصوت':'شغّل الصوت');$('sound').setAttribute('aria-pressed',audio);
 }
 function status(){
  $('counter').textContent=(Math.min(i+1,questions.length))+' / '+questions.length;
  $('lives').innerHTML=(run||boss)?range(3).map(k=>heart(k<hearts)).join(''):`<b>+${coins}</b>`;
  $('lives').setAttribute('aria-label',run||boss?'القلوب المتبقية '+hearts:'النقاط '+coins);
  $('meter').innerHTML=range(questions.length).map(k=>`<i class="${k<i?'past':k===i?'now':''}"></i>`).join('');
  if(boss&&$('hp')){
   $('hp').style.width=(hp/maxHp*100)+'%';$('enemyhp').textContent=hp+' / '+maxHp;
   $('phase').textContent=t==='K'?(hp<=Math.ceil(maxHp/2)?'الجولة الثانية':'الجولة الأولى'):'طاقة الحارس';
  }
 }
 function pause(on){
  if(dead||on===paused||mode==='loading')return;
  paused=on;prev=0;drag=null;const el=$('pauseMenu');el.hidden=!on;root.classList.toggle('mz-pause',on);
  for(let child of root.children)if(child!==el)child.inert=on;
  if(!on){if(mode==='review')$('main').inert=true;lastFocus?.focus({preventScroll:true});return}
  lastFocus=document.activeElement;
  el.innerHTML=`<section class="mz-card" role="dialog" aria-modal="true" aria-label="توقّف مؤقت">${sprite('think')}<h2>خذ راحتك</h2><p>${help[t]}</p>
  <label><input type="checkbox" data-el="timed" ${timed?'checked':''}> تحدّي الوقت</label>
  <label><input type="checkbox" data-el="reduced" ${low?'checked':''}> تقليل الحركة وتخطّي العقبات</label>
  <button class="mz-primary" data-el="resume">كمّل اللعب</button><button class="mz-ghost" data-el="quit">الخروج من المرحلة</button></section>`;
  $('resume').onclick=()=>{const newTime=$('timed').checked;if(newTime!==timed)elapsed=0;timed=newTime;low=$('reduced').checked;runner?.reduce(low);root.classList.toggle('mz-low',low);pause(false);if(mode==='race'&&low)ask();syncClock()};$('quit').onclick=quit;$('resume').focus({preventScroll:true})
 }
 $('sound').onclick=()=>{audio=!audio;onSound(audio);syncSound();sound('ok')};syncSound();
 $('exit').onclick=$('pause').onclick=()=>pause(true);
 root.classList.toggle('mz-low',low);
 listen(document,'visibilitychange',()=>{if(document.hidden)pause(true)});
 function press(e){
  if(dead||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
  const k=e.key;if(k==='Escape'){pause(!paused);return}if(paused||!['ask','race'].includes(mode))return;
  if(mode==='ask'&&/^[1-4]$/.test(k)){const j=Number(k)-1;if(j<ids.length){e.preventDefault();run?runner.move(j):submit(j)}return}
  if(tf&&['ArrowRight','ArrowLeft'].includes(k)){e.preventDefault();submit(k==='ArrowRight'?0:1);return}
  if(!run)return;
  const a=({ArrowRight:'right',ArrowLeft:'left',ArrowUp:'jump',ArrowDown:'slide',' ':'jump',Enter:'enter'})[k];
  if(!a||((k==='Enter'||k===' ')&&e.target?.tagName==='BUTTON'))return;
  e.preventDefault();runner?.action(a)
 }
 listen(window,'keydown',press);
 function swipe(el){
  el.onpointerdown=e=>{if(e.button!==0||paused||e.target.closest('button')||!['race','ask'].includes(mode))return;drag={x:e.clientX,y:e.clientY,p:e.pointerId};el.setPointerCapture(e.pointerId)};
  el.onpointermove=e=>{if(!drag||drag.p!==e.pointerId||!tf||low)return;let dx=Math.max(-140,Math.min(140,e.clientX-drag.x));el.style.transform=`translateX(${dx}px) rotate(${dx/13}deg)`;el.dataset.dir=Math.abs(dx)>34?dx>0?'yes':'no':''};
  el.onpointercancel=()=>{drag=null;el.style.transform='';el.dataset.dir=''};
  el.onpointerup=e=>{
   if(!drag||e.pointerId!==drag.p)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;el.onpointercancel();
   if(tf){if(Math.abs(x)>52&&Math.abs(x)>Math.abs(y))submit(x>0?0:1);return}
   if(Math.max(Math.abs(x),Math.abs(y))<22)return;
   runner.action(Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'slide':'jump')
  };
 }
 function mark(n){for(const sel of ['[data-lane]','[data-opt]'])all(sel).forEach((a,j)=>{a.setAttribute('aria-pressed',j===n);a.classList.toggle('selected',j===n)});if($('confirm'))$('confirm').textContent='ادخل بوابة '+keys[n]}
 function runnerUI(){
  $('field').innerHTML=`<canvas data-el="cv" aria-label="مسار النجمة"></canvas><div class="mz-gates" data-el="gates"></div><div class="mz-collect">${sprite('gem')}<b data-el="dates">0</b></div><div class="mz-tip" data-el="tip" hidden></div>`;
  runner=window.MoojezOasis({canvas:$('cv'),art:assets,choose:submit,lose:crash,fruit:n=>{fruit=n;$('dates').textContent=n},sound,reduced:low,initial:1,announce:ask,mark});
  swipe($('field'))
 }
 function crash(){
  hearts--;status();sound('hit');$('tip').hidden=false;$('tip').textContent='خسرت قلب';$('live').textContent=$('tip').textContent;
  if(!hearts){mode='review';runner.result(false);review(false,'انتهت القلوب','تقدر تعيد المرحلة وتتدرّب مرة ثانية.',true)}
 }
 function race(){
  mode='race';const ob=runner.race(i);
  tip={crate:'اقفز فوق الصندوق أو غيّر المسار',rail:'انزلق تحت الحاجز أو غيّر المسار',wall:'غيّر مسارك لتفادي الجدار'}[ob];
  $('gates').innerHTML='';$('tip').hidden=true;$('tip').textContent=tip;
  $('question').innerHTML=`<small>بين البوابات</small>${tip}`;
  $('controls').innerHTML=[['left','يسار'],['jump','اقفز'],['slide','انزلق'],['right','يمين']].map(([a,b])=>`<button class="mz-action" data-act="${a}">${ico(a)}${b}</button>`).join('');
  all('[data-act]').forEach(el=>el.onclick=()=>runner.action(el.dataset.act));
  $('question').focus({preventScroll:true});syncClock()
 }
 function showGates(){
  $('tip').hidden=true;$('gates').classList.remove('travel');
  $('gates').innerHTML=ids.map((idx,j)=>`<button data-lane="${j}" style="--fill:${colors[j]}" aria-label="بوابة ${keys[j]}"><span>${keys[j]}</span><i></i></button>`).join('');
  $('controls').innerHTML=`<div class="mz-answers ${ids.some(id=>String(q.o[id]).length>15)?'wide':''}">${ids.map((idx,j)=>`<button data-opt="${j}" style="--fill:${colors[j]}"><b>${keys[j]}</b><span dir="auto">${format(q.o[idx])}</span></button>`).join('')}</div><button data-el="confirm" class="mz-primary">ادخل البوابة</button>`;
  if(ids.every(id=>String(q.o[id]).length<=7))all('[data-lane] span').forEach((el,j)=>{el.innerHTML=format(q.o[ids[j]]);el.dir='auto';el.parentNode.setAttribute('aria-label','بوابة '+keys[j]+' '+q.o[ids[j]]);if(String(q.o[ids[j]]).length>4)el.style.fontSize='15px'});
  runner.read();
  const choose=j=>{runner.move(j);$('question').focus({preventScroll:true})};
  all('[data-lane]').forEach((bn,j)=>bn.onclick=()=>choose(j));all('[data-opt]').forEach((bn,j)=>bn.onclick=()=>choose(j));
  $('confirm').onclick=()=>submit(runner.lane());
  mark(runner.lane())
 }
 function balloons(){
  $('field').innerHTML=`<div class="mz-clouds"></div><div class="mz-balloons ${q.o.some(v=>String(v).length>11)?'long':''}">${ids.map((idx,j)=>`<button class="mz-orb" data-opt="${j}" style="--d:${-j*.84}s;--fill:${colors[j]}">${sprite('balloon'+j)}<span dir="auto">${format(q.o[idx])}</span><b>${keys[j]}</b></button>`).join('')}</div>`;
  $('controls').innerHTML='اضغط على بالون الإجابة الصحيحة'
 }
 function cards(){
  $('field').innerHTML=`<div class="mz-paper" data-el="paper"><div>${sprite('think')}</div><small>الإجابة المقترحة</small><strong dir="auto">${format(q.o[view])}</strong></div>`;
  $('controls').innerHTML=`<button data-opt="0" style="--fill:#3be8b0">${ico('yes')}صح</button><button data-opt="1" style="--fill:#ff7ab3">${ico('no')}غلط</button><small>اسحب يمين للصح أو يسار للغلط</small>`;
  swipe($('paper'))
 }
 function duel(){
  $('field').innerHTML=`<div class="mz-hp"><b data-el="phase"></b><div><i data-el="hp"></i></div><strong data-el="enemyhp"></strong></div><div class="mz-duel">${sprite('star','mz-me')}<span class="mz-blast"></span>${sprite(monster,'mz-enemy')}</div>`;
  $('controls').innerHTML=ids.map((idx,j)=>`<button data-opt="${j}" style="--fill:${colors[j]}"><b>${keys[j]}</b><span dir="auto">${format(q.o[idx])}</span></button>`).join('');
  $('field').classList.remove('strike','miss');
  $('field').classList.toggle('second',t==='K'&&hp<=Math.ceil(maxHp/2))
 }
 function syncClock(){$('timer').hidden=!timed||mode!=='ask';$('timer').firstElementChild.style.transform='scaleX('+Math.max(0,1-elapsed/(duration||1))+')'}
 function ask(){
  if(dead||paused)return;
  mode='ask';q=questions[i];elapsed=0;lastTick=0;prev=0;drag=null;
  ids=run?mix([q.a,...mix(q.o.map((_,z)=>z).filter(z=>z!==q.a)).slice(0,2)]):q.o.map((_,j)=>j);
  if(tf){truth=Math.random()<.5;view=truth?q.a:mix(ids.filter(j=>j!==q.a))[0];ids=[true,false]}
  answer=tf?(truth?0:1):ids.indexOf(q.a);
  duration=Math.min(65,(boss?20:run?18:12)+(String(q.q).length+ids.map(id=>q.o[id]||'').join('').length)/9);
  $('question').innerHTML=`<small>${esc(q.sec||opts.subject||'موجزي')}${streak>1?' · '+streak+' متتالية':''}</small>${format(q.q)}`;
  if(run)showGates();else if(tf)cards();else if(ball)balloons();else duel();
  if(!run)all('[data-opt]').forEach((btn,j)=>btn.onclick=()=>submit(j));
  $('question').focus({preventScroll:true});$('main').scrollTop=0;syncClock();status();
 }
 function review(ok,title,sub,terminal){
  const box=$('review');box.hidden=false;$('main').inert=true;
  box.innerHTML=`<section class="mz-card ${ok?'pos':'neg'}" role="dialog" aria-modal="true" aria-labelledby="mz-result">
  ${sprite(ok?'happy':'think')}<h2 id="mz-result">${title}</h2>${sub}<button class="mz-primary" data-el="next">${terminal?'شوف النتيجة':'السؤال التالي'}</button></section>`;
  if(ok&&!low)for(let j=0;j<17;j++){const p=document.createElement('i');p.className='mz-spark';p.style.cssText=`--a:${j*137}deg;--d:${90+j%5*24}px;background:${colors[j%4]}`;box.append(p)}
  $('next').onclick=()=>{if(dead||paused||mode!=='review')return;box.hidden=true;box.replaceChildren();$('main').inert=false;if(terminal)return finish();i++;status();if(run&&!low)race();else ask()};
  $('next').focus({preventScroll:true})
 }
 function submit(j){
  if(dead||paused||mode!=='ask'||j>=ids.length||j< -1)return;
  mode='react';drag=null;still=0;syncClock();const ok=j===answer;
  answered++;streak=ok?streak+1:0;const score=ok?(tf?5:10):0;
  if(ok){correct++;coins+=score;if(boss)hp--}else if(run||boss)hearts--;
  onScore({index:i,ok,choice:j<0?-1:ids[j],score,hearts,hp,coins});
  if(dead)return;
  status();
  all('[data-opt]').forEach((a,k)=>{a.disabled=true;if(k===answer)a.classList.add('mz-ok');else if(k===j)a.classList.add('mz-bad')});
  if(run){runner.result(ok);$('confirm').disabled=true;all('[data-lane]').forEach((a,k)=>{a.disabled=true;if(k===answer)a.classList.add('mz-pass')});if(j>=0&&!low)$('gates').classList.add('travel')}
  if(tf&&!low&&j>=0)$('paper').style.transform='translateX('+(j===0?1:-1)*'16%) rotate('+(j===0?1:-1)*'8deg)';
  if(boss){$('field').classList.add(ok?'strike':'miss');root.querySelector('.mz-me').src=paths(ok?'cast':'oops');root.querySelector('.mz-enemy').src=paths(monster+(ok?'-hit':'-attack'))}
  if(ball&&j>=0)all('[data-opt]')[j].classList.add('mz-pop');
  const terminal=i+1===questions.length||hearts<=0||(boss&&hp===0);
  won=boss?hp===0:correct>=Math.ceil(questions.length*.5);
  sound(ball?'pop':boss?'hit':ok?'ok':'bad');
  nextReview=()=>{
   if(boss||ball)sound(ok?'ok':'bad');
   if(terminal&&won&&ok)sound('win');
   const title=ok?(boss&&hp===0?'هزمت '+titles[t]+'!':streak>2?'ممتاز! '+streak+' متتالية':'صح عليك!')+' <bdi dir="ltr">+'+score+'</bdi>':j<0?'انتهى الوقت':hearts<=0?'انتهت القلوب':'خلّنا نراجعها';
   const text=`<p>${tf?(truth?'الإجابة المقترحة صحيحة':'الإجابة المقترحة خاطئة')+'<br>':''}الإجابة الصحيحة <b>${format(q.o[q.a])}</b></p>${q.ex?`<div class="mz-reason">${format(q.ex)}</div>`:''}`;
   review(ok,title,text,terminal)
  }
 }
 let nextReview;
 function frame(now){
  if(dead)return;
  if(!root.isConnected){stop();return}
  const dt=prev?Math.min(.084,Math.max(0,(now-prev)/1000)):0;prev=now;
  if(!paused){
   if(boss&&mode==='ask'&&!low){const n=now%4060<151,im=root.querySelector('.mz-enemy');if(im&&im.dataset.blink!==String(n)){im.dataset.blink=String(n);im.src=paths(monster+(n?'-blink':''))}}
   if(mode==='ask'&&timed){elapsed+=dt;syncClock();const n=Math.ceil(duration-elapsed);if(n<=3&&n>0&&lastTick!==n){lastTick=n;sound('tick')}if(elapsed>=duration)submit(-1)}
   if(runner&&mode!=='review'&&(!low||elapsed<.12||mode==='react'||Math.floor(now/80)!==Math.floor((now-dt*1000)/80)))runner.update(dt);
   if(mode==='react'&&(still+=dt)>(low?.15:.65)){mode='review';nextReview()}
  }
  if(!dead)raf=requestAnimationFrame(frame)
 }
 const req=['star','think','happy','oops',...(boss?['cast',monster,monster+'-hit',monster+'-attack']:ball?range(4).map(j=>'balloon'+j):run?['palm','gem','crate','wall','rail',...range(16).map(j=>'run'+j),...range(5).map(j=>'jump'+j),...range(4).map(j=>'slide'+j),...range(3).map(j=>'hit'+j)]:[])];
 function start(){
  Promise.all(req.map(load)).then(()=>{
   if(dead)return;if(run)runnerUI();ask();$('exit').onclick=()=>pause(true);if(document.hidden)pause(true);raf=requestAnimationFrame(frame);
  }).catch(err=>{if(dead)return;console.warn(err);$('question').textContent='تعذّر تحميل الرسومات. جرّب مرة ثانية.';$('field').innerHTML='<button class="mz-primary" data-el="retry">إعادة التحميل</button>';$('retry').onclick=start;$('exit').onclick=quit})
 }
 start();return api
}
window.MoojezGames={mount,titles,help,paths,sprite,synth,stop:()=>active?.stop()};
})();

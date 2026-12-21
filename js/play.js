/* Shared, on-device exercises. No learner audio is sent to a server. */
(()=>{
'use strict';
const {lang,u,n,j,lex,voices,meaning,tracks,gloss}=window.hnPlay;
const regions=['mx','es','co'],flags=['🇲🇽','🇪🇸','🇨🇴'],theme=['Mexico','Spain','Colombia'];
const prefix=lang==='en'?'':'/'+lang;
const V=window.hnVoices, keys=Object.keys(meaning);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i;i--){let b=Math.floor(Math.random()*(i+1));[a[i],a[b]]=[a[b],a[i]]}return a};
const node=(tag,text,c='')=>{let x=document.createElement(tag);x.className=c;if(text)x.textContent=text;return x};
const button=(label,action,c='pg-choice')=>{let b=node('button',label,c);b.type='button';b.onclick=action;return b};
const link=(label,href,c='pg-go')=>{const x=node('a',label,c);x.href=href;return x};
const fire=ev=>window.hnEvent?.(ev);
const day=()=>Math.floor(Date.UTC(new Date().getFullYear(),new Date().getMonth(),new Date().getDate())/86400000);
function celebrate(img){
 if(!img)return;
 img.src='/a/cast/cheer'+(matchMedia('(prefers-reduced-motion: reduce)').matches?'-still.webp':'.avif');
 img.classList.add('pg-celebrate');
}
const original=document.querySelector('.hn-practice');
if(original){
 const mascot=original.querySelector('.hn-mascot'),base=mascot.src;
 const more=button(u[12]+' →',()=>{original.querySelector('.hn-mode[aria-pressed=false]')?.click();original.querySelector('.hn-q')?.scrollIntoView({block:'center'})},'pg-secondary');
 const acts=original.querySelector('.hn-actions');acts.prepend(more);
 original.addEventListener('click',e=>{
   if(e.target.closest('.hn-mode,.hn-retry')){mascot.src=base;mascot.classList.remove('pg-celebrate')}
   const ans=e.target.closest('[data-option]');if(ans?.dataset.option==='0')celebrate(original.querySelector('.hn-mascot'));
   if(ans)more.hidden=!original.querySelector('.hn-mode[aria-pressed=false]')||original.querySelector('.hn-mode:nth-child(2)')?.getAttribute('aria-pressed')==='true';
 });
 return;
}
const box=document.querySelector('.pg-stage');
if(!box){
 const demo=document.querySelector('.pg-demo');
 if(demo)demo.append(read('31w5',true));
 return
}
const mode=box.dataset.mode,panel=box.querySelector('.pg-run'),img=box.querySelector('.pg-nico'),pose=img.src;
const seed=JSON.parse(box.dataset.seed||'null'),article=!!seed;
const home=prefix+'/playground/',accent=mode==='accent',levels=mode==='level';
let region=V.selected||seed?.[6]||'mx',score=0,step=0,rounds=[],picks=[0,0,0],miss=[],cleanup=()=>{},started=false;
const product=()=>article?document.querySelector('[data-product]')?.dataset.product:({slang:'Slang',travel:'Travel',cafe:'Travel',listening:'Listening',guess:'Listening',listen:'Listening',pronunciation:'Listening',compare:theme[regions.indexOf(region)],accent:picks.filter(v=>v===Math.max(...picks)).length===1?theme[picks.indexOf(Math.max(...picks))]:null})[mode];
function store(){
 const campaign=article?'LearnPractice':'Quiz',a=link(u[8]+' →','https://apps.apple.com/app/id6836508787?pt=128408683&ct='+campaign+'&mt=8');
 if(product())a.dataset.product=product();
 window.hnStoreLink?.(a);return a;
}
function begin(){if(!started){started=true;fire('practice_start')}}
function share(result){
 return button(u[10],async e=>{
 const btn=e.currentTarget;const url=location.origin+location.pathname+'?utm_source=share'+(article?'#practice':'');
 try{if(navigator.share)await navigator.share({text:result,title:document.title,url});
 else{await navigator.clipboard.writeText(result+' '+url);btn.textContent=u[11]}
 fire('share')}catch(err){if(err.name!=='AbortError')prompt(u[10],result+' '+url)}
 },'pg-secondary')
}
function clear(move=false){
 cleanup();cleanup=()=>{};V.stop();panel.replaceChildren();img.src=pose;img.classList.remove('pg-celebrate');
 if(move){panel.tabIndex=-1;panel.focus({preventScroll:true});if(box.getBoundingClientRect().top<0)box.scrollIntoView({block:'start'})}
}
function audioButton(k,code,label,rate=1,fail=()=>{}){
 const b=button(label,()=>{if(box){panel.querySelector('audio')?.pause();begin()}V.play('/a/listen/lessons/'+code+'/'+k+'.mp3',b,()=>{b.textContent=voices[6];fail()},rate)},'pg-sound');
 b.dataset.stop=voices[7];return b;
}
function regionSelect(action){
 const bar=node('div','','pg-regions');bar.setAttribute('role','group');bar.setAttribute('aria-label',voices[3]);
 regions.forEach((r,i)=>{const b=button(flags[i]+' '+voices[i],()=>{V.stop();V.select(r);region=r;action?.();bar.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))},'pg-chip');b.setAttribute('aria-pressed',String(r===region));bar.append(b)});
 return bar;
}
function read(k,all=false){
 const area=node('div','','pg-samples');
 for(const r of all?regions:[region]){
  let i=regions.indexOf(r);
  const b=audioButton(k,r,'▶  '+voices[i]);
  b.prepend(document.createTextNode(flags[i]+' '));
  const phrase=node('b',tracks[k][r]);phrase.lang='es';phrase.dir='ltr';b.append(phrase);area.append(b);
 }
 return area;
}
function lessonAudio(k,hide,change){
 let card=node('div','','pg-recording'),text=node('p',tracks[k][region],'pg-phrase'),show=button(u[6],()=>reveal(),'pg-secondary');
 text.lang='es';text.dir='ltr';text.hidden=!hide?false:true;
 function reveal(){text.hidden=false;show.hidden=true}
 function refresh(){card.replaceChildren();text.textContent=tracks[k][region];card.append(audioButton(k,region,'▶  '+u[5],1,reveal),audioButton(k,region,'0.75×  '+j[5],.75,reveal));change?.()}
 refresh();panel.append(regionSelect(refresh),card,text);if(hide)panel.append(show);return reveal
}
const pair=(k)=>({key:k,ask:u[19],answer:meaning[k],bad:shuffle([...new Set(Object.values(meaning))].filter(x=>x!==meaning[k])).slice(0,2)});
const choice=(a,b,c,d)=>({ask:a,answer:b,bad:[c,d]});
const cafe=()=>[choice(j[14],'Un café con leche, por favor.','Un café sin leche, por favor.','La cuenta, por favor.'),choice(j[16],'Un té, por favor.','Un café solo.','Un vaso de agua.'),choice(j[15],'La cuenta, por favor.','Otra mesa, por favor.','Una cuchara, por favor.'),choice(j[17],'¡Muchas gracias!','¡Buenos días!','¡Hasta mañana!')];
function roundsFor(){
 if(article){
  const tasks=[pair(seed[0]),{ask:j[7],phrase:seed[2],answer:seed[3],bad:seed.slice(4,6)}];
  return seed[1]?tasks:tasks.reverse();
 }
 if(mode==='cafe')return cafe();
 if(mode==='travel')return ['32p1','33p3','39c06','35p2','41p1','44p1','46p2','48x1'].map(k=>({...pair(k),ask:j[8],speak:true}));
 if(mode==='false-friends'){
 const rows=lang==='pt-br'?[['embarazada','grávida','envergonhada','atrasada'],['apellido','sobrenome','apelido','nome do meio'],['vaso','copo','vaso de flores','garrafa'],['oficina','escritório','oficina mecânica','padaria'],['exquisito','delicioso','esquisito','amargo'],['largo','comprido','largo','baixo'],['rato','um tempo','rato','relógio']]:
 [['embarazada',10,17,11],['actualmente',18,11,10],['librería',19,12,15],['éxito',13,20,12],['asistir a un curso',14,21,13],['ropa',15,22,16],['carpeta',23,16,19]].map(([a,...rest])=>[a,...rest.map(i=>lex[i])]);
 return shuffle(rows).map(([a,b,c,d])=>({...choice(u[19],b,c,d),phrase:a}))
 }
 if(mode==='guess')return shuffle([0,1,2,0,1,2]).map((r,i)=>{const key=['25w8','31w5','25x1','26w4','45w1','47w3'][i];return {ask:j[6],key,code:regions[r],answer:voices[r],bad:voices.slice(0,3).filter((_,x)=>x!==r)}});
 if(accent)return [['Ciudad de México','Madrid','Bogotá'],['¿Qué onda?','¿Qué tal, tío?','¿Qué más, parce?'],['Oaxaca · tacos','Sevilla · tapas','Medellín · arepas'],['¡Qué chido!','¡Qué guay!','¡Qué chévere!'],['Puebla · una fonda','Granada · un bar','Bogotá · un tinto'],['¿Te late el plan?','¿Os apetece salir?','¿Armamos parche?']].map(opts=>({ask:u[25],opts}));
 if(levels)return [
 ['09:00 ☀️ · Buenos ___','días','noches','tardes'],
 ['¿Cómo te llamas? — ___ llamo Alex.','Me','Se','Te'],
 ['☕ + 🥛 · Un café ___ leche.','con','sin','hasta'],
 ['15 € · ___ euros','quince','cincuenta','cinco'],
 ['Llego en un rato.','Llegaré pronto.','Llegué ayer.','Vivo cerca.'],
 ['Ayer ___ al mercado y compré pan.','fui','voy','iré'],
 ['¿Ya pediste la cuenta? — No, ___ no la he pedido.','todavía','también','siempre'],
 ['Cuando era niño, ___ a la playa todos los domingos.','iba','vaya','iría'],
 ['Llevo dos años viviendo aquí.','Sigo viviendo aquí.','Ya no vivo aquí.','Me mudaré mañana.'],
 ['Te llamaré en cuanto ___ a casa.','llegue','llegué','llegaba'],
 ['De haberlo sabido, habría venido antes.','No lo supe a tiempo.','Lo supe a tiempo.','Vine antes.'],
 ['No es que no ___ ir, es que trabajo.','quiera','querré','querría']
 ].map(([phrase,b,c,d])=>({...choice(phrase.includes('___')?j[7]:j[8],b,c,d),phrase}));
 if(mode==='daily')return Array.from({length:5},(_,i)=>pair(keys[(day()+i*7)%keys.length]));
 if(mode==='vocabulary')return shuffle(keys.filter(k=>k!=='31w5')).slice(0,15).map(k=>({...pair(k),visible:true}));
 return shuffle(keys).slice(0,mode==='listen'?4:10).map(pair);
}
function complete(){
 clear(true);celebrate(img);fire('practice_complete');
 let title=score+' / '+rounds.length;
 if(accent){
  const max=Math.max(...picks),w=regions.map((_,i)=>i).filter(i=>picks[i]===max);
  title=w.map(i=>flags[i]+' '+lex[i+24]).join(' + ');
  panel.append(node('p',u[22]+' · '+picks.map((p,i)=>flags[i]+' '+p).join('  '),'pg-label'));
  for(const i of w)panel.append(audioButton('25x1',regions[i],flags[i]+' '+tracks['25x1'][regions[i]]))
 }else panel.append(node('p',u[13],'pg-label'));
 panel.append(node('h2',title));
 if(levels||mode==='vocabulary')panel.append(node('p',u[28]));
 if(levels)panel.append(link(n[score<5?10:score<9?4:9],home+(score<5?'cafe':score<9?'travel':'guess')+'/','pg-secondary'));
 if(miss.length){const details=node('details');details.append(node('summary',u[20]+' ('+miss.length+')'));miss.forEach(s=>details.append(node('p',s)));panel.append(details)}
 const actions=node('div','','pg-controls');actions.append(store(),button(u[4],start,'pg-secondary'),share('HeyNico · '+title));panel.append(actions,node('small',u[9]));
}
function question(){
 clear(step>0);const q=rounds[step];
 const bar=node('progress');bar.max=rounds.length;bar.value=step+1;
 const counter=node('span',(step+1)+' / '+rounds.length,'pg-label');counter.dir='ltr';
 panel.append(counter,bar,node('h3',q.ask));
 let reveal=()=>{},update=null;
 if(q.code)panel.append(audioButton(q.key,q.code,'▶ '+u[5]));
 else if(q.key&&!q.speak)reveal=lessonAudio(q.key,!q.visible);
 if(q.phrase||q.speak){const display=node('p',q.speak?meaning[q.key]:q.phrase,'pg-phrase');if(q.phrase)display.dir='ltr';panel.append(display)}
 let opts=q.opts||[q.answer,...q.bad];const grid=node('div','','pg-choices');
 if(q.speak){update=()=>{opts=[q.key,...q.bad.map(x=>keys.find(k=>meaning[k]===x))].map(k=>tracks[k][region]);render()};panel.append(regionSelect(update))}
 const feedback=node('div','','pg-feedback');feedback.setAttribute('role','status');
 let locked=false;
 function render(){grid.replaceChildren();shuffle([0,1,2]).forEach(i=>{
  const b=button(opts[i],()=>{
   if(locked)return;begin();locked=true;V.stop();
   if(accent){picks[i]++;step++;step<rounds.length?question():complete();return}
   reveal();score+=Number(i===0);
   const phrase=q.key?tracks[q.key][q.code||region]:q.phrase||q.ask;
   if(i!==0)miss.push(phrase.includes('___')?phrase.replace('___',opts[0]):phrase+' → '+opts[0]);
   for(const x of grid.children)x.disabled=true;
   grid.querySelector('[data-option="0"]').classList.add('pg-right');
   if(i===0)celebrate(img);else b.classList.add('pg-wrong');
   if(q.key)panel.querySelectorAll('.pg-chip').forEach(x=>x.disabled=true);
   feedback.append(node('strong',(i===0?'✓ ':'↳ ')+(q.code?phrase+' · ':'')+(phrase.includes('___')?phrase.replace('___',opts[0]):opts[0])));
   if(q.speak)feedback.append(audioButton(q.key,region,'▶ '+u[5]));
   const more=button(step+1===rounds.length?u[13]:article?u[12]:u[3],()=>{step++;step<rounds.length?question():complete()},'pg-go');
   panel.append(more);more.focus({preventScroll:true});if(more.getBoundingClientRect().bottom>innerHeight)more.scrollIntoView({block:'nearest'})
  });b.dataset.option=i;b.dir='auto';grid.append(b)
 })}
 if(q.speak)update();else render();
 panel.append(grid,feedback);
}
function start(){step=score=0;picks=[0,0,0];miss=[];started=false;rounds=roundsFor();question()}
function match(){
 clear();let group=shuffle(keys.filter(x=>x!=='31w5')).slice(0,4),first=null,count=0;
 const grid=node('div','','pg-match'),status=node('p',j[9]);status.setAttribute('role','status');
 for(const r of shuffle([...group.map(k=>[k,0]),...group.map(k=>[k,1])])){
 const [k,local]=r,b=button(local?meaning[k]:tracks[k][region],()=>{
  begin();if(b===first?.b)return;
  if(!local)V.play('/a/listen/lessons/'+region+'/'+k+'.mp3',b,()=>{status.textContent=voices[6]});
  if(!first){first={k,b};b.setAttribute('aria-pressed','true');return}
  first.b.setAttribute('aria-pressed','false');
  if(k===first.k){b.disabled=first.b.disabled=true;b.classList.add('pg-right');first.b.classList.add('pg-right');count++;status.textContent='✓ '+count+' / 4'}
  else status.textContent='↺ '+j[9];
  first=null;
  if(count===4){celebrate(img);fire('practice_complete');panel.append(store(),node('small',u[9]),button(u[4],()=>{started=false;match()},'pg-secondary'))}
 });b.dir='auto';grid.append(b)}
 panel.append(status,grid)
}
function dict(){
 const search=node('input');search.type='search';search.placeholder=u[16];search.setAttribute('aria-label',u[16]);
 const filters=node('div','','pg-regions'),list=node('div','','pg-dict');let selected='';
 const normal=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 function redraw(){list.replaceChildren();for(const [r,w,def,path] of gloss){
  if(selected&&r!==selected||!normal(w+' '+def).includes(normal(search.value.trim())))continue;
  let d=node('details');d.append(node('summary',flags[regions.indexOf(r)]+' '+w),node('p',def),link(u[22]+(lang==='pt-br'?' (EN)':''),path,'pg-secondary'));
  d.ontoggle=()=>{if(d.open)begin()};list.append(d)
 }if(!list.childElementCount)list.append(node('p',j[11]))}
 for(const r of ['',...regions]){const b=button(r?voices[regions.indexOf(r)]:u[17],()=>{selected=r;for(const other of filters.children)other.setAttribute('aria-pressed',String(other===b));redraw()},'pg-chip');b.setAttribute('aria-pressed',String(!r));filters.append(b)}
 search.oninput=redraw;panel.append(search,filters,list,store(),node('small',u[9]));redraw();
}
function trainer(){
 const select=node('select');select.setAttribute('aria-label',u[14]);
 for(const k of keys){let opt=node('option',meaning[k]);opt.value=k;select.append(opt)}
 const sync=()=>{clear();panel.append(select);lessonAudio(select.value,false);voiceMemo()};select.onchange=sync;sync();
}
function voiceMemo(){
 const note=node('p',j[0]),row=node('div','','pg-controls');let live=true,rec,stream,tmp,timer;
 const audio=node('audio');audio.controls=true;audio.hidden=true;audio.setAttribute('aria-label',j[3]);
 const release=()=>{stream?.getTracks().forEach(t=>t.stop());clearTimeout(timer)};
 const controls=disabled=>panel.querySelectorAll('.pg-sound,.pg-chip').forEach(x=>x.disabled=disabled);
 const stop=()=>{if(rec?.state==='recording'){recBtn.disabled=true;rec.stop()}release()};
 const recBtn=button('● '+j[1],async()=>{
  if(rec?.state==='recording'){stop();return}
  V.stop();audio.pause();recBtn.disabled=true;
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(!live){release();return}
   rec=new MediaRecorder(stream);let chunks=[];
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   rec.onstop=()=>{release();if(!live)return;controls(false);recBtn.disabled=false;
    if(tmp)URL.revokeObjectURL(tmp);
    tmp=URL.createObjectURL(new Blob(chunks,{type:rec.mimeType}));audio.src=tmp;audio.hidden=false;recBtn.textContent='● '+j[1];fire('practice_complete')};
   rec.start();controls(true);begin();recBtn.textContent='■ '+j[2];timer=setTimeout(stop,12000)
  }catch{release();note.textContent=j[4]}
  finally{recBtn.disabled=false}
 },'pg-go');audio.onplay=()=>V.stop();row.append(recBtn,audio);panel.append(note,row,store(),node('small',u[9]));
 cleanup=()=>{live=false;stop();audio.pause();if(tmp)URL.revokeObjectURL(tmp)};
}
function cards(){
 const deck=mode==='word'?keys.filter(k=>k.includes('w')):keys;
 let index=mode==='word'?day()%deck.length:0;
 const show=()=>{clear();let k=deck[index];panel.append(node('p',mode==='word'?new Date().toLocaleDateString(lang):u[18],'pg-label'),node('h2',meaning[k]),read(k,true));
 const controls=node('div','','pg-controls');controls.append(button(j[18],()=>{index=(index+1)%deck.length;show()},'pg-secondary'),share(meaning[k]+' · '+regions.map(r=>tracks[k][r]).join(' / ')));
 panel.append(controls,store(),node('small',u[9]))};show();
}
window.addEventListener('pagehide',()=>cleanup());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='pronunciation')trainer()});
box.hidden=false;
if(mode==='pairs')match();else if(mode==='slang')dict();else if(mode==='pronunciation')trainer();else if(['word','compare'].includes(mode))cards();else start()
})();

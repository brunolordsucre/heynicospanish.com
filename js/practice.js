(() => {
  'use strict';
  const track=(name,params={})=>window.hnEvent?.(name,params);
  const el=(tag,text,cls)=>{
    const e=document.createElement(tag);
    if(text!=null)e.textContent=text;
    if(cls)e.className=cls;
    return e;
  };
  const button=(label,fn,cls)=>{
    const e=el('button',label,cls);
    e.type='button';e.addEventListener('click',fn);
    return e;
  };
  // Keep the correct index independent of display order.
  function choices(panel,answers,select) {
    const order=answers.map((_,i)=>i);
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [order[i],order[j]]=[order[j],order[i]];
    }
    const group=el('div',null,'hn-choices');
    let locked=false;
    order.forEach((i,j)=>{
      const b=button(answers[i],()=>{
        if(locked)return;
        locked=true;
        for(const other of group.children)other.setAttribute('aria-disabled','true');
        select(i,b,group);
      });
      b.dataset.letter='ABC'[j];b.dataset.option=i;
      group.append(b);
    });
    panel.append(group);
  }
  function mark(i,b,group) {
    b.dataset.state='wrong';b.dataset.letter='×';
    const correct=group.querySelector('[data-option="0"]');
    correct.dataset.state='correct';correct.dataset.letter='✓';
  }
  for(const box of document.querySelectorAll('.hn-practice')){
    const $=s=>box.querySelector(s);
    const data=JSON.parse(box.dataset.lesson);
    const {answers,voice,yes,answer,why,again}=data;
    const transcript=$('.hn-sentence'),feedback=$('.hn-feedback'),play=$('.hn-play'),reveal=$('.hn-text');
    const begin=()=>{if(!box.dataset.started){box.dataset.started='1';track('practice_start')}};
    const show=()=>{transcript.hidden=false;reveal.hidden=true};
    reveal.onclick=()=>{begin();show()};
    const synth=window.speechSynthesis;
    let current;
    const clip=data.clip?new Audio():null;
    if(clip){
      clip.preload='none';clip.src=data.clip;
      clip.onerror=show;
    }
    play.onclick=()=>{
      begin();
      if(clip){clip.currentTime=0;clip.play().catch(show);return}
      if(!synth || !window.SpeechSynthesisUtterance){show();return}
      try{
        synth.cancel();
        const msg=current=new SpeechSynthesisUtterance(transcript.textContent);
        msg.lang=voice;
        const voices=synth.getVoices().filter(v=>/^es[-_]/i.test(v.lang));
        const chosen=voices.find(v=>v.lang===voice)||voices[0];
        if(chosen){msg.voice=chosen;msg.lang=chosen.lang}
        msg.rate=0.88;
        msg.onerror=()=>{if(current===msg)show()};
        synth.speak(msg);
        setTimeout(()=>{if(current===msg&&!synth.speaking&&!synth.pending&&!msg.voice)show()},3500);
      }catch{show()}
    };
    if(!clip&&(!synth || !window.SpeechSynthesisUtterance)){play.hidden=true;show()}
    function init(){
      feedback.textContent='';
      $('.hn-actions').hidden=true;
      $('.hn-choices')?.remove();
      choices($('.hn-options'),answers,(i,b,group)=>{
        begin();show();mark(i,b,group);
        feedback.replaceChildren(el('strong',i===0?yes:answer+' — '+answers[0]),document.createTextNode(' '+why));
        $('.hn-actions').hidden=false;
        track('practice_complete',{outcome:i===0?'correct':'review'});
      });
    }
    $('.hn-retry').onclick=()=>{
      delete box.dataset.started;
      if(clip||(synth&&window.SpeechSynthesisUtterance)){reveal.hidden=false;transcript.hidden=true}
      init();(play.hidden?$('.hn-choices button'):play).focus()
    };
    init();box.hidden=false;
  }
  const labels={
    en:['Share','Link copied'],ja:['共有','リンクをコピーしました'],it:['Condividi','Link copiato'],
    fr:['Partager','Lien copié'],de:['Teilen','Link kopiert'],ar:['مشاركة','تم نسخ الرابط'],
    nl:['Delen','Link gekopieerd'],ru:['Поделиться','Ссылка скопирована'],'zh-hans':['分享','链接已复制']
  };
  const [shareLabel,copied]=labels[document.documentElement.lang.toLowerCase()]||labels.en;
  for(const group of document.querySelectorAll('.hn-actions')){
    const share=button(shareLabel,async()=>{
      const url=document.querySelector('link[rel=canonical]').href+'?utm_source=share'+(group.closest('.hn-practice')?'#practice':'');
      try{
        if(navigator.share)await navigator.share({title:document.title,url});
        else{await navigator.clipboard.writeText(url);share.textContent=copied;setTimeout(()=>share.textContent=shareLabel,2500)}
        track('share');
      }catch(err){if(err.name!=='AbortError')window.prompt(shareLabel,url)}
    },'hn-share');
    group.querySelector('button').after(share);
  }
  const quiz=document.querySelector('.hn-quiz');
  if(!quiz)return;
  const key=quiz.dataset.kind,level=key==='level',items=JSON.parse(document.querySelector('#hn-items').textContent);
  const stage=quiz.querySelector('.hn-stage'),out=quiz.querySelector('.hn-result');
  let pos=0,scores=[0,0,0],miss=[];
  function heading(text){
    const h=el('h2',text,'hn-q');h.tabIndex=-1;stage.append(h);
    h.focus({preventScroll:true});
    if(quiz.getBoundingClientRect().top<64||quiz.getBoundingClientRect().bottom>innerHeight)quiz.scrollIntoView({block:'start',behavior:'instant'});
  }
  function next(){
    stage.replaceChildren();
    if(pos===items.length)return finish();
    const bar=el('progress');bar.max=items.length;bar.value=pos+1;bar.setAttribute('aria-label','Question');
    stage.append(el('p','Question '+(pos+1)+' of '+items.length,'hn-k'),bar);
    const row=items[pos];
    heading(row[0]);
    const message=el('div',null,'hn-feedback');message.setAttribute('role','status');
    const advance=button(pos+1===items.length?'See my result':'Next question →',()=>{pos++;next()},'hn-primary');
    advance.hidden=true;
    choices(stage,row.slice(1,4),(i,b,group)=>{
      scores[i]++;
      if(level){
        mark(i,b,group);
        if(i!==0)miss.push(pos);
        message.textContent=(i===0?'Correct. ':'Answer — '+row[1]+' ')+row[4];
      }else{
        b.dataset.state='chosen';b.dataset.letter='✓';
        message.textContent='You picked “'+row[i+1]+'”.';
      }
      advance.hidden=false;
    });
    stage.append(message,advance);
  }
  function finish(){
    let title,body,url,label;
    if(level){
      const total=scores[0];
      const idx=total<5?0:total<9?1:2;
      title=total+' / '+items.length+' · '+['Start with everyday phrases','Build short conversations','Practice nuance and tone'][idx];
      body=['Try a café exchange. Order a drink, listen to the follow-up and ask for the bill.','Combine familiar phrases in a trip from the airport to your hotel. Practice asking for clarification.','Explore regional expressions in conversation. Pay attention to when an informal greeting fits.'][idx];
      url=['/guides/spanish-at-a-cafe/','/guides/travel-spanish/','/spanish-accent-quiz/'][idx];
      label=['Practice a café conversation','Try a travel dialogue','Explore regional Spanish'][idx];
    }else{
      const winners=scores.map((s,i)=>s===Math.max(...scores)?i:-1).filter(i=>i>=0);
      const countries=['Mexico','Spain','Colombia'];
      title=(winners.length===1?'Start with ':'Explore ')+winners.map(i=>countries[i]).join(' + ');
      body=winners.map(i=>['Mexico · Try “¿Qué onda?” to greet a friend.','Spain · Try “¿Os apetece salir?” with a group of friends.','Colombia · Try “¿Qué más, parce?” with a close friend.'][i]).join(' ');
      url='/learn/'+['me-late-meaning','mola-meaning','parche-meaning'][winners[0]]+'/';label='Try a local expression';
    }
    heading(title);stage.append(el('p',body));
    if(level&&miss.length){
      const review=el('details');review.append(el('summary','Review '+miss.length+' missed '+(miss.length===1?'question':'questions')));
      miss.forEach(i=>review.append(el('p',items[i][0]+' → '+items[i][1]+' '+items[i][4])));
      stage.append(review);
    }
    if(!level)stage.append(el('p','Your picks · Mexico '+scores[0]+' · Spain '+scores[1]+' · Colombia '+scores[2]));
    const link=el('a',label+' →','hn-link');link.href=url;stage.append(link);
    out.hidden=false;
    track('practice_complete',{outcome:'finished'});
  }
  function start(){out.hidden=true;pos=0;scores=[0,0,0];miss=[];track('practice_start');next()}
  quiz.querySelector('.hn-start').onclick=start;
  quiz.querySelector('.hn-retry').onclick=start;
  quiz.hidden=false;
})();

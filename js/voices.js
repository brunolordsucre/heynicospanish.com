// Play only the requested HeyNico lesson. Never substitute a device voice.
(() => {
  'use strict';
  const regions=['mx','es','co'], flags=['🇲🇽','🇪🇸','🇨🇴'];
  const pref='hn-accent';
  let selected=null, active;
  try {
    const stored=localStorage.getItem(pref);
    if(regions.includes(stored))selected=stored;
  }catch{}
  const stop=()=>{
    if(!active)return;
    const last=active;
    active=null;
    last.audio.pause();
    last.clear();
  };
  function play(url,control,fail){
    const again=active?.button===control;
    stop();
    if(again)return;
    const audio=new Audio();
    audio.preload='none';
    const accessibleName=control.getAttribute('aria-label');
    if(control.dataset.stop)control.setAttribute('aria-label',control.dataset.stop);
    function clear(){
      if(accessibleName)control.setAttribute('aria-label',accessibleName);
      control.classList.remove('is-playing');
      audio.onended=audio.onerror=null;
    }
    active={audio,button:control,clear};
    const end=error=>{
      if(active?.audio!==audio)return;
      active=null;
      clear();
      if(error)fail();
    };
    audio.onended=()=>end(false);
    audio.onerror=()=>end(true);
    control.classList.add('is-playing');
    audio.src=url;
    audio.play().catch(()=>end(true));
  }
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  const element=(tag,cls,text)=>{
    const node=document.createElement(tag);
    node.className=cls;
    if(text)node.textContent=text;
    return node;
  };
  function mount(root){
    if(root.hnPlayer)return root.hnPlayer;
    const {key,texts,region,ui,context}=JSON.parse(root.dataset.audio);
    const home=context==='home',exercise=context==='exercise';
    const heading=element('div','hn-audio-label',home?ui[4]:ui[3]);
    const controls=element('div','hn-countries');
    controls.setAttribute('role','group');controls.setAttribute('aria-label',ui[3]);
    const message=element('span','hn-issue');message.setAttribute('role','status');
    const text=exercise?root.parentElement.querySelector('.hn-sentence'):element('b','hn-audio-phrase');
    text.dir='ltr';text.setAttribute('aria-live','polite');
    let current=selected||region;
    const buttons=[];
    function sync(code){
      current=code;
      text.lang='es-'+code.toUpperCase();text.textContent=texts[code];
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.region===code)));
      message.textContent='';
    }
    function choose(code,b){
      selected=code;
      try{localStorage.setItem(pref,code)}catch{}
      for(const other of document.querySelectorAll('.hn-audio')){
        if(other.hnPlayer)other.hnPlayer.sync(code);
      }
      root.dispatchEvent(new Event('hn-listen'));
      if(home&&window.speechSynthesis?.speaking)window.speechSynthesis.cancel();
      play('/a/listen/lessons/'+code+'/'+key+'.mp3',b,()=>{
        message.textContent=ui[6];
        root.dispatchEvent(new Event('hn-transcript'));
      });
    }
    regions.forEach((code,i)=>{
      const b=element('button','hn-country hn-play');
      b.type='button';b.dataset.region=code;
      b.setAttribute('aria-label',ui[i]+' · '+ui[4]);
      b.dataset.stop=ui[7]+' · '+ui[i];
      const icon=element('span','hn-flag',flags[i]);icon.setAttribute('aria-hidden','true');
      const label=element('span','hn-country-name',ui[i]);
      const glyph=element('span','hn-speaker');glyph.setAttribute('aria-hidden','true');
      b.append(icon,label,glyph);b.addEventListener('click',()=>choose(code,b));
      buttons.push(b);controls.append(b);
    });
    root.append(heading,controls);
    if(!exercise)root.append(text);
    root.append(message);
    if(home){
      const section=root.closest('#accents');
      const tabs=section.querySelector('.acc-switch');
      const b=element('button','hn-example-play');b.type='button';
      const glyph=element('span','hn-speaker');glyph.setAttribute('aria-hidden','true');
      b.append(glyph,heading,text);
      controls.replaceWith(b);
      b.onclick=()=>choose(current,b);
      const update=()=>{
        if(current!==section.dataset.acc)stop();
        sync(section.dataset.acc);
        b.setAttribute('aria-label',ui[4]+' · '+ui[regions.indexOf(current)]+' · '+texts[current]);
      };
      tabs.addEventListener('click',e=>{
        const code=e.target.closest('button[data-acc]')?.dataset.acc;
        if(code&&e.isTrusted){selected=code;try{localStorage.setItem(pref,code)}catch{}}
      });
      tabs.addEventListener('keydown',e=>{
        if(!['ArrowLeft','ArrowRight','End','Home'].includes(e.key))return;
        selected=section.dataset.acc;
        try{localStorage.setItem(pref,selected)}catch{}
      });
      new MutationObserver(update).observe(section,{attributes:true,attributeFilter:['data-acc']});
      if(selected)tabs.querySelector('[data-acc="'+selected+'"]').click();
      document.addEventListener('click',e=>{if(e.target.closest('.say'))stop()},true);
      update();
    }else sync(current);
    root.hidden=false;
    return root.hnPlayer={ui,sync,stop,play,reset:()=>sync(current)};
  }
  window.hnVoices={mount,stop};
  document.querySelectorAll('.hn-audio').forEach(mount);
})();

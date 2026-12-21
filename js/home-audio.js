// Both homepage sections use the same saved region and single audio player.
(() => {
  'use strict';
  const {cards,topics,tracks,cta}=JSON.parse(document.getElementById('hn-lessons').textContent);
  const voices=window.hnVoices;
  const section=document.getElementById('accents'), sampler=section.querySelector('.hn-audio');
  const ui=sampler.hnPlayer.ui;
  const switches=section.querySelector('.acc-switch'), countries=[...switches.querySelectorAll('[data-acc]')];
  const grid=document.getElementById('accCards');
  const phrases=document.getElementById('phrases'), tabs=document.getElementById('tabs'), book=document.getElementById('book');
  const regionKeys=countries.map(b=>b.dataset.acc);
  let region=voices.selected||'mx', topic=0;

  function make(tag,cls,text){
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text)node.textContent=text;
    if(tag==='button')node.type='button';
    return node;
  }
  function status(parent){
    const notice=make('div','hn-play-notice');
    notice.setAttribute('role','status');
    parent.after(notice);
    return notice;
  }
  const cardNotice=status(grid.parentElement),bookNotice=status(book);
  function reset(){
    voices.stop();
    cardNotice.textContent=bookNotice.textContent='';
  }
  function sound(key,notice){
    const btn=make('button','say');
    btn.dataset.track=key;
    btn.append(make('i','hn-play-icon'));
    btn.onclick=()=>{
      cardNotice.textContent=bookNotice.textContent='';
      voices.play('/a/listen/lessons/'+region+'/'+key+'.mp3',btn,()=>{notice.textContent=ui[6]});
    };
    return btn;
  }
  function setText(btn,label){
    const word=tracks[btn.dataset.track][region];
    const country=ui[regionKeys.indexOf(region)];
    label.lang='es-'+region.toUpperCase();
    label.dir='ltr';label.textContent=word;
    btn.dataset.say=word;
    btn.dataset.stop=ui[7]+' · '+word;
    btn.setAttribute('aria-label',ui[4]+' · '+country+' · '+word);
  }
  const cardNodes=cards.map(([key,translation],i)=>{
    const card=make('article','acard'), label=make('b','word'), btn=sound(key,cardNotice);
    card.style.setProperty('--i',i);
    card.append(make('span','en',translation),label,btn);
    grid.append(card);
    return {label,btn};
  });

  // A second set of controls avoids scrolling back to the top of the page.
  const picker=make('div','hn-book-regions');
  picker.setAttribute('role','group');picker.setAttribute('aria-label',ui[3]);
  const choices=countries.map((country,i)=>{
    const btn=make('button','hn-book-region');
    const flag=country.querySelector('.fl').cloneNode(true);
    flag.setAttribute('aria-hidden','true');
    btn.append(flag,document.createTextNode(ui[i]));
    btn.onclick=()=>choose(regionKeys[i]);
    picker.append(btn);
    return btn;
  });
  tabs.before(picker);
  const buttons=topics.map(([name],i)=>{
    const btn=make('button','tab',name);
    btn.id='ptab-'+i;
    btn.setAttribute('role','tab');btn.setAttribute('aria-controls','book');
    btn.onclick=()=>showTopic(i);
    tabs.append(btn);
    return btn;
  });
  function position(){
    const country=countries[regionKeys.indexOf(region)],active=buttons[topic];
    const thumb=switches.querySelector('.thumb'),indicator=tabs.querySelector('.tab-ind');
    thumb.style.width=country.offsetWidth+'px';
    thumb.style.transform='translateX('+country.offsetLeft+'px)';
    indicator.style.width=active.offsetWidth+'px';
    indicator.style.height=active.offsetHeight+'px';
    indicator.style.transform='translate('+active.offsetLeft+'px,'+active.offsetTop+'px)';
  }
  function select(buttons,index,panel){
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-selected',String(i===index));
      b.tabIndex=i===index?0:-1;
    });
    panel.setAttribute('aria-labelledby',buttons[index].id);
  }
  function showTopic(index,soft=false){
    reset();topic=index;
    select(buttons,index,book);
    const rows=topics[index][1].map(([key,translation],i)=>{
      const line=make('div','row'),label=make('b'),btn=sound(key,bookNotice),pair=make('div');
      line.style.setProperty('--i',soft?0:i);
      setText(btn,label);
      pair.append(label,make('span',null,translation));
      line.append(btn,pair);
      return line;
    });
    const more=make('a','more',cta);
    more.href='#get';more.append(make('span',null,document.dir==='rtl'?'←':'→'));
    book.replaceChildren(...rows,more);
    position();
  }
  function choose(code,initial=false){
    reset();region=code;
    if(!initial)voices.select(code);
    section.dataset.acc=code;
    select(countries,regionKeys.indexOf(code),grid);
    choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(regionKeys[i]===code)));
    for(const {btn,label} of cardNodes){
      setText(btn,label);
      if(!initial&&!document.documentElement.classList.contains('still')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        label.classList.remove('flip');
        void label.offsetWidth;
        label.classList.add('flip');
      }
    }
    showTopic(topic,true);
  }
  function arrows(parent,items){
    parent.addEventListener('keydown',e=>{
      const i=items.indexOf(e.target);
      if(i<0)return;
      const step=getComputedStyle(parent).direction==='rtl'?-1:1;
      const keys={ArrowLeft:i-step,ArrowRight:i+step,Home:0,End:items.length-1};
      if(!Object.hasOwn(keys,e.key))return;
      e.preventDefault();
      const next=items[(keys[e.key]+items.length)%items.length];
      next.click();next.focus();
    });
  }
  countries.forEach(b=>b.addEventListener('click',()=>choose(b.dataset.acc)));
  arrows(switches,countries);arrows(tabs,buttons);
  choose(region,true);
  document.fonts.ready.then(position);
  window.addEventListener('resize',position,{passive:true});
})();

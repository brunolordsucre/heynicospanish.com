// Page selection is independent of analytics consent. A missing or pending page
// always leaves a functional standard App Store link.
(()=>{
 let pages={};
 const selector='a[href^="https://apps.apple.com/app/id6836508787"]';
 const countries={mx:'Mexico',co:'Colombia',es:'Spain'};
 const byMode={slang:'Slang',cafe:'Travel',travel:'Travel',guess:'Listening',pronunciation:'Listening',listening:'Listening',listen:'Listening'};
 const mode=document.querySelector('.pg-stage')?.dataset.mode;
 const home=!!document.querySelector('#accents,.pg-pt');
 const article=document.querySelector('article [data-product]')?.dataset.product;
 function pick(a,key){
   if(!a?.matches(selector))return;
   if(key!==undefined)a.dataset.product=key;
   const name=a.dataset.product??article??byMode[mode]??(location.pathname.includes('/guides/')?'Travel':home?countries[window.hnVoices?.selected]:null);
   const variant=pages[name],url=new URL(a.href);
   if(variant?.approved===true&&/^[0-9a-f-]{36}$/.test(variant.id))url.searchParams.set('ppid',variant.id);
   else url.searchParams.delete('ppid');
   if(window.hnCampaign)url.searchParams.set('ct',window.hnCampaign);
   if(url.href!==a.href)a.href=url.href;
 }
 window.hnStoreLink=pick;
 const refresh=()=>document.querySelectorAll(selector).forEach(a=>pick(a));
 fetch('/js/product-pages.json',{cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.ok?r.json():{}).then(data=>{pages=data||{};refresh()}).catch(()=>{});
 document.addEventListener('hn-region',refresh);
})();
(() => {
  'use strict';
  if (location.origin !== 'https://heynicospanish.com' || navigator.globalPrivacyControl ||
      navigator.doNotTrack==='1' || navigator.webdriver || new URLSearchParams(location.search).has('hn_preview')) return;
  try { if(localStorage.getItem('hn-off')==='1') return; } catch {}
  const path=new URL(document.querySelector('link[rel=canonical]').href).pathname;
  const lang=document.documentElement.lang.toLowerCase().split('-').slice(0,2).join('-').replace(/^en-.+$/,'en');
  const parts=path.split('/').filter(Boolean);
  const mode=document.querySelector('.pg-stage')?.dataset.mode;
  const kind=(['level','accent'].includes(mode)?mode:null)||document.querySelector('.hn-quiz')?.dataset.kind ||
    (document.querySelector('.hn-practice,.pg-stage')?'pilot':parts.includes('guides')?'guide':
     parts.at(-1)==='playground'?'hub':parts.at(-1)==='learn'?'hub':parts.includes('learn')?'learn':'home');
  const page=['home','hub'].includes(kind)?kind:parts.at(-1);
  const device=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?
    'ios':/Android/i.test(navigator.userAgent)?'android':/Mobile/i.test(navigator.userAgent)?'other':'desktop';
  const known=['google','bing','instagram','tiktok','youtube','facebook','share','reddit'];
  const query=new URLSearchParams(location.search);
  const utm=query.get('utm_source');
  const paid=['gclid','gbraid','wbraid','msclkid','ttclid'].some(k=>query.has(k)) ||
    /^(cpc|ppc|cpm|ads?|display|paid.*)$/i.test(query.get('utm_medium')||'');
  const ref=document.referrer?new URL(document.referrer).hostname:'';
  const day=()=>new Date().toISOString().slice(0,10);
  let source=paid?'other':known.includes(utm)?utm:!ref?'direct':ref===location.hostname?'internal':
    known.find(s=>ref.split('.').includes(s))||'other';
  try {
    if(source==='internal')source=sessionStorage.getItem('hn-source')||source;
    sessionStorage.setItem('hn-source',source);
  }catch{}
  // Preserve one aggregate campaign per social channel throughout the tab.
  const social={instagram:'Instagram',youtube:'YouTube',tiktok:'TikTok',facebook:'Facebook'};
  if(Object.hasOwn(social,source)){
    window.hnCampaign=social[source];
    for(const a of document.querySelectorAll('a[href^="https://apps.apple.com/"][href*="6836508787"]')){
      const dest=new URL(a.href);
      dest.searchParams.set('ct',social[source]);
      a.href=dest.href;
    }
  }
  const emit=(event,slot='page')=>{
    let first=0;
    // A single date per event, scoped to this browser. No persistent ID.
    try {
      if(localStorage.getItem('hn-off')==='1')return;
      const key='hn-day-'+event, date=day();
      if(localStorage.getItem(key)!==date){localStorage.setItem(key,date);first=1}
    }catch{}
    const body=[event,lang,kind,device,source,slot,page,first].join('|');
    fetch('https://heynico-counts.brunolordsucre.workers.dev/v1',{
      method:'POST',body,credentials:'omit',referrerPolicy:'no-referrer',keepalive:true
    }).catch(()=>{});
  };
  window.hnEvent=name=>{
    if(['practice_start','practice_complete','share'].includes(name))emit(name,kind==='pilot'?'exercise':'page');
  };
  const click=e=>{
    const a=e.target.closest?.('a[href^="https://apps.apple.com/"]');
    if(!a||!a.href.includes('6836508787'))return;
    const slot=a.closest('footer')?'footer':a.closest('nav')?'nav':a.closest('.app-strip')?'strip':
      a.closest('.hn-result')?'result':a.closest('.hn-practice,.pg-stage')?'exercise':a.closest('.hero')?'hero':'body';
    emit('app_store_click',slot);
  };
  document.addEventListener('click',click,true);
  document.addEventListener('auxclick',e=>{if(e.button===1)click(e)},true);
  if(document.prerendering)document.addEventListener('prerenderingchange',()=>emit('view'),{once:true});
  else emit('view');
})();

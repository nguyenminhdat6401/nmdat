(() => {
  'use strict';
  const root=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const motionButton=document.querySelector('.motion-toggle');
  const body=document.querySelector('.article-body');
  const headings=body?[...body.querySelectorAll(':scope > h2[id]')]:[];
  const tocLinks=[...document.querySelectorAll('.toc a')];
  const readStatus=document.querySelector('.read-status');
  let paused=false,queued=false;
  try{paused=localStorage.getItem('nmdat-pause-motion')==='true';}catch(_){}
  const enabled=()=>!paused&&!reduced.matches;
  const clamp=n=>Math.max(0,Math.min(1,n));
  if(window.lucide)window.lucide.createIcons();
  let observer;
  const reveals=[...document.querySelectorAll('.reveal')];
  reveals.forEach(el=>{
    if(el.matches('.archive-entry'))el.setAttribute('data-reveal','image');
    else if(el.matches('.article-graphic'))el.setAttribute('data-reveal','zoom');
  });
  if('IntersectionObserver' in window){
    observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting)entry.target.classList.add('in-view');
      else if(entry.boundingClientRect.top>=innerHeight&&!entry.target.contains(document.activeElement))entry.target.classList.remove('in-view');
    }),{threshold:0,rootMargin:'0px 0px -24px 0px'});
    reveals.forEach(el=>observer.observe(el));
  }
  function configureMotion(){
    const on=enabled();
    root.classList.toggle('motion-on',on&&!!observer);
    root.classList.toggle('paused',!on);
    motionButton.setAttribute('aria-pressed',String(!on));
    motionButton.setAttribute('aria-label',on?'Tạm dừng chuyển động':'Bật chuyển động');
    motionButton.querySelector('span').textContent=on?'Ⅱ':'▷';
  }
  motionButton.addEventListener('click',()=>{
    if(reduced.matches){motionButton.setAttribute('aria-label','Chuyển động đã tắt theo cài đặt thiết bị');return;}
    paused=!paused;try{localStorage.setItem('nmdat-pause-motion',String(paused));}catch(_){}
    configureMotion();
  });
  reduced.addEventListener('change',configureMotion);
  document.addEventListener('focusin',event=>{const el=event.target.closest('.reveal');if(el)el.classList.add('in-view');});

  function update(){
    queued=false;
    let progress;
    if(body){
      const rect=body.getBoundingClientRect();
      const distance=Math.max(1,rect.height-innerHeight*.65);
      progress=clamp((innerHeight*.2-rect.top)/distance);
      if(readStatus)readStatus.textContent='ĐÃ ĐỌC '+Math.round(progress*100)+'%';
      let active=headings[0];
      headings.forEach(h=>{if(h.getBoundingClientRect().top<=innerHeight*.3)active=h;});
      tocLinks.forEach(a=>{if(active&&a.hash==='#'+active.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
    }else progress=clamp(scrollY/Math.max(1,root.scrollHeight-innerHeight));
    root.style.setProperty('--progress',String(progress));
  }
  function queueUpdate(){if(!queued){queued=true;requestAnimationFrame(update);}}
  addEventListener('scroll',queueUpdate,{passive:true});addEventListener('resize',queueUpdate,{passive:true});
  tocLinks.forEach(link=>link.addEventListener('click',()=>{
    const target=document.getElementById(link.hash.slice(1));
    if(target){target.classList.add('in-view');target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}
    const details=link.closest('.mobile-toc');if(details)details.open=false;
  }));
  document.querySelectorAll('[data-back-top]').forEach(button=>button.addEventListener('click',()=>{
    document.getElementById('article-top').scrollIntoView({behavior:enabled()?'smooth':'instant'});
  }));
  const copyButton=document.querySelector('.copy-link');
  if(copyButton)copyButton.addEventListener('click',async()=>{
    const status=document.querySelector('.copy-status');
    try{
      const url=new URL(location.href);url.hash='';
      if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');
      await navigator.clipboard.writeText(url.href);status.textContent='Đã sao chép liên kết.';
    }catch(_){status.textContent='Bạn có thể sao chép địa chỉ trên thanh trình duyệt.';}
  });

  const filters=[...document.querySelectorAll('[data-filter]')];
  const cards=[...document.querySelectorAll('.archive-entry')];
  function filterArticles(category){
    filters.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.filter===category)));
    let count=0;
    cards.forEach(card=>{
      const visible=category==='all'||card.dataset.category===category;
      card.hidden=!visible;
      card.classList.toggle('is-featured',visible&&count===0);
      if(visible){card.classList.add('in-view');count++;}
    });
    const status=document.querySelector('.filter-status');if(status)status.textContent=String(count).padStart(2,'0')+' BÀI VIẾT';
    queueUpdate();
  }
  filters.forEach(button=>button.addEventListener('click',()=>filterArticles(button.dataset.filter)));
  // Establish the featured layout before enabling scroll reveals.
  if(cards.length){cards[0].classList.add('is-featured');}
  root.classList.add('js');configureMotion();update();
  if(document.fonts?.ready)document.fonts.ready.then(queueUpdate);
  addEventListener('load',()=>{if(window.lucide)window.lucide.createIcons();queueUpdate();},{once:true});
})();

/* Native scrolling; no scroll interception or animation dependencies. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pinViewport = matchMedia('(min-width:1100px) and (min-height:850px)');
  const header = document.querySelector('.site-header');
  const hero = document.querySelector('.hero-story');
  const cube = document.querySelector('.data-cube');
  const sculpture = document.querySelector('.data-sculpture');
  const sculptureAnchor = document.querySelector('.sculpture-anchor');
  const heroStage = document.querySelector('.hero-stage');
  const aboutDock = document.querySelector('.about-seal');
  const toolbox = document.getElementById('tech-stack');
  const toolboxCopy = document.querySelector('.toolbox-heading p');
  let sculpturePath = null;
  const firstLine = document.querySelector('.line-one');
  const secondLine = document.querySelector('.line-two');
  const motionButton = document.querySelector('.motion-toggle');
  const menuButton = document.querySelector('.menu-toggle');
  const menu = document.getElementById('mobile-menu');
  const work = document.getElementById('projects');
  const journal = document.getElementById('blog');
  const contact = document.getElementById('contact');
  const railWindow = document.querySelector('.rail-window');
  const rail = document.querySelector('.project-rail');
  const panels = [...document.querySelectorAll('.project-panel')];
  const prev = document.querySelector('.rail-prev');
  const next = document.querySelector('.rail-next');
  const counter = document.querySelector('.rail-counter');
  const sections = [...document.querySelectorAll('main > section[id]')];
  const navLinks = [...document.querySelectorAll('.site-header nav a')];
  // Each content type has its own entrance; the text stays intact and selectable.
  const revealGroups = [
    ['.chapter-label', 'line'], ['.display.reveal', 'title'],
    ['.capabilities > article', 'tilt'], ['.journal-entry', 'image'],
    ['.cert-row', 'row'], ['.experience-content li', 'slide'],
    ['.profile-facts', 'zoom'], ['.project-art', 'zoom'],
    ['.project-copy', 'rise'], ['.contact-bottom', 'rise']
  ];
  revealGroups.forEach(([selector, type]) => document.querySelectorAll(selector).forEach(el => {
    el.classList.add('reveal'); el.setAttribute('data-reveal', type);
  }));
  const reveals = [...document.querySelectorAll('.reveal')];
  let manuallyPaused = false;
  try { manuallyPaused = localStorage.getItem('nmdat-pause-motion') === 'true'; } catch (_) { /* Storage may be unavailable for local files. */ }
  let pinned = false, travel = 0, currentIndex = -1, pending = false;
  let pointerX = 0, pointerY = 0;
  let lastScrollY = scrollY, scrollLean = 0;
  const clamp = (value, min=0, max=1) => Math.min(max, Math.max(min, value));
  const motionEnabled = () => !reduced.matches && !manuallyPaused;

  function toggleMenu(open, restoreFocus = true) {
    menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
    if (open) menu.querySelector('a').focus({preventScroll:true});
    else if (restoreFocus) menuButton.focus({preventScroll:true});
  }
  menuButton.addEventListener('click', () => toggleMenu(menu.hidden));
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => toggleMenu(false, false)));
  document.addEventListener('keydown', event => {
    if (menu.hidden) return;
    if (event.key === 'Escape') { toggleMenu(false); return; }
    if (event.key !== 'Tab') return;
    const items = [menuButton, ...menu.querySelectorAll('a')];
    const first=items[0], last=items[items.length-1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  matchMedia('(min-width:768px)').addEventListener('change', event => {
    if (event.matches && !menu.hidden) toggleMenu(false, false);
  });

  let observer;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
        } else if (entry.boundingClientRect.top >= innerHeight && !entry.target.contains(document.activeElement)) {
          // Replay only after the content has moved fully below the viewport.
          entry.target.classList.remove('in-view');
        }
      });
    }, {threshold:0.06, rootMargin:'0px 0px -5% 0px'});
    reveals.forEach(el => observer.observe(el));
    ['.capabilities > article', '.cert-row', '.journal-entry', '.experience-content li'].forEach(selector => {
      document.querySelectorAll(selector).forEach((el,i) => el.style.setProperty('--delay', ((i%3)*85)+'ms'));
    });
  }


  const mix = (a,b,t) => a+(b-a)*t;
  const ease = t => t*t*(3-2*t);

  function measureSculpture() {
    if (!sculpture.classList.contains('sculpture-flight')) { sculpturePath=null; return; }
    const anchor=sculptureAnchor.getBoundingClientRect();
    const stage=heroStage.getBoundingClientRect();
    const heroBox=hero.getBoundingClientRect();
    const dock=aboutDock.getBoundingClientRect();
    const tools=toolbox.getBoundingClientRect();
    const copy=toolboxCopy.getBoundingClientRect();
    const small=innerWidth<768;
    const departure=Math.max(0,heroBox.bottom+scrollY-innerHeight*1.05);
    const arrival=Math.max(departure+innerHeight*.6,dock.top+scrollY+dock.height/2-innerHeight*.65);
    const toolStart=Math.max(arrival+innerHeight*.15,tools.top+scrollY-innerHeight*.85);
    const toolEnd=Math.max(toolStart+innerHeight*.65,tools.top+scrollY-innerHeight*.15);
    sculpturePath={
      startX:anchor.left+anchor.width/2,
      startY:anchor.top+anchor.height/2-stage.top,
      aboutX:dock.left+dock.width/2,
      aboutY:innerHeight*(small?.38:.65),
      toolX:small?innerWidth-anchor.width*.3-18:copy.left+copy.width/2,
      toolY:innerHeight*(small?.23:.29),
      aboutScale:small?.35:.47, toolScale:small?.3:.45,
      departure,arrival,toolStart,toolEnd,
      end:work.getBoundingClientRect().top+scrollY
    };
  }

  function updateSculpture(y,heroProgress) {
    if (!sculpturePath || !motionEnabled()) return heroProgress;
    const path=sculpturePath;
    const aboutProgress=clamp((y-path.departure)/(path.arrival-path.departure));
    const toolProgress=clamp((y-path.toolStart)/(path.toolEnd-path.toolStart));
    const toAbout=ease(aboutProgress);
    const toTools=ease(toolProgress);
    const projectTop=work.getBoundingClientRect().top;
    const fade=ease(clamp((innerHeight*.82-projectTop)/(innerHeight*.55)));
    // Read these positions live: expanding credentials above can move the journal.
    const journalBox=journal.getBoundingClientRect();
    const contactBox=contact.getBoundingClientRect();
    const returnAmount=ease(clamp((innerHeight*.85-journalBox.top)/(innerHeight*.5)));
    const lateProgress=clamp((innerHeight*.35-journalBox.top)/Math.max(1,journalBox.height+contactBox.height-innerHeight*.5));
    const small=innerWidth<768;
    const phase=lateProgress*Math.PI*2;
    // A wide orbit on desktop; a restrained edge path on smaller screens.
    const returnX=small?innerWidth*(.79+Math.sin(phase)*.065):innerWidth*(.5+Math.cos(phase)*.36);
    const returnY=Math.max(130,innerHeight*(.26+Math.sin(phase*.5)*(small?.3:.4)));
    const arc=-Math.sin(aboutProgress*Math.PI)*innerHeight*.12+Math.sin(toolProgress*Math.PI)*innerHeight*.09;
    const x=mix(mix(mix(path.startX,path.aboutX,toAbout),path.toolX,toTools),returnX,returnAmount);
    const py=mix(mix(mix(path.startY,path.aboutY,toAbout),path.toolY,toTools)+arc,returnY,returnAmount);
    const earlyScale=mix(mix(1,path.aboutScale,toAbout),path.toolScale,toTools)*(1-fade*.45);
    const returnScale=(small?.27:.35)+Math.sin(phase*.5)*(small?.025:.075);
    const scale=mix(earlyScale,returnScale,returnAmount);
    const opacity=Math.max(1-fade,returnAmount);
    const margin=small?48:72;
    const px=clamp(x+pointerX*(small?0:1.6),margin,innerWidth-margin);
    const floatY=clamp(py+pointerY*(small?0:1.3),110,innerHeight-90);
    sculpture.style.transform='translate3d('+px+'px,'+floatY+'px,0) translate(-50%,-50%) scale('+scale+')';
    sculpture.style.opacity=String(opacity);
    sculpture.style.visibility=opacity<=.001?'hidden':'visible';
    return heroProgress+clamp((y-path.departure)/Math.max(1,path.end-path.departure))*1.8+lateProgress*2.2;
  }

  function configureSculpture(on) {
    if(on) {
      sculpture.classList.add('sculpture-flight');
      document.body.appendChild(sculpture);
    } else {
      sculpture.classList.remove('sculpture-flight');
      sculpture.style.transform=''; sculpture.style.opacity=''; sculpture.style.visibility='';
      sculptureAnchor.insertAdjacentElement('afterend',sculpture);
    }
    root.classList.toggle('has-sculpture-flight',on);
  }

  function setCounter(index) {
    const safe=clamp(index,0,panels.length-1);
    if (safe === currentIndex) return;
    currentIndex=safe;
    counter.textContent=`${String(safe+1).padStart(2,'0')} / ${String(panels.length).padStart(2,'0')}`;
    prev.disabled=safe===0;
    next.disabled=safe===panels.length-1;
  }

  function measureRail() {
    const wasPinned=pinned;
    pinned=pinViewport.matches && motionEnabled();
    work.classList.toggle('rail-pinned',pinned);
    rail.style.transform='';
    if (pinned) {
      railWindow.scrollLeft=0;
      travel=Math.max(0,rail.scrollWidth-railWindow.clientWidth);
      work.style.setProperty('--rail-height',`${Math.ceil(travel+innerHeight)}px`);
    } else {
      work.style.removeProperty('--rail-height');
      travel=0;
      if(wasPinned && work.getBoundingClientRect().top<0 && work.getBoundingClientRect().bottom<0) {
        // Keep the reading position inside the chapter when disabling the pinned sequence.
        work.scrollIntoView({behavior:'instant',block:'start'});
      }
    }
    measureSculpture();
    update();
  }

  function update() {
    pending=false;
    const y=scrollY;
    scrollLean=mix(scrollLean,clamp((y-lastScrollY)/70,-1,1)*12,.4);
    lastScrollY=y;
    const pageHeight=Math.max(1,root.scrollHeight-innerHeight);
    root.style.setProperty('--progress',String(clamp(y/pageHeight)));
    header.classList.toggle('scrolled',y>40 || !menu.hidden);
    const heroRect=hero.getBoundingClientRect();
    const isWide=innerWidth>=1000 && innerHeight>=760;
    const progress=clamp(-heroRect.top/Math.max(1,isWide?heroRect.height-innerHeight:heroRect.height));
    const rotationProgress=updateSculpture(y,progress);
    if (motionEnabled()) {
      firstLine.style.transform=`translateX(${-progress*(isWide?innerWidth*.15:0)}px)`;
      secondLine.style.transform=`translateX(${progress*(isWide?innerWidth*.12:0)}px)`;
      cube.style.transform=`rotateX(${-18+rotationProgress*58+pointerY+Math.sin(rotationProgress*2.4)*12}deg) rotateY(${-28+rotationProgress*195+pointerX}deg) rotateZ(${12-rotationProgress*22+pointerX*.4+scrollLean}deg)`;
    } else {
      firstLine.style.transform=''; secondLine.style.transform=''; cube.style.transform='';
    }
    if(pinned) {
      const offset=clamp(-work.getBoundingClientRect().top,0,travel);
      rail.style.transform=`translate3d(${-offset}px,0,0)`;
      const index=travel>0?Math.round(offset/travel*(panels.length-1)):0;
      setCounter(index);
    } else {
      const end=Math.max(0,railWindow.scrollWidth-railWindow.clientWidth);
      const index=end>0?Math.round(railWindow.scrollLeft/end*(panels.length-1)):0;
      setCounter(index);
    }
    let active=sections[0];
    for(const section of sections) if(section.getBoundingClientRect().top<innerHeight*.4) active=section;
    navLinks.forEach(link => {
      if(link.hash===`#${active.id}`)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  function queueUpdate() { if(!pending){pending=true;requestAnimationFrame(update);} }
  addEventListener('scroll',queueUpdate,{passive:true});
  railWindow.addEventListener('scroll',queueUpdate,{passive:true});
  let resizeTimer;
  addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(measureRail,120);},{passive:true});
  pinViewport.addEventListener('change',measureRail);
  if(matchMedia('(hover:hover) and (pointer:fine)').matches) {
    document.addEventListener('pointermove',event=>{
      if(!motionEnabled()||!menu.hidden)return;
      pointerX=(event.clientX/innerWidth-.5)*12;
      pointerY=(event.clientY/innerHeight-.5)*-9;
      queueUpdate();
    },{passive:true});
    document.addEventListener('pointerleave',()=>{pointerX=0;pointerY=0;queueUpdate();});
  }
  function goToProject(index) {
    index=clamp(index,0,panels.length-1);
    const distance=pinned?travel:Math.max(0,railWindow.scrollWidth-railWindow.clientWidth);
    const destination=distance*index/Math.max(1,panels.length-1);
    const behavior=motionEnabled()?'smooth':'instant';
    if(pinned) {
      const top=work.getBoundingClientRect().top+scrollY;
      scrollTo({top:top+destination,behavior});
    } else {
      railWindow.scrollTo({left:destination,behavior});
    }
  }
  prev.addEventListener('click',()=>goToProject(currentIndex-1));
  next.addEventListener('click',()=>goToProject(currentIndex+1));
  railWindow.addEventListener('keydown',event=>{
    if(event.target!==railWindow)return;
    if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
      event.preventDefault();
      if(event.key==='Home')goToProject(0);
      else if(event.key==='End')goToProject(panels.length-1);
      else goToProject(currentIndex+(event.key==='ArrowRight'?1:-1));
    }
  });
  // Anchor navigation stays native, preserving URL hashes and browser history.
  document.querySelectorAll('a[href^="#"]').forEach(link=>link.addEventListener('click',()=>{
    const target=document.getElementById(link.hash.slice(1));
    if(!target)return;
    if(target.id!=='home') {
      target.setAttribute('tabindex','-1');
      target.focus({preventScroll:true});
    }
  }));
  function configureMotion() {
    const on=motionEnabled();
    root.classList.toggle('motion-on',on && !!observer);
    root.classList.toggle('paused',!on);
    motionButton.setAttribute('aria-pressed',String(!on));
    motionButton.setAttribute('aria-label',on?'Tạm dừng chuyển động':'Bật chuyển động');
    motionButton.title=on?'Tạm dừng chuyển động':'Bật chuyển động';
    motionButton.querySelector('span').textContent=on?'Ⅱ':'▷';
    configureSculpture(on);
    measureRail();
  }
  motionButton.addEventListener('click',()=>{
    if(reduced.matches) {
      // Respect the system preference; the button explains why motion stays off.
      motionButton.title='Chuyển động đang tắt theo cài đặt Giảm chuyển động của thiết bị';
      motionButton.setAttribute('aria-label',motionButton.title);
      return;
    }
    manuallyPaused=!manuallyPaused;
    try{localStorage.setItem('nmdat-pause-motion',String(manuallyPaused));}catch(_){}
    configureMotion();
  });
  reduced.addEventListener('change',configureMotion);
  document.addEventListener('focusin',event=>{
    const reveal=event.target.closest('.reveal');
    if(reveal)reveal.classList.add('in-view');
  });
  root.classList.add('js');
  configureMotion();
  if(document.fonts && document.fonts.ready)document.fonts.ready.then(measureRail);
  addEventListener('load',measureRail,{once:true});
})();

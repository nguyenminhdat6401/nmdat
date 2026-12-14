(() => {
  'use strict';
  const root=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const motion=()=>!reduced.matches&&!root.classList.contains('paused');
  const controllers=[];
  document.querySelectorAll('.credential-card').forEach(card=>{
    const summary=card.querySelector('summary');
    const detail=card.querySelector('.credential-detail');
    let animation=null,desired=card.open,revision=0;
    function settle(){
      revision++;
      if(animation){animation.cancel();animation=null;}
      card.open=desired;
    }
    function setOpen(open){
      const start=card.getBoundingClientRect().height;
      desired=open;
      const current=++revision;
      if(animation){animation.cancel();animation=null;}
      if(!motion()||typeof card.animate!=='function'){card.open=desired;return;}
      card.open=true;
      const end=summary.offsetHeight+(desired?detail.offsetHeight:0)+2;
      animation=card.animate([{height:start+'px'},{height:end+'px'}],{
        duration:desired?440:320,easing:'cubic-bezier(.16,1,.3,1)'
      });
      animation.onfinish=()=>{
        if(current!==revision)return;
        card.open=desired;
        animation=null;
      };
    }
    summary.addEventListener('click',event=>{event.preventDefault();setOpen(!desired);});
    card.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&desired){event.preventDefault();summary.focus({preventScroll:true});setOpen(false);}
    });
    // Browser search can open a details element without clicking its summary.
    card.addEventListener('toggle',()=>{if(!animation)desired=card.open;});
    controllers.push({settle});
    const copy=card.querySelector('.credential-copy');
    const label=copy.querySelector('span');
    const feedback=card.querySelector('.credential-feedback');
    let restoreTimer;
    copy.addEventListener('click',async()=>{
      const id=copy.dataset.credentialId;
      let copied=false;
      try{
        if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(id);copied=true;}
      }catch(_){/* A local preview may not expose the clipboard API. */}
      if(!copied){
        const input=document.createElement('textarea');
        input.value=id;input.setAttribute('readonly','');input.style.cssText='position:fixed;left:-9999px;top:0;';
        document.body.appendChild(input);
        try{input.select();copied=document.execCommand('copy');}catch(_){}
        input.remove();copy.focus({preventScroll:true});
      }
      clearTimeout(restoreTimer);
      copy.classList.toggle('is-copied',copied);
      label.textContent=copied?'Đã sao chép':'Thử lại';
      feedback.textContent=copied?'Đã sao chép mã chứng chỉ.':'Chưa sao chép được. Bạn có thể chọn mã phía trên.';
      restoreTimer=setTimeout(()=>{copy.classList.remove('is-copied');label.textContent='Sao chép mã';},2200);
    });
  });
  function syncMotion(){if(!motion())controllers.forEach(controller=>controller.settle());}
  reduced.addEventListener('change',syncMotion);
  if('MutationObserver' in window)new MutationObserver(syncMotion).observe(root,{attributes:true,attributeFilter:['class']});
})();

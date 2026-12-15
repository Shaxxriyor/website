
/* Inspera-style bottom bar: clock, volume popup, Exit. */
var CDIBar=(function(){
  function $(id){return document.getElementById(id);}
  function pad(n){return (n<10?'0':'')+n;}
  function tickClock(){var d=new Date(),c=$('ins-clock');if(c)c.textContent=pad(d.getHours())+':'+pad(d.getMinutes());}
  tickClock();setInterval(tickClock,10000);

  function audio(){return $('exam-audio');}
  function vol(){var a=audio();return a?a.volume:1;}
  function paint(v){
    var f=$('ins-vol-fill'),k=$('ins-vol-knob'),t=$('ins-vol-track'),b=$('ins-vol-btn');
    if(f)f.style.height=(v*100)+'%';
    if(k)k.style.bottom=(v*100)+'%';
    if(t)t.setAttribute('aria-valuenow',Math.round(v*100));
    if(b)b.classList.toggle('muted',v<=0.001);
  }
  function setV(v){
    v=Math.max(0,Math.min(1,Math.round(v*20)/20));
    try{ExamApp.setVolume(v);}catch(e){var a=audio();if(a)a.volume=v;}
    ['vol-slider','menu-vol-slider'].forEach(function(id){var el=$(id);if(el)el.value=v;});
    paint(v);
  }
  function fromPointer(e){var r=$('ins-vol-track').getBoundingClientRect();setV(1-(e.clientY-r.top)/r.height);}
  var dragging=false;
  document.addEventListener('DOMContentLoaded',init);if(document.readyState!=='loading')init();
  var inited=false;
  function init(){
    if(inited)return;inited=true;
    var t=$('ins-vol-track');if(!t)return;
    t.addEventListener('pointerdown',function(e){dragging=true;t.setPointerCapture(e.pointerId);fromPointer(e);e.preventDefault();});
    t.addEventListener('pointermove',function(e){if(dragging)fromPointer(e);});
    t.addEventListener('pointerup',function(){dragging=false;});
    t.addEventListener('keydown',function(e){
      if(e.key==='ArrowUp'||e.key==='ArrowRight'){setV(vol()+.1);e.preventDefault();}
      else if(e.key==='ArrowDown'||e.key==='ArrowLeft'){setV(vol()-.1);e.preventDefault();}
      else if(e.key==='Home'){setV(0);e.preventDefault();}else if(e.key==='End'){setV(1);e.preventDefault();}
      else if(e.key==='Escape'){closeVol(true);}
    });
    var a=audio();if(a)a.addEventListener('volumechange',function(){paint(a.volume);});
    paint(vol());
  }
  function closeVol(focusBtn){var p=$('ins-vol-pop'),b=$('ins-vol-btn');if(p)p.classList.remove('open');if(b){b.setAttribute('aria-expanded','false');if(focusBtn)b.focus();}}
  function toggleVol(e){
    if(e)e.stopPropagation();
    var p=$('ins-vol-pop'),b=$('ins-vol-btn');if(!p)return;
    var open=!p.classList.contains('open');
    p.classList.toggle('open',open);b.setAttribute('aria-expanded',open?'true':'false');
    if(open){paint(vol());setTimeout(function(){$('ins-vol-track').focus();},20);}
  }
  document.addEventListener('click',function(e){var w=$('ins-vol-wrap');if(w&&!w.contains(e.target))closeVol(false);});

  function exit(){
    if(document.body.classList.contains('review-mode')){try{ExamApp.backToResults();}catch(e){}return;}
    if(!confirm('Exit the test?\n\nYour answers will be submitted and marked.'))return;
    try{ExamApp.finishExam();}catch(e){}
  }
  return {toggleVol:toggleVol,exit:exit};
})();

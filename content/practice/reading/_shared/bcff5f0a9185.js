
/* ── Options / Messages: the official full-screen pages ──────────────────
   The real player has no dropdown. The hamburger opens a white Options page
   whose only rows are "Go to submission page" (red), Contrast and Text size;
   the last two push sub-pages with a back arrow. These are globals because the
   markup calls them inline, and they delegate to ExamApp for the real work. */
function exOpenSheet(which){
  var ids={options:'ex-options',messages:'ex-messages'};
  exCloseSheet();
  var el=document.getElementById(ids[which]);
  if(!el) return;
  if(which==='options') exOptionsPage('root');
  el.classList.add('is-open');
}
function exCloseSheet(){
  var l=document.querySelectorAll('#stage-reading .ex-sheet.is-open');
  for(var i=0;i<l.length;i++) l[i].classList.remove('is-open');
}
var EX_PAGE_TITLES={root:'Options',contrast:'Contrast',text:'Text size'};
function exOptionsPage(page){
  var sheet=document.getElementById('ex-options');
  if(!sheet) return;
  sheet.classList.toggle('is-sub', page!=='root');
  sheet.querySelectorAll('.ex-opt-page').forEach(function(pg){
    pg.classList.toggle('is-on', pg.getAttribute('data-page')===page);
  });
  // on a sub-page the heading becomes that page's name; the back button keeps
  // reading "Options", exactly as the official player does
  var h=sheet.querySelector('.ex-sheet-title');
  if(h) h.textContent = EX_PAGE_TITLES[page] || 'Options';
}
function exGoSubmission(){
  exCloseSheet();
  // the same action the ✓ deliver button performs
  try{ ExamApp.confirmSubmit(document.getElementById('sub-btn')); }catch(e){}
}
/* Contrast maps onto the three themes the file already ships. */
var EX_CONTRAST_THEME={bw:'light',wb:'dark',yb:'sepia'};
function setContrast(v){
  try{ ExamApp.setTheme(EX_CONTRAST_THEME[v]||'light'); }catch(e){}
  exMarkOption('.ex-contrast-opt', v);
}
function setTextSize(v){
  try{ ExamApp.zoomText(v); }catch(e){}
  exMarkOption('.ex-text-opt', v);
}
function exMarkOption(sel, v){
  document.querySelectorAll('#stage-reading '+sel).forEach(function(b){
    b.classList.toggle('is-on', b.getAttribute('data-val')===v);
  });
}
/* the hamburger button */
function toggleMenu(){
  var el=document.getElementById('ex-options');
  if(!el) return;
  if(el.classList.contains('is-open')) exCloseSheet(); else exOpenSheet('options');
}
document.addEventListener('keydown',function(e){
  if(e.key==='Escape') exCloseSheet();
});

// ── WiFi status ──
function updateWifiStatus(){
  var on=navigator.onLine;
  var btn=document.getElementById('wifi-btn');
  if(!btn) return;
  btn.classList.toggle('is-offline',!on);
  btn.title=on?'Connected':'No internet connection';
}
window.addEventListener('online',updateWifiStatus);
window.addEventListener('offline',updateWifiStatus);
updateWifiStatus();

// ── Notification popup (superseded by the Messages page; kept as a no-op so
//    any older inline handler cannot throw) ──
function toggleNotifPopup(e){ if(e&&e.stopPropagation) e.stopPropagation(); exOpenSheet('messages'); }

// ── Candidate name in header ──
function updateHeaderName(name){
  var el=document.getElementById('ttid-name');
  if(el&&name) el.textContent=name;
}

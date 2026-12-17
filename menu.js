const burger=document.querySelector('#burger'),panel=document.querySelector('#panel');
burger.onclick=()=>{panel.showModal();burger.setAttribute('aria-expanded','true')};
panel.onclose=()=>{burger.setAttribute('aria-expanded','false');panel.querySelectorAll('details').forEach(d=>d.open=false)};
document.querySelector('#closeNav').onclick=()=>panel.close();
// Let the browser follow page links while the tapped element is still visible.
panel.onclick=e=>{
  const link=e.target.closest('a[href]')
  if(link){
    if(link.hash && link.pathname===location.pathname || link.protocol!==location.protocol) panel.close()
    return
  }
  if(e.target===panel && e.clientX<panel.getBoundingClientRect().left)panel.close()
}
window.addEventListener('pageshow',e=>{if(e.persisted && panel.open)panel.close()})
const boxes=document.querySelectorAll('.siteHeader .nav details');
document.addEventListener('click',e=>boxes.forEach(d=>{if(!d.contains(e.target))d.open=false}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')boxes.forEach(d=>d.open=false)});
document.addEventListener('focusin',e=>boxes.forEach(d=>{if(!d.contains(e.target))d.open=false}));
matchMedia('(min-width:1141px)').onchange=e=>{if(e.matches)panel.close()};

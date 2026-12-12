(()=>{
const $=id=>document.getElementById(id),film=$('film')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let inView=false
function syncFilm(){
 if(!inView||document.hidden||motion.matches||navigator.connection?.saveData){film.pause();return}
 film.muted=true
 film.play().catch(()=>{})
}
if('IntersectionObserver' in window){
 new IntersectionObserver(([entry])=>{inView=entry.isIntersecting&&entry.intersectionRatio>=.15;syncFilm()},{threshold:[0,.15]}).observe(film)
}else{inView=true;syncFilm()}
document.addEventListener('visibilitychange',syncFilm)
motion.addEventListener?.('change',syncFilm)
const field=$('fCity')
const nativeSMS=[...document.querySelectorAll('a[href^="sms:"]:not(#sendBtn)')]
nativeSMS.forEach(a=>{
 const fallback=a.getAttribute('href')
 function compose(){
  if(a.closest('.cityMore'))return
  const model=document.querySelector('[name=vehicle]:checked')?.value||''
  const year=$('fYear').value.trim()
  const symptoms=[...document.querySelectorAll('[name=symptom]:checked')].map(e=>e.value)
  if(!model&&!year&&!field.value.trim()&&!symptoms.length){a.href=fallback+'%0ARef%3A%20'+window.quoteRef;return}
  a.href=fallback.split('?')[0]+'?&body='+encodeURIComponent(window.quoteBody({year,model,city:field.value,symptoms}))
 }
 if(a.closest('.cityMore'))a.href=fallback+'%0ARef%3A%20'+window.quoteRef
 else{compose();a.addEventListener('click',compose);$('leadForm').addEventListener('input',compose)}
})
})()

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
const place=$('place'), lookup=$('areaNames')
if (place && lookup) {
 const areas=JSON.parse(lookup.textContent)
 const baseTown=place.dataset.town, baseSource=place.dataset.via
 const storageKey='gofix.serviceArea.v1'
 function match(value) {
   const key=String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
     .toLowerCase().replace(/[+\s-]+/g,' ').trim()
   return Object.hasOwn(areas,key) ? areas[key] : ''
 }
 function show(town) {
   place.dataset.town=town || baseTown
   place.dataset.via=town ? 'selected' : baseSource
   place.textContent=place.dataset.town ? place.dataset.town+', CA' : 'Southern California'
 }
 function updateArea(){
   const town=match(field.value)
   show(town)
   try {
     if (town) sessionStorage.setItem(storageKey,town)
     else sessionStorage.removeItem(storageKey)
   } catch {}
 }
 function restoreArea(){
   let saved=''
   try { saved=match(sessionStorage.getItem(storageKey)) } catch {}
   show(match(field.value) || (baseTown ? '' : saved))
 }
 field.addEventListener('input',updateArea)
 field.addEventListener('change',updateArea)
 window.addEventListener('pageshow',restoreArea)
 restoreArea()
}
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

(() => {
  const $ = selector => document.querySelector(selector)
  const form = $('#leadForm'), model = $('#model'), year = $('#fYear'), city = $('#fCity')
  const message = $('#message'), longer = $('#longer'), status = $('#status')
  const requestedArea = new URLSearchParams(location.search).get('service')
  const areasBySlug = {westminster:'Westminster',hawthorne:'Hawthorne',la:'Los Angeles'}
  if (location.pathname==='/' && !city.value && Object.hasOwn(areasBySlug, requestedArea)) city.value=areasBySlug[requestedArea]
  const other = () => form.elements.vehicle.value === 'Other Toyota/Lexus Hybrid'
  function update() {
    $('#other').hidden = !other()
    const name = other() ? model.value.trim() : form.elements.vehicle.value
    const car = form.querySelector('input[name="vehicle"]:checked')
    const quote = $('#estimate')
    const inRange = car?.dataset.price && +year.value >= +car.dataset.first && +year.value <= +car.dataset.last
    quote.hidden = new FormData(form).getAll('symptom').includes('Just need a diagnostic') || !car || year.value.length!==4 || !car.dataset.price
    quote.textContent = quote.hidden ? '' : inRange ? 'Full replacement · ' + car.dataset.price + ' installed with a 1-year warranty' : 'We’ll confirm pricing for this model year by text.'
    const symptoms = new FormData(form).getAll('symptom')
    const diagnosticOnly = symptoms.includes('Just need a diagnostic')
    const tip = $('#nextStep')
    if (tip) {
      tip.hidden = !symptoms.length && (!car || year.value.length !== 4)
      tip.textContent = tip.hidden ? '' : diagnosticOnly
        ? 'Mobile testing is $150. We credit the full amount toward an approved repair or replacement.'
        : symptoms.length
          ? 'Start with a diagnostic. Share any scan codes or a dashboard photo once parked. Testing helps us tell whether a repair or a full pack makes sense.'
          : 'If a few modules are weak, repair may be an option. If you already have a diagnosis, send the scan report so we can compare it with a full replacement.'
    }
    longer.disabled=diagnosticOnly
    message.value = [
      diagnosticOnly ? 'Hi GoFix, when can I schedule a mobile diagnostic?' : tip && symptoms.length ? 'Hi GoFix, could you help me decide whether I need a diagnostic, repair or replacement?' : inRange ? 'Hi GoFix, can you confirm the ' + car.dataset.price + ' installed battery price and your next available visit?' : 'Hi GoFix, could you confirm the battery service options for my car?',
      (year.value.trim() || name) && 'Vehicle: ' + [year.value.trim(),name].filter(Boolean).join(' '),
      city.value.trim() && 'Location: ' + city.value.trim(),
      symptoms.length && 'Symptoms: ' + symptoms.join(', '),
      longer.checked && !diagnosticOnly && 'Please include both the 1-year and 3-year warranty prices.',
      window.quoteRef && 'Ref: '+window.quoteRef
    ].filter(Boolean).join('\n')
    document.querySelectorAll('a[data-sms="repair"]').forEach(link => {
      if (!link.closest('.cityMore')) link.href = sms(message.value)
    })
    status.textContent = ''
  }
  function valid() {
    let first
    function check(el, ok, err) {
      $(err).hidden = !!ok
      el.setAttribute('aria-invalid', String(!ok))
      if (!ok && !first) first = el
    }
    check(form.querySelector('[name=vehicle]'),form.elements.vehicle.value,'#errVehicle')
    check(model,!other() || /\p{L}/u.test(model.value),'#errModel')
    check(year,/^\d{4}$/.test(year.value) && +year.value >= 1997 && +year.value <= new Date().getFullYear()+1,'#errYear')
    check(city,/^(?:\d{5}|[\p{L}][\p{L} .,’'-]+(?: +\d{5})?)$/u.test(city.value.trim()),'#errCity')
    if(first) first.focus()
    return !first
  }
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints>1)
  function sms(body) {
    return 'sms:+16574782947' + (ios ? '&' : '?') + 'body=' + encodeURIComponent(window.quoteRef && !body.includes(window.quoteRef) ? body+'\nRef: '+window.quoteRef : body)
  }
  document.querySelectorAll('a[href^="sms:"]').forEach(a => {
    a.href = sms(decodeURIComponent(a.getAttribute('href').split('body=')[1]))
  })
  $('[data-three]')?.addEventListener('click', () => {longer.checked = true; update()})
  form.addEventListener('input', e => {
    update()
    const field = e.target.closest('.field')
    if(!field) return
    const err = field.querySelector('.err')
    if (err) err.hidden = true
    field.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'))
  })
  form.addEventListener('submit', e => {
    e.preventDefault()
    update()
    if(!valid()) report('quiz_error'); else window.location.href = sms(message.value)
  })
  $('#copy').addEventListener('click', async () => {
    update()
    if(!valid()) return
    try {
      await navigator.clipboard.writeText(message.value)
      status.textContent = 'Copied.'
    } catch {
      message.select()
      status.textContent = 'Select Copy to save the text.'
    }
  })
  update()
  const bar = $('.stickyBar')
  const topButtons = $('.heroCtas')

  const move = () => {
    const visible = el => el.getBoundingClientRect().top < innerHeight && el.getBoundingClientRect().bottom > 0
    bar.classList.toggle('show', topButtons.getBoundingClientRect().bottom <= 68 && !visible(form) && !visible($('.closing')))
  }
  const observer = new IntersectionObserver(move,{threshold:[0,0.15,0.5,1]})
  for(const el of [topButtons,form,$('.closing')]) observer.observe(el)
  move()
  document.querySelectorAll('[data-model]').forEach(link => {
    link.addEventListener('click',()=>{
      const selected = [...form.elements.vehicle].find(e=>e.value===link.dataset.model)
      if(!selected)return
      if(year.value && (+year.value < +link.dataset.min || +year.value > +link.dataset.max)) year.value=''
      selected.checked=true
      selected.dispatchEvent(new Event('input',{bubbles:true}))
    })
  })
  // No trackers are loaded on the private preview. Emit only named, non-personal events when integrated.
  const report = name => { if(typeof window.gtag==='function')window.gtag('event',name); if (typeof window.clarity === 'function') window.clarity('event', name) }
  for (const [selector,name] of [['a[href^="tel:"]','call_click'],['a[href*="wa.me"]','whatsapp_click'],['.localCase','view_job'],['.priceJump','view_prices_by_car'],['[data-model]','select_price_model'],['.heroCtas a[href="#options"]','start_quote'],['a[href^="sms:"]','direct_sms_intent']]) {
    document.querySelectorAll(selector).forEach(el=>el.addEventListener('click',()=>report(name)))
  }
  for(const [selector,name] of [['.guide details','open_pricing_guide'],['.moreJobs','view_more_jobs'],['.inCard','expand_service_price']]){
    document.querySelectorAll(selector).forEach(el=>el.addEventListener('toggle',()=>{if(el.open)report(name)}))
  }
  form.addEventListener('input',()=>report('quote_started'),{once:true})
  form.addEventListener('submit',()=>{if(!form.querySelector('[aria-invalid="true"]'))report('quote_sms_intent')})
})()

if(document.getElementById("film")){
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
 }
 field.addEventListener('input',updateArea)
 field.addEventListener('change',updateArea)
 window.addEventListener('pageshow',updateArea)
 updateArea()
}
})();
(()=>{const cityEl=document.getElementById("fCity");
  var CITY_DATA = window.coverage = {"regions": {"la": {"name": "Los Angeles", "cities": ["Santa Clarita", "Van Nuys", "Burbank", "Glendale", "Pasadena", "Los Angeles", "Santa Monica", "Malibu", "Culver City", "Inglewood", "Downey", "Whittier", "Long Beach", "Lancaster", "Sylmar"]}, "sb": {"name": "South Bay", "cities": ["Torrance", "Hawthorne"]}, "oc": {"name": "Orange County", "cities": ["Stanton", "Fullerton", "Anaheim", "Garden Grove", "Westminster", "Santa Ana", "Huntington Beach", "Costa Mesa", "Irvine"]}, "vc": {"name": "Ventura County", "cities": ["Thousand Oaks"]}}, "all": ["Stanton", "Santa Clarita", "Van Nuys", "Burbank", "Glendale", "Pasadena", "Los Angeles", "Santa Monica", "Malibu", "Culver City", "Inglewood", "Downey", "Whittier", "Long Beach", "Torrance", "Hawthorne", "Thousand Oaks", "Fullerton", "Anaheim", "Garden Grove", "Westminster", "Santa Ana", "Huntington Beach", "Costa Mesa", "Irvine", "Lancaster", "Sylmar"]};
  var mapSvg = document.getElementById('areaMap'); if(!mapSvg)return;
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.regionTab'));
  var chipsEl = document.getElementById('cityChips');
  var promptEl = document.getElementById('cityPrompt');
  var activeRegion = '';


  function setRegion(r, keep) {
    activeRegion = (!keep && activeRegion === r) ? '' : r;
    mapSvg.classList.toggle('dim', !!activeRegion);
    Array.prototype.forEach.call(mapSvg.querySelectorAll('[data-region]'), function (el) {
      el.classList.toggle('on', el.getAttribute('data-region') === activeRegion);
    });
    tabs.forEach(function (t) { t.setAttribute('aria-pressed', t.getAttribute('data-region') === activeRegion ? 'true' : 'false'); });
    chipsEl.innerHTML = '';
    const guide = document.getElementById('cityGuide')
    if (guide) {
      const guides = {oc:['Westminster','/westminster/'],sb:['Hawthorne','/hawthorne/'],la:['Los Angeles','/service-areas/los-angeles.html']}
      guide.replaceChildren()
      guide.hidden = !guides[activeRegion]
      if(!guide.hidden){
        const [areaName,url]=guides[activeRegion], link=document.createElement('a')
        link.href=url
        link.textContent='Battery service in '+areaName+' →'
        guide.append(link)
      }
    }
    if (!activeRegion) { promptEl.textContent = ''; return; }
    var reg = CITY_DATA.regions[activeRegion];
    promptEl.textContent = reg.name + ': tap your city to start your request.';
    reg.cities.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'cityChip'; b.textContent = c;
      b.addEventListener('click', function () { pickCity(c); });
      chipsEl.appendChild(b);
    });
  }
  function pickCity(c) {
    window.clarity?.('event','map_city_select'); cityEl.value = c; cityEl.dispatchEvent(new Event('input',{bubbles:true}));


    var target = document.getElementById('options');
    target.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? 'auto' : 'smooth', block: 'start' });
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { setRegion(t.getAttribute('data-region')); }); });
  mapSvg.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('a[href]')) return;
    var el = e.target.closest ? e.target.closest('[data-region]') : null;
    if (el) setRegion(el.getAttribute('data-region'), true);
  });

})();
}

(() => {
  const bolt = document.querySelector('.gfBolt');
  const logo = bolt.closest('a');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let timer;
  let lastStrike = -Infinity;
  function strike() {
    if (document.hidden || reduced.matches) return;
    if (performance.now() - lastStrike < 3500) { schedule(); return; }
    lastStrike = performance.now();
    clearTimeout(timer);
    bolt.classList.remove('play');
    bolt.getBoundingClientRect();
    bolt.classList.add('play');
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (!document.hidden && !reduced.matches) {
      timer = setTimeout(strike, 6500);
    }
  }
  logo.addEventListener('mouseenter', strike);
  logo.addEventListener('focus', strike);
  function startWhenVisible() {
    clearTimeout(timer);
    if (!document.hidden && !reduced.matches) timer = setTimeout(strike, 600);
  }
  document.addEventListener('visibilitychange', startWhenVisible);
  window.addEventListener('pageshow', startWhenVisible);
  reduced.addEventListener('change', schedule);
  startWhenVisible();
})();

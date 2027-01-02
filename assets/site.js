/* GoFix Today. One script for every generated page. Each block runs only when its markup exists. */
(function () {
'use strict'
document.documentElement.classList.add('js')
const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const qs = new URLSearchParams(location.search)
const TEST_MODE = qs.get('gofix_debug') === '1'
const LIVE = location.hostname === 'gofixtoday.com' && !document.querySelector('meta[name=robots][content*=noindex]')
const PRIVATE = !!navigator.globalPrivacyControl

/* ---------- measurement ----------
   None of these events proves a text was sent or a call was answered.
   Add ?gofix_debug=1 to any page to list events on screen without sending them.
   Paste a Google Ads label ('AW-17973103075/XXXX') below only after creating that action. */
// Only contact Google Maps when the visitor chooses to open it.
const loadCoverage = $('#loadCoverage')
if (loadCoverage) {
  loadCoverage.hidden = false
  loadCoverage.addEventListener('click', () => {
    const box = $('#coverageMap')
    if (!box.firstElementChild) {
      const map = document.createElement('iframe')
      map.title = 'GoFix Today mobile service area on Google Maps'
      map.style.cssText = 'width:100%;height:340px;border:0;border-radius:16px;margin-top:14px'
      map.allowFullscreen = true
      map.referrerPolicy = 'strict-origin-when-cross-origin'
      map.src = box.dataset.src
      box.append(map)
    }
    box.hidden = !box.hidden
    loadCoverage.setAttribute('aria-expanded', String(!box.hidden))
    loadCoverage.textContent = box.hidden ? 'Show Google Map' : 'Hide Google Map'
    if (!box.hidden) track('coverage_map_open')
  })
}
const CONVERSIONS = { quiz_complete: '', message_click: '', call_click: '' }

function record(kind, name, detail) {
  if (!TEST_MODE) return
  let list = $('#trkList')
  if (!list) {
    const box = document.createElement('section')
    box.className = 'log'
    box.innerHTML = '<h2>Tracking test log</h2><p>Nothing below is sent.</p><ol id="trkList"></ol>'
    const footer = $('.foot'); if (footer) footer.before(box); else document.body.append(box)
    list = $('#trkList')
  }
  const li = document.createElement('li')
  li.textContent = kind + ': ' + name + ' ' + JSON.stringify(detail || {})
  list.append(li)
  console.info('[GoFix tracking]', kind, name, detail || '')
}

function track(name, data) {
  data = data || {};
  record('event', name, data);
  if (TEST_MODE || !LIVE || PRIVATE) return;
  if (!navigator.globalPrivacyControl && typeof window.clarity === 'function' &&
      ['form_start','quiz_complete','message_click','call_click','map_city_select','quiz_error','quiz_model_view','quiz_city_view','quiz_issue_view','review_profile_click','local_price_open','local_case_click','booking_cta_click'].includes(name)) {
    try { window.clarity('event', name); } catch (_) {}
  }
  if (name === 'quiz_error' || typeof window.gtag !== 'function') return;
  const place = document.getElementById('place');
  const area = place ? {service_city: place.dataset.via === 'campaign' ? place.dataset.town : 'regional', city_source: place.dataset.via} : {};
  try { window.gtag('event', name, Object.assign({transport_type: 'beacon'}, area, data)); } catch (e) {}
}
function convert(name) {
  const sendTo = CONVERSIONS[name]
  if (!sendTo) return
  record('conversion', name)
  if (!TEST_MODE && LIVE && !PRIVATE && typeof window.gtag === 'function') window.gtag('event', 'conversion', { send_to: sendTo, transport_type: 'beacon' })
}

/* Keep the Google Ads click ID for up to 90 days, as described in the privacy policy. */
let hasGclid = false
try {
  const id = qs.get('gclid')
  if (id && LIVE && !PRIVATE && !TEST_MODE) localStorage.setItem('gofix_gclid', JSON.stringify({ v: id, t: Date.now() }))
  const saved = LIVE && !PRIVATE && !TEST_MODE ? JSON.parse(localStorage.getItem('gofix_gclid') || 'null') : null
  hasGclid = !!(LIVE && !PRIVATE && !TEST_MODE && (id || saved && saved.v && Date.now() - (saved.t || 0) < 90 * 864e5))
  if (saved && !hasGclid) localStorage.removeItem('gofix_gclid')
} catch (_) {}

/* A coarse entry code for the text message: page type and channel. Never a URL, search term or ad ID. */
const quoteRef = (() => {
  const id = 'GF-' + Array.from(crypto.getRandomValues(new Uint8Array(4)), n => n.toString(16).padStart(2, '0')).join('').toUpperCase()
  if (!LIVE || navigator.globalPrivacyControl || TEST_MODE) return id
  const page = document.body.dataset.entry || 'O'
  let ref = ''
  try { ref = document.referrer ? new URL(document.referrer).hostname : '' } catch (_) {}
  const source = qs.has('gclid') || /^(cpc|paid|ppc)$/i.test(qs.get('utm_medium')) ? 'AD'
    : qs.get('utm_campaign') === 'gbp' || qs.get('utm_source') === 'google_maps' ? 'MP'
    : /(^|\.)(chatgpt\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/.test(ref) || qs.get('utm_source') === 'chatgpt.com' ? 'AI'
    : /(^|\.)(google\.com|bing\.com|duckduckgo\.com)$/.test(ref) ? 'SE'
    : ref && ref !== location.hostname ? 'RF' : 'UN'
  let code = page + '-' + source
  try {
    const first = sessionStorage.getItem('gf_entry_v1')
    if (/^[A-Z]-(AD|MP|AI|SE|RF|UN)$/.test(first)) code = first
    else sessionStorage.setItem('gf_entry_v1', code)
  } catch (_) {}
  return id.replace('GF-', 'GF-' + code + '-')
})()

// Only public page context, never a visitor's typed city, ZIP or message.
$$('.localRates').forEach(panel => panel.addEventListener('toggle', () => {
  if (panel.open) track('local_price_open')
}))
const safeDecode = s => { try { return decodeURIComponent(s) } catch (_) { return s } }
const smsHref = body => 'sms:+16574782947?&body=' + encodeURIComponent(body.includes('Ref: ') ? body : body + '\nRef: ' + quoteRef)
$$('a[href^="sms:"]').forEach(a => { a.href = smsHref(safeDecode(a.getAttribute('href').split('body=')[1] || 'Hi GoFix!')) })

// A price lookup drafts a text. Only the link click counts as contact intent.
const quoteYear = $('#quoteYear')
if (quoteYear) {
  const picker = quoteYear.closest('.yearPicker')
  const link = $('a[data-place="year_price"]', picker)
  const initial = link.href
  function showYear() {
    const year = quoteYear.value
    const rows = $$('.costTable tbody tr')
    const selected = rows.find(row => {
      const years = $('th', row).textContent.split('–').map(Number)
      return +year >= years[0] && +year <= years[years.length - 1]
    })
    rows.forEach(row => row.classList.toggle('isPicked', row === selected))
    $('[role=status]', picker).textContent = selected
      ? year + ' Prius · ' + $('td', selected).textContent + ' installed · 1-year warranty' : ''
    link.href = selected ? smsHref('Hi GoFix! Can you check availability for a ' + year + ' Prius battery replacement?\nCity or ZIP: ') : initial
  }
  quoteYear.addEventListener('change', () => {
    showYear()
    if (quoteYear.value) track('prius_year_lookup')
  })
  showYear()
  picker.hidden = false
}

document.addEventListener('click', e => {
  const a = e.target.closest('a')
  if (!a) return
  const href = a.getAttribute('href') || '', placement = a.dataset.place || ''
  const name = href.startsWith('sms:') ? 'message_click' : href.startsWith('tel:') ? 'call_click' : ''
  if (href.endsWith('#options')) track('booking_cta_click', { placement: placement || (a.closest('.hero') ? 'hero' : 'page') })
  if (placement === 'local_case') track('local_case_click')
  if (a.hasAttribute('data-reviews')) track('review_profile_click')
  if (!name) return
  if (TEST_MODE) e.preventDefault()
  track(name, { placement })
  convert(name)
})

/* ---------- menu ---------- */
const menu = $('#menu'), burger = $('#burger')
if (menu && burger) {
  burger.onclick = () => { menu.showModal(); burger.setAttribute('aria-expanded', 'true') }
  menu.onclose = () => burger.setAttribute('aria-expanded', 'false')
  $('#menuClose').onclick = () => menu.close()
  menu.onclick = e => {
    const a = e.target.closest('a[href]')
    if (a ? a.pathname === location.pathname || a.protocol !== location.protocol : e.target === menu && e.clientX < menu.getBoundingClientRect().left) menu.close()
  }
  addEventListener('pageshow', e => { if (e.persisted && menu.open) menu.close() })
}
const drop = $('.wide .drop')
if (drop) {
  addEventListener('click', e => { if (!drop.contains(e.target)) drop.open = false })
  addEventListener('keydown', e => { if (e.key === 'Escape' && drop.open) { drop.open = false; $('summary', drop).focus() } })
}

/* ---------- battery pack: drag the dial or tap a module ---------- */
$$('.lab').forEach(lab => {
  const pack = $('.pack', lab), mods = $$('i', pack), dial = $('input', lab), count = $('.dial output', lab)
  const panes = $$('[data-from]', lab)
  /* Spread the example across the pack instead of filling it left to right. */
  const order = [8, 19, 13, 4, 24, 10, 16, 21, 2, 27, 6, 12, 17, 0, 22, 9, 26, 14, 5, 20, 11, 25, 1, 18, 7, 23, 3, 15]
  let picked = null, used = false
  function draw() {
    const n = +dial.value
    const weak = picked || new Set(order.slice(0, n))
    mods.forEach((m, i) => m.classList.toggle('weak', weak.has(i)))
    count.value = n
    dial.style.setProperty('--fill', n / 28 * 100 + '%')
    dial.setAttribute('aria-valuetext', n + ' of 28 modules weak')
    panes.forEach(p => { p.hidden = n < +p.dataset.from || n > +p.dataset.to })
  }
  function first() { if (!used) { used = true; track('pack_lab_used') } }
  dial.addEventListener('input', () => { picked = null; first(); draw() })
  pack.addEventListener('click', e => {
    const i = mods.indexOf(e.target)
    if (i < 0) return
    picked = new Set(mods.flatMap((m, j) => m.classList.contains('weak') ? [j] : []))
    picked.has(i) ? picked.delete(i) : picked.add(i)
    dial.value = picked.size
    first(); draw()
  })
  draw()
  new IntersectionObserver((en, ob) => { if (en[0].isIntersecting) { lab.classList.add('scan'); ob.disconnect() } }, { threshold: .4 }).observe(lab)
})

/* ---------- warning guide: open the one a link points to ---------- */
const pointed = location.hash.length > 1 && $$('.warn').find(w => '#' + w.id === location.hash)
if (pointed) { $$('.warn').forEach(w => { w.open = w === pointed }); pointed.scrollIntoView() }
$$('.warn summary').forEach(s => s.addEventListener('click', () => { const w = s.parentNode; if (!w.open) track('warning_select', { warning: w.dataset.name }) }))

/* ---------- quote form ---------- */
const buyer = $('#buyerForm')
if (buyer) {
  buyer.addEventListener('submit', e => {
    e.preventDefault()
    const [vehicle, city, time] = Array.from(buyer.querySelectorAll('input'), el => el.value.trim())
    const href = smsHref(['Hi GoFix, can you confirm the total and availability for a pre-purchase battery check?',
      'Vehicle: ' + vehicle, 'Meeting city or ZIP: ' + city, time && 'Preferred time: ' + time].filter(Boolean).join('\n'))
    track('message_click', { placement: 'buyer_form' })
    convert('message_click')
    if (!TEST_MODE) location.href = href
  })
  buyer.hidden = false
  $('#buyerFallback').hidden = true
}
const form = $('#leadForm')
if (form) {
  const year = $('#fYear'), city = $('#fCity'), model = $('#model'), tray = k => $('#tray' + k)
  const CITY = /^(?:\d{5}|(?=.*\p{L}.*\p{L})[\p{L}\p{M} .'’,-]+(?: \d{5})?)$/u
  let three = false
  let started = false
  const slug = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')
  const wantModel = slug(qs.get('model') || form.dataset.model), wantCity = qs.get('service') || ''
  $$('[name=vehicle]', form).forEach(r => { if (wantModel && slug(r.value) === wantModel && !form.querySelector('[name=vehicle]:checked')) r.checked = true })
  if (!city.value) city.value = form.dataset.city || ({ westminster: 'Westminster', hawthorne: 'Hawthorne', la: 'Los Angeles' })[wantCity] || ''

  const vehicle = () => $('[name=vehicle]:checked', form)
  const isOther = () => vehicle()?.value === 'Other hybrid'
  const signs = () => $$('[name=symptom]:checked', form)
  const symptoms = () => signs().map(e => e.value)
  const availableYears = new Set($$('[data-year]', form).map(button => button.dataset.year))
  const yearOk = () => availableYears.has(year.value)

  // Model years for the US vehicles on the price list.
  const firstYear = { 'Prius C': 2012, 'Prius V': 2012, 'Lexus CT 200h': 2011 }
  function minYear() {
    if (!isOther()) return firstYear[vehicle()?.value] || 2005
    const typed = model.value.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^toyota/, '')
    if (/^prius[cv]$/.test(typed)) return 2012
    if (/^(lexus)?ct200h$/.test(typed)) return 2011
    return 2005
  }
  const fits = () => !yearOk() || Number(year.value) >= minYear()

  function buildMessage() {
    const v = vehicle(), sy = symptoms(), diag = sy.includes('Diagnostic only')
    const name = isOther() ? model.value.trim() : v ? v.value : ''
    return [
      diag ? 'Hi GoFix! I’d like to book a mobile diagnostic. When could you come out?'
        : 'Hi GoFix! I’d like to book a visit. When’s your next opening?',
      'Vehicle: ' + year.value + ' ' + name,
      'Location: ' + city.value.trim(),
      sy.length && 'Issue: ' + sy.join(', '),
      three && !diag && 'Please include the 3-year warranty price.',
      'Ref: ' + quoteRef
    ].filter(Boolean).join('\n')
  }
  const steps = ['Year', 'Model', 'City', 'Issue']
  const pick = k => $('#pick' + k)
  const validModel = () => !!vehicle() && (!isOther() || /\p{L}/u.test(model.value))
  const validCity = () => CITY.test(city.value.trim())
  const pending = () => !yearOk() || !fits() ? 'Year' : !validModel() ? 'Model' : !validCity() ? 'City' : 'Issue'
  const captions = {
    'Red triangle': 'a red triangle', 'Check Hybrid System': '“Check Hybrid System”',
    'P0A80 code': 'a P0A80 code', 'Lower MPG': 'lower MPG', 'Won’t accelerate': 'a loss of power',
    'Check engine light': 'the check engine light', 'Battery drops fast': 'the battery draining fast',
    'Loud battery fan': 'a loud battery fan', 'Won’t start': 'the car won’t start',
    'Diagnostic only': 'I just need a diagnostic'
  }
  function fill(k, value, hint) {
    const button = pick(k)
    const text = $('.t', button)
    if (text.textContent !== (value || hint)) text.textContent = value || hint
    button.classList.toggle('full', !!value)
  }
  function refresh() {
    if (!yearOk()) year.value = ''
    const v = vehicle(), issues = symptoms()
    const first = issues.find(s => s !== 'Diagnostic only') || issues[0]
    const issue = first && (captions[first] || first) + (issues.length > 1 ? ' +' + (issues.length - 1) : '')
    $('#noticed').hidden = first === 'Diagnostic only'
    $('#other').hidden = !isOther()
    fill('Year', year.value, 'year')
    fill('Model', isOther() ? model.value.trim() : v?.closest('.chip').querySelector('span').textContent, 'model')
    fill('City', city.value.trim(), 'city or ZIP')
    fill('Issue', issue, 'a warning or symptom')
    $$('[data-year]', form).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.year === year.value)))
    $$('[data-city-pick]', form).forEach(b => b.setAttribute('aria-pressed', String(slug(b.dataset.cityPick) === slug(city.value.trim()))))
    $('#errYear').textContent = fits() ? 'Choose your model year.' : 'For this model, choose ' + minYear() + '–2015 or change the model.'
    $('#errYear').hidden = fits()
    if (vehicle()) $('#errVehicle').hidden = true
    if (validModel()) $('#errModel').hidden = true
    if (validCity()) $('#errCity').hidden = true
  }

  // Keep completed answers editable. Only the current question is shown.
  const seenPanels = new Set()
  function show(k, focus = true) {
    for (const name of steps) {
      tray(name).hidden = name !== k
      pick(name).setAttribute('aria-expanded', String(name === k))
    }
    if (!k || !focus) return
    if (k !== 'Year' && !seenPanels.has(k)) {
      seenPanels.add(k)
      track('quiz_' + k.toLowerCase() + '_view')
    }
    const panel = tray(k)
    panel.focus({ preventScroll: true })
    const rect = panel.getBoundingClientRect()
    if (rect.top < 76 || rect.bottom > innerHeight - 8) {
      panel.scrollIntoView({block:'nearest', behavior:motion.matches ? 'auto' : 'smooth'})
    }
  }
  function answer() {
    if (!started) { started = true; track('form_start', { lead_type: 'hybrid_battery' }) }
    refresh()
  }
  function next() {
    answer()
    show(pending())
  }
  function confirmInput(k) {
    const input = k === 'City' ? city : model
    const valid = k === 'City' ? validCity() : validModel()
    if (!valid) {
      $(k === 'City' ? '#errCity' : '#errModel').hidden = false
      input.focus()
      return
    }
    next()
  }
  form.addEventListener('input', answer)
  for (const k of steps) {
    pick(k).onclick = () => {
      if (k === 'Model' && yearOk()) return show(k)
      const target = steps.indexOf(k) > steps.indexOf(pending()) ? pending() : k
      show(target)
    }
    tray(k).addEventListener('keydown', e => {
      if (e.key === 'Escape') { show(null); pick(k).focus() }
      if (e.key !== 'Enter' || !e.target.matches('input')) return
      e.preventDefault()
      if (e.target === model || e.target === city) confirmInput(k)
      else if (e.target.name === 'vehicle') e.target.click()
    })
    const button = $('[data-next]', tray(k))
    if (button) button.onclick = () => confirmInput(k)
  }
  $$('[data-year]', form).forEach(b => { b.onclick = () => { year.value = b.dataset.year; next() } })
  $$('[name=vehicle]', form).forEach(r => {
    r.addEventListener('click', () => {
      if (isOther()) { answer(); model.focus() }
      else next()
    })
  })
  $$('[data-city-pick]', form).forEach(b => {
    b.onclick = () => {
      city.value = b.dataset.cityPick
      city.dispatchEvent(new Event('input', { bubbles: true }))
      show(pending())
    }
  })
  form.addEventListener('submit', e => {
    e.preventDefault()
    refresh()
    if (pending() !== 'Issue' || tray('Issue').hidden) {
      show(pending())
      track('quiz_error')
      return
    }
    track('quiz_complete', { quiz_model: [year.value, vehicle().value].join(' '), quiz_symptoms_count: symptoms().length, has_gclid: hasGclid, lead_type: 'hybrid_battery' })
    convert('quiz_complete')
    /* Build the personalized SMS only on submission. */
    var href = smsHref(buildMessage())
    track('message_click', { placement: 'quote_form' })
    convert('message_click')
    if (!TEST_MODE) location.href = href
  })
  $$('[data-model]').filter(a => a !== form).forEach(a => a.addEventListener('click', () => {
    const r = $$('[name=vehicle]', form).find(r => r.value === a.dataset.model)
    if (!r) return
    r.checked = true
    refresh()
    track('select_price_model', { model: r.value })
  }))
  $$('[data-symptom]').forEach(a => a.addEventListener('click', () => {
    const c = $$('[name=symptom]', form).find(c => c.value === a.dataset.symptom)
    if (c) { c.checked = true; refresh() }
  }))
  $$('[data-three]').forEach(a => a.addEventListener('click', () => { three = true; refresh() }))
  const resume = () => { refresh(); show(pending(), false) }
  $$('a[href="#options"]').forEach(a => a.addEventListener('click', resume))
  addEventListener('gofix:city', resume)
  addEventListener('hashchange', () => { if (location.hash === '#options') resume() })
  addEventListener('pageshow', () => {
    refresh()
    if (steps.every(k => tray(k).hidden)) resume()
  })
  resume()

  /* Home headline follows a service city typed into the form. */
  const place = $('#place'), lookup = $('#areaNames')
  if (place && lookup) {
    const areas = JSON.parse(lookup.textContent), town0 = place.dataset.town, via0 = place.dataset.via
    const follow = () => {
      const key = city.value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[+\s-]+/g, ' ').trim()
      const town = Object.hasOwn(areas, key) ? areas[key] : ''
      place.dataset.town = town || town0
      place.dataset.via = town ? 'selected' : via0
      place.textContent = place.dataset.town ? place.dataset.town + ', CA' : 'Southern California'
    }
    city.addEventListener('input', follow)
    addEventListener('pageshow', follow)
  }
}

/* ---------- quote checker ---------- */
$$('.checker').forEach(box => {
  const boxes = $$('input', box), out = $('output', box), link = $('a', box)
  function draw() {
    const open = boxes.filter(b => !b.checked).map(b => b.dataset.ask), n = boxes.length - open.length
    out.value = !n ? 'Tick what your written quote answers.' : open.length ? n + ' of ' + boxes.length + ' clear. Ask about the rest before you pay.' : 'All ' + n + ' clear. Now compare the totals.'
    link.href = smsHref('Hi GoFix, can you compare a battery quote with me?\nVehicle: \nCity: ' + (open.length && n ? '\nMy quote doesn’t say: ' + open.join('; ') : ''))
  }
  box.addEventListener('input', draw)
  draw()
})

/* ---------- job filters ---------- */
$$('.filters').forEach(bar => {
  const cards = $$('[data-tags]')
  bar.onclick = e => {
    const b = e.target.closest('button')
    if (!b) return
    $$('button', bar).forEach(x => x.setAttribute('aria-pressed', String(x === b)))
    cards.forEach(c => { c.hidden = b.dataset.tag !== 'all' && !c.dataset.tags.split(' ').includes(b.dataset.tag) })
    $('#jobCount').textContent = cards.filter(c => !c.hidden).length + ' jobs'
  }
})

/* ---------- service map ---------- */
const map = $('#areaMap'), regions = $('#regions')
if (map && regions) {
  const data = JSON.parse(regions.textContent), tabs = $$('.regionTab'), chips = $('#cityChips'), prompt = $('#cityPrompt')
  let active = ''
  function show(id, keep) {
    active = !keep && active === id ? '' : id
    map.classList.toggle('dim', !!active)
    $$('[data-region]', map).forEach(el => el.classList.toggle('on', el.dataset.region === active))
    tabs.forEach(t => t.setAttribute('aria-pressed', String(t.dataset.region === active)))
    chips.replaceChildren()
    prompt.textContent = active ? data[active].name + ': tap your city to add it to your text.' : 'Pick an area to see its cities.'
    if (active) for (const name of data[active].cities) {
      const b = document.createElement('button')
      b.type = 'button'; b.className = 'cityChip'; b.textContent = name
      b.onclick = () => {
        const city = $('#fCity')
        if (!city) return
        city.value = name
        track('map_city_select', { region: active })
        city.dispatchEvent(new Event('input', { bubbles: true }))
        dispatchEvent(new Event('gofix:city'))
        $('#options').scrollIntoView({ behavior: motion.matches ? 'auto' : 'smooth' })
      }
      chips.append(b)
    }
  }
  tabs.forEach(t => { t.onclick = () => show(t.dataset.region) })
  map.addEventListener('click', e => { const el = e.target.closest('[data-region]'); if (el) show(el.dataset.region, true) })
}

/* ---------- car x-ray: draws itself when seen ---------- */
if (!motion.matches) $$('.xray').forEach(box => new IntersectionObserver((es, io) => es.forEach(e => { if (e.isIntersecting) { box.classList.add('run'); io.disconnect() } }), { threshold: .4 }).observe(box))

/* ---------- films: load and play only when seen ---------- */
$$('.film,.scene').forEach(box => {
  const film = $('video', box), note = $('p', box), buttons = $$('button', box), list = $('.filmSteps', box)
  const follow = () => {
    if (!list) return
    const marks = box.dataset.marks.split(',').map(Number), at = marks.filter(m => film.currentTime >= m).length - 1;
    [...list.children].forEach((li, i) => li.classList.toggle('on', i <= at))
  }
  film.addEventListener('timeupdate', follow)
  let seen = false, held = false
  /* Each film has a larger -hd copy for wide screens. */
  const size = src => src && innerWidth >= 900 && !navigator.connection?.saveData ? src.replace('.mp4', '-hd.mp4') : src
  if (film.getAttribute('src')) film.src = size(film.getAttribute('src'))
  const play = () => {
    if (!seen || held || document.hidden || motion.matches || navigator.connection?.saveData) { film.pause(); return }
    film.play().catch(() => {})
  }
  buttons.forEach(b => {
    b.onclick = () => {
      buttons.forEach(x => x.setAttribute('aria-pressed', String(x === b)))
      box.dataset.marks = b.dataset.marks
      b.dataset.steps.split('|').forEach((s, i) => { list.children[i].textContent = s })
      film.src = size(b.dataset.film)
      note.textContent = b.dataset.note
      held = false; play()
      track('film_compare', { view: b.textContent })
    }
  })
  if (buttons.length) film.onclick = () => { if (film.paused) { held = false; film.play().catch(() => {}) } else { held = true; film.pause() } }
  new IntersectionObserver(en => { seen = en[0].isIntersecting; play() }, { threshold: .3 }).observe(box)
  document.addEventListener('visibilitychange', play)
})

/* ---------- thumb bar: hidden while the first buttons or the form are on screen ---------- */
const bar = $('.bar')
if (bar) {
  const seen = new Map()
  const ob = new IntersectionObserver(en => {
    en.forEach(e => seen.set(e.target, e.isIntersecting))
    bar.classList.toggle('show', scrollY > 200 && ![...seen.values()].some(Boolean))
  })
  $$('.hero .ctas, #buyerForm, #leadForm, .close .ctas').forEach(el => ob.observe(el))
}
})()

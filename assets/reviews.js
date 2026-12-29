/* Google reviews, live. Reads the rating, the count and the 4 and 5 star reviews of the GoFix Google profile from a small feed
   (refreshed from Google every hour) and draws them. Nothing shows if the feed is down or there are no reviews yet. */
(function () {
  // Keep the direct Google link until the owner approves the spread of dates.
  var showReviewCards = false
  if (!showReviewCards) return
  var box = document.querySelector('[data-gofix-reviews]'), badges = document.querySelectorAll('[data-gofix-rating]')
  if (!box && !badges.length) return
  var feed = (box || badges[0]).getAttribute('data-feed'), profile = (box || badges[0]).getAttribute('data-profile')
  var G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>'
  var COLORS = ['#1a73e8', '#e8710a', '#188038', '#d93025', '#9334e6', '#12b5cb', '#e52592', '#5f6368']
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';' }) }
  function color(name) { var n = 0; for (var i = 0; i < name.length; i++) n += name.charCodeAt(i); return COLORS[n % COLORS.length] }
  function ago(t) {
    var d = Math.max(0, Math.floor((Date.now() - Date.parse(t)) / 864e5)), f = function (n, u) { return n <= 1 ? 'a ' + u + ' ago' : n + ' ' + u + 's ago' }
    return d < 1 ? 'today' : d < 7 ? f(d, 'day') : d < 30 ? f(Math.floor(d / 7), 'week') : d < 365 ? f(Math.max(1, Math.floor(d / 30)), 'month') : f(Math.floor(d / 365), 'year')
  }
  function star(c) { return '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="' + c + '" d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>' }
  function stars(n) { var s = ''; for (var i = 0; i < 5; i++) s += star(i < n ? '#fbbc04' : '#dadce0'); return '<span class="gr-st" role="img" aria-label="' + n + ' out of 5 stars">' + s + '</span>' }
  function card(r) {
    var first = Array.from(r.name)[0] || '?'
    return '<article class="gr-c"><div class="gr-h"><span class="gr-a" style="background:' + color(r.name) + '" aria-hidden="true">' + esc(first.toUpperCase()) + '</span><b>' + esc(r.name) + '</b>' + G + '</div>' +
      '<div class="gr-r">' + stars(r.stars) + '<time datetime="' + esc(r.time) + '">' + ago(r.time) + '</time></div>' +
      '<p class="gr-t">' + esc(r.text) + '</p><button class="gr-more" type="button" hidden>Read more</button></article>'
  }
  function slide(t) {
    function step() { return t.children[0].getBoundingClientRect().width + parseFloat(getComputedStyle(t).columnGap || 0) }
    function go(to) { var from = t.scrollLeft, t0 = performance.now(); t.style.scrollSnapType = 'none'; (function f(now) { var k = Math.min(1, (now - t0) / 650); k = 1 - Math.pow(1 - k, 3); t.scrollLeft = from + (to - from) * k; if (k < 1) requestAnimationFrame(f); else t.style.scrollSnapType = '' })(t0) }
    var until = 0, down = false, sx = 0, sl = 0
    function hold() { until = Date.now() + 8000 }
    t.addEventListener('touchstart', hold, { passive: true }); t.addEventListener('keydown', hold)
    t.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) hold() }, { passive: true })
    t.addEventListener('pointerdown', function (e) { hold(); if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = t.scrollLeft; t.style.scrollSnapType = 'none'; t.classList.add('drag') })
    addEventListener('pointermove', function (e) { if (down) { t.scrollLeft = sl - (e.clientX - sx); hold() } }, { passive: true })
    addEventListener('pointerup', function () { if (!down) return; down = false; t.classList.remove('drag'); go(Math.round(t.scrollLeft / step()) * step()) })
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || t.scrollWidth <= t.clientWidth + 4) return
    var seen = false
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { seen = en[0].isIntersecting }, { threshold: .4 }).observe(t); else seen = true
    setInterval(function () { if (seen && !down && !document.hidden && Date.now() > until) go(t.scrollLeft + t.clientWidth >= t.scrollWidth - 4 ? 0 : Math.round(t.scrollLeft / step() + 1) * step()) }, 3000)
  }
  fetch(feed).then(function (r) { return r.ok ? r.json() : null }).then(function (d) {
    if (!d || !(Number(d.count) >= 30) || !d.rating) return
    var rating = Number(d.rating).toFixed(1), pct = Math.round(d.rating / 5 * 100), n = d.count + (d.count === 1 ? ' review' : ' reviews')
    badges.forEach(function (b) {
      b.innerHTML = '<span class="gr-pct" style="--p:' + pct + '%" aria-hidden="true">★★★★★</span><b>' + rating + '</b><span>' + n + ' on Google</span>'
      b.setAttribute('aria-label', 'Rated ' + rating + ' out of 5 from ' + n + ' on Google'); b.hidden = false
    })
    var list = (d.reviews || []).filter(function (r) { return r.stars >= 4 && r.text && r.text.trim() })
    list = list.filter(function (r) { return r.text.length >= 40 }).concat(list.filter(function (r) { return r.text.length < 40 })) // newest first, one-liners last
    if (!box || !list.length) return
    box.innerHTML = '<div class="gr-bar"><div><p class="gr-lbl">' + G + '<span>Reviews</span></p><div class="gr-score"><b>' + rating + '</b><span><span class="gr-pct" style="--p:' + pct + '%" role="img" aria-label="Rated ' + rating + ' out of 5">★★★★★</span>' +
      '<a href="' + esc(profile) + '" target="_blank" rel="noopener">' + n + '</a></span></div></div><a class="gr-cta" href="' + esc(profile) + '" target="_blank" rel="noopener">Write a review</a></div>' +
      '<div class="gr-g" tabindex="0" aria-label="Google reviews">' + list.map(card).join('') + '</div>'
    var sec = box.closest('.rvSec'); if (sec) sec.hidden = false
    box.querySelectorAll('.gr-c').forEach(function (c) {
      var t = c.querySelector('.gr-t'), b = c.querySelector('.gr-more')
      b.hidden = !(t.scrollHeight > t.clientHeight + 2)
      b.onclick = function () { var o = c.classList.toggle('open'); b.textContent = o ? 'Less' : 'Read more' }
    })
    slide(box.querySelector('.gr-g'))
  }).catch(function () {})
})()


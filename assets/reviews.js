// Enable only after checking the spread of review dates with the owner.
;(function () {
  const showReviewCards = false
  const badges = document.querySelectorAll('[data-gofix-rating]')
  var G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>'
  badges.forEach(link => link.insertAdjacentHTML('afterbegin', G))
  if (!showReviewCards) return
  const box = document.querySelector('[data-gofix-reviews]')
  if (!box) return

  function element(tag, text) {
    const el = document.createElement(tag)
    el.textContent = text
    return el
  }
  fetch(box.dataset.feed, {credentials: 'omit'}).then(res => res.ok ? res.json() : null).then(data => {
    if (!data || !Number.isInteger(data.count) || data.count < 30 || !Array.isArray(data.reviews)) return
    const score = Number(data.rating)
    if (!(score >= 1 && score <= 5)) return
    const reviews = data.reviews.filter(r => r && typeof r.text === 'string' && r.text.trim() &&
      typeof r.name === 'string' && r.name.trim() && Number.isInteger(r.stars) && r.stars >= 1 && r.stars <= 5)
      .slice(0, 3)
    if (reviews.length !== 3) return
    const total = data.count.toLocaleString('en-US')
    const summary = score.toFixed(1) + ' ★ · ' + total + ' Google reviews ↗'
    badges.forEach(link => {
      link.textContent = summary
      link.insertAdjacentHTML('afterbegin', G)
    })
    const grid = element('div','')
    grid.className = 'gfQuotes'
    reviews.forEach(r => {
      const card = element('figure','')
      const stars = element('span', '★'.repeat(r.stars))
      stars.setAttribute('aria-label', r.stars + ' out of 5 stars')
      const quote = element('blockquote', r.text)
      const author = element('figcaption', r.name)
      card.append(stars, quote, author)
      grid.append(card)
    })
    const all = element('a', 'Read all ' + total + ' reviews on Google ↗')
    all.href = box.dataset.profile
    all.className = 'link'
    all.target = '_blank'
    all.rel = 'noopener'
    all.setAttribute('data-reviews','')
    box.replaceChildren(grid, all)
    box.closest('.rvSec').hidden = false
    grid.querySelectorAll('blockquote').forEach(quote => {
      if (quote.scrollHeight <= quote.clientHeight + 1) return
      const more = element('button','Read more')
      more.type = 'button'
      more.setAttribute('aria-expanded','false')
      more.onclick = () => {
        const open = quote.classList.toggle('expanded')
        more.textContent = open ? 'Show less' : 'Read more'
        more.setAttribute('aria-expanded', String(open))
      }
      quote.after(more)
    })
  }).catch(() => { /* The direct Google link remains available offline. */ })
})()

(() => {
  const area = document.querySelector('.packCompare')
  const movie = area.querySelector('video')
  const still = area.querySelector('img')
  const note = area.querySelector('.packNote p')
  const original = note.textContent
  const buttons = area.querySelectorAll('[data-choice]')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let visible = true
  function playback() {
    if (movie.hidden || !visible || document.hidden || motion.matches || navigator.connection?.saveData) {
      movie.pause()
    } else {
      movie.muted = true
      movie.play().catch(() => { movie.controls = true })
    }
  }
  for (const button of buttons) button.addEventListener('click', () => {
    const repair = button.dataset.choice === 'repair'
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(button===b)))
    note.textContent = repair ? 'Only weak modules are replaced. In this example, two need work. From $450 plus cells with a 3-month warranty.' : original
    movie.hidden = !repair
    still.hidden = repair
    movie.controls = Boolean(motion.matches || navigator.connection?.saveData)
    playback()
    window.clarity?.('event',repair ? 'compare_module_repair' : 'compare_pack_replacement')
  })
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; playback()}).observe(area)
  document.addEventListener('visibilitychange',playback)
  motion.addEventListener('change',playback)
})()

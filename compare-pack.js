(() => {
  const area = document.querySelector('.packCompare')
  const [full,repair] = area.querySelectorAll('video')
  const note = area.querySelector('.packNote p')
  const original = note.textContent
  const buttons = area.querySelectorAll('[data-choice]')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let visible = false, current = full, pausedByUser = false
  function playback() {
    if (!visible || document.hidden || motion.matches || navigator.connection?.saveData || pausedByUser) {
      current.pause()
      return
    }
    current.muted = true
    current.play().catch(() => { current.controls = true })
  }
  for (const movie of [full,repair]) {
    movie.controls = true
    movie.addEventListener('pause',()=>{
      if (movie === current && visible && !document.hidden && movie.paused) pausedByUser = true
    })
    movie.addEventListener('play',()=>{ if (movie === current) pausedByUser = false })
  }
  for (const button of buttons) button.addEventListener('click', () => {
    const partial = button.dataset.choice === 'repair'
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(button===b)))
    note.textContent = partial ? 'Only weak modules are replaced. In this example, two need work. From $450 plus cells with a 3-month warranty.' : original
    current.pause()
    current = partial ? repair : full
    full.hidden = partial
    repair.hidden = !partial
    current.currentTime = 0
    current.muted = true
    pausedByUser = false
    current.play().catch(()=>{current.controls=true})
    window.clarity?.('event',partial ? 'compare_module_repair' : 'compare_pack_replacement')
  })
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; playback()}).observe(area)
  document.addEventListener('visibilitychange',playback)
  motion.addEventListener('change',playback)
})()

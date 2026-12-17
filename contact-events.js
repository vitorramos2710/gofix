document.addEventListener('click', event => {
 const href = event.target.closest('a')?.getAttribute('href') || ''
 const name = href.startsWith('tel:') ? 'call_click' : href.startsWith('sms:') ? 'direct_sms_intent' : href.startsWith('https://wa.me/') ? 'whatsapp_click' : ''
 if (name && typeof window.clarity === 'function') window.clarity('event', name)
})

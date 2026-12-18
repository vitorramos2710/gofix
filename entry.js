// Keep coarse first-touch context only. Never put raw URLs, search terms or ad IDs in the SMS.
(() => {
 if (location.hostname !== 'gofixtoday.com' || navigator.globalPrivacyControl) return
 const q = new URLSearchParams(location.search)
 if (q.get('gofix_debug') === '1') return
 const entry = ({'/':'H','/westminster/':'T','/hawthorne/':'S','/service-areas/los-angeles.html':'L','/prius-battery-replacement/':'P','/check-hybrid-system-prius/':'W','/hybrid-battery-replacement/':'R','/hybrid-battery-replacement-cost/':'C'})[location.pathname] || (location.pathname.startsWith('/jobs/') ? 'J' : 'O')
 const ref = document.referrer ? new URL(document.referrer).hostname : ''
 const source = q.has('gclid') || /^(cpc|paid|ppc)$/i.test(q.get('utm_medium')) ? 'AD'
  : q.get('utm_campaign')==='gbp' || q.get('utm_source')==='google_maps' ? 'MP'
  : /(^|\.)(chatgpt\.com|perplexity\.ai|claude\.ai|gemini\.google\.com)$/.test(ref) || q.get('utm_source')==='chatgpt.com' ? 'AI'
  : /(^|\.)(google\.com|bing\.com|duckduckgo\.com)$/.test(ref) ? 'SE'
  : ref && ref!==location.hostname ? 'RF' : 'UN'
 const key='gf_entry_v1'
 let code=entry+'-'+source
 try {
   const first=sessionStorage.getItem(key)
   if (/^[HPWRCJOTSL]-(AD|MP|AI|SE|RF|UN)$/.test(first)) code=first
   else sessionStorage.setItem(key,code)
 } catch {}
 window.goFixEntry=code
})()
// Preserve existing Ads attribution locally. Expire on the next visit after 90 days.
if (location.hostname==='gofixtoday.com' && !navigator.globalPrivacyControl) {
 const params = new URLSearchParams(location.search)
 if(params.get('gofix_debug')!=='1') try {
  const id=params.get('gclid')
  if(id) localStorage.setItem('gofix_gclid',JSON.stringify({v:id,t:Date.now()}))
  else if(Date.now()-Number(JSON.parse(localStorage.getItem('gofix_gclid'))?.t || 0)>=90*864e5) localStorage.removeItem('gofix_gclid')
 } catch {}
}

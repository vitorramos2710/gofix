const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const read = f => fs.readFileSync(f,'utf8')
const routes = [...read('sitemap.xml').matchAll(/<loc>https:\/\/gofixtoday.com(.*?)<\/loc>/g)].map(x=>x[1])
const page = u => u==='/'?'templates/home.html':u.slice(1)+(u.endsWith('/')?'index.html':'')
test('all 23 pages have unique canonicals, working internal destinations and one Clarity loader',()=>{
 assert.equal(new Set(routes).size,23)
 for(const u of routes){
  const s=read(page(u))
  assert.equal((s.match(/<h1\b/g)||[]).length,1,u)
  assert.equal((s.match(/rel="canonical"/g)||[]).length,1,u)
  assert.ok(s.includes('href="https://gofixtoday.com'+u+'"'),u)
  assert.equal((s.match(/id="gofix-measurement"/g)||[]).length,1,u)
  assert.doesNotMatch(s,/noindex|nofollow/)
  for(const [,link] of s.matchAll(/(?:src|href)="([^"]+)"/g)){
   const x=new URL(link,'https://gofixtoday.com'+u)
   if(x.host!=='gofixtoday.com')continue
   assert.ok(fs.existsSync(page(x.pathname)),u+' '+link)
   if(x.hash)assert.ok(read(page(x.pathname)).includes('id="'+x.hash.slice(1)+'"'),u+' '+link)
  }
 }
})
test('prices and coverage in the quiz agree with each visible model and structured offer',()=>{
 const prices=['$1,300','$1,300','$1,600','$1,500','$1,600']
 for(const route of routes.filter(u=>read(page(u)).includes('id="leadForm"'))){
  const s=read(page(route))
  assert.deepEqual([...s.matchAll(/data-price="([^"]+)"/g)].map(x=>x[1]),prices)
  const graph=JSON.parse(s.split('<script type="application/ld+json">')[1].split('</script>')[0])['@graph']
  for(const o of graph.find(x=>x['@type']==='Service')?.offers||[]){
   if(o.price===150){assert.match(s,/\$150 mobile visit/);continue}
   const [a,b]=o.name.match(/\d{4}–\d{4}/)[0].split('–')
   assert.ok(s.includes('data-first="'+a+'" data-last="'+b+'" data-price="$'+o.price.toLocaleString('en-US')+'"'))
  }
  assert.equal(graph.find(x=>x['@type']==='FAQPage').mainEntity.length,(s.split('id="faq"')[1].split('</section>')[0].match(/<details>/g)||[]).length)
 }
})
test('a search entry survives navigation without including any raw query or URL in its code',()=>{
 const vm=require('node:vm'), cache=new Map()
 const ctx={window:{},navigator:{},document:{referrer:'https://www.google.com/search?q=private'},location:{hostname:'gofixtoday.com',pathname:'/prius-battery-replacement/',search:''},URLSearchParams,URL,sessionStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)}}
 vm.runInNewContext(read('entry.js'),ctx)
 ctx.location.pathname='/'
 ctx.document.referrer='https://gofixtoday.com/prius-battery-replacement/'
 vm.runInNewContext(read('entry.js'),ctx)
 assert.equal(ctx.window.goFixEntry,'P-SE')
})
test('the home button reaches pricing and only photographed visits are shown',()=>{
 const s=read('templates/home.html')
 assert.match(s,/href="#options">See my options/)
 assert.doesNotMatch(s,/What does “Check Hybrid System” mean|class="moreJobs"/)
 assert.match(s,/href="\/hybrid-battery-replacement-cost\/">See prices by car/)
 for(const url of routes){
  const html=read(page(url))
  if(!html.includes('id="work"'))continue
  const work=html.split('id="work"')[1].split('</section>')[0]
  assert.equal((work.match(/<img /g)||[]).length,10)
  assert.doesNotMatch(work,/logCase|moreJobs/)
 }
})
test('Pasadena keeps the pack photo without repeating the lead form',()=>{
 const s=read('jobs/pasadena-prius-2008-hybrid-battery-replacement.html')
 assert.doesNotMatch(s,/pasadena-prius-2008.webp/)
 assert.match(s,/src="\/pasadena-pack-2008.jpg"/)
 assert.doesNotMatch(s,/id="leadForm"|id="work"/)
})
test('the warning guide comes before the diagnostic and both comparison modes exist',()=>{
 const s=read('check-hybrid-system-prius/index.html')
 assert.match(s,/Park safely first/)
 assert.ok(s.indexOf('id="warnings"')>0 && s.indexOf('id="warnings"')<s.indexOf('id="options"'))
 const swap=read('hybrid-battery-replacement/index.html')
 for (const choice of ['full','repair'])assert.ok(swap.includes('data-choice="'+choice+'"'))
 assert.match(swap,/src="\/battery\/module-repair.mp4"/)
})

test('both animation sources ship and desktop dismissal excludes mobile services',()=>{
  const html=read('hybrid-battery-replacement/index.html')
  for (const file of ['full-replacement','module-repair']) {
    assert.ok(html.includes('src="/battery/'+file+'.mp4"'))
    assert.ok(fs.statSync('battery/'+file+'.mp4').size>10000)
  }
  assert.doesNotMatch(read('menu.js'),/siteHeader details/)
  assert.match(read('templates/home.html'),/id="nextStep"/)
})
test('city guides have accurate service areas, first-touch attribution and working quiz links',()=>{
 const vm=require('node:vm')
 for(const [path,city,ref] of [['/westminster/','Westminster','T'],['/hawthorne/','Hawthorne','S'],['/service-areas/los-angeles.html','Los Angeles','L']]){
  const html=read(page(path))
  const link=html.match(/href="(\/\?service=[a-z]+#options)"/)[1]
  const cityInput={value:''}
  const init=read('pricing.js').split('  const requestedArea')[1].split('  const other')[0]
  vm.runInNewContext('const requestedArea'+init,{location:new URL(link,'https://example.org'),URLSearchParams,city:cityInput})
  assert.equal(cityInput.value,city)
  if(ref!=='L'){
    const schema=JSON.parse(html.split('<script type="application/ld+json">')[1].split('</script>')[0])
    assert.equal(schema.areaServed.name,city+', CA')
    assert.equal(schema['@type'],'Service')
    assert.match(read('templates/home.html'),new RegExp('href="'+path+'"'))
  }
  const cache=new Map(),ctx={window:{},navigator:{},document:{referrer:'https://www.google.com/'},location:{hostname:'gofixtoday.com',pathname:path,search:''},URLSearchParams,URL,sessionStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)}}
  vm.runInNewContext(read('entry.js'),ctx)
  ctx.location.pathname='/'
  vm.runInNewContext(read('entry.js'),ctx)
  assert.equal(ctx.window.goFixEntry,ref+'-SE')
 }
})

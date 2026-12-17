const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const read = f => fs.readFileSync(f,'utf8')
const routes = [...read('sitemap.xml').matchAll(/<loc>https:\/\/gofixtoday.com(.*?)<\/loc>/g)].map(x=>x[1])
const page = u => u==='/'?'templates/home.html':u.slice(1)+(u.endsWith('/')?'index.html':'')
test('all 21 pages have unique canonicals, working internal destinations and one Clarity loader',()=>{
 assert.equal(new Set(routes).size,21)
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

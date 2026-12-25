const test = require('node:test')
const assert = require('node:assert/strict')
const home = require('../api/home')
const fs = require('node:fs')
const http = require('node:http')
test('personalized initial response, fallback, encoding and cache isolation', async t=>{
 const server = http.createServer(home)
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 t.after(()=>server.close())
 for(const [city,region,country,query,want,source] of [
  ['Anaheim','CA','US','?city=irvine','Irvine','campaign'],
  ['Huntington%20Beach','CA','US','','Huntington Beach','ip'],
  ['Garden+Grove','CA','US','','Garden Grove','ip'],
  ['Los%20Angeles','CA','US','','','default'],
  ['Orange','TX','US','','','default'],
  ['Orange','CA','CA','','','default'],
  ['San Diego','CA','US','','','default'],
  ['%ZZ','CA','US','','','default'],
  ['','','','?city=long-beach','Long Beach','campaign'],
  ['','','','?city=%3Cscript%3E','','default'],
  ['','','','','','default']
 ]){
  const headers=city?{'x-vercel-ip-country':country,'x-vercel-ip-country-region':region,'x-vercel-ip-city':city}:{}
  const res=await fetch('http://127.0.0.1:'+server.address().port+'/'+query,{headers})
  assert.equal(res.status,200)
  assert.equal(res.headers.get('cache-control'),'private, no-store')
  const html=await res.text()
  assert.ok(html.includes('data-via="'+source+'" data-town="'+want+'">'+(want?want+', CA':'Southern California')+'</span>'))
  assert.doesNotMatch(html,/navigator.geolocation|noindex|\/api\/history|\/api\/intent/)
  console.log(city||query||'missing',source,want||'Southern California')
 }
})
test('root resolves through Vercel and all public assets exist',()=>{
 const config=require('../vercel.json')
 assert.equal(config.rewrites[0].destination,'/api/home')
 assert.ok(!fs.existsSync('index.html'))
 const sitemap=fs.readFileSync('sitemap.xml','utf8')
 const paths=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname)
 assert.equal(paths.length,32)
 assert.equal(new Set(paths).size,paths.length)
 assert.ok(fs.readFileSync('templates/home.html','utf8').includes('<!--service-lookup-->'))
 for (const p of ['/','/hybrid-battery-replacement-cost/','/p0a80/','/es/bateria-hibrida/','/jobs/','/check-hybrid-system-prius/']) assert.ok(paths.includes(p))
 const page=p=>p==='/'?'templates/home.html':p.slice(1)+(p.endsWith('/')?'index.html':'')
 const read=p=>fs.readFileSync(page(p),'utf8')
 for(const path of paths){
  const html=read(path)
  assert.match(html,/<link rel="canonical"/);
  assert.ok(html.includes('https://gofixtoday.com'+path))
  assert.doesNotMatch(html,/noindex|Camry|\/traffic.html/)
  for(const m of html.matchAll(/(?:src|href)="([^"]+)"/g)){
   const url=new URL(m[1],'https://gofixtoday.com'+path)
   if(url.host!=='gofixtoday.com')continue
   assert.ok(fs.existsSync(page(url.pathname)),path+' '+url.pathname)
   if(url.hash)assert.ok(read(url.pathname).includes('id="'+url.hash.slice(1)+'"'),path+' '+url.hash)
  }
  for(const m of html.matchAll(/<script(.*?)>([\s\S]*?)<\/script>/g)){
   if(m[1].includes('json'))JSON.parse(m[2])
   else new Function(m[2])
  }
 }
})

test('localized hero uses a known service area and no browser permissions',()=>{
 const both = require('../lib/service-places.json')
 const places = {...both.losAngeles,...both.other}
 const codes = Object.values(places).flat()
 assert.equal(codes.length,new Set(codes).size)
 function check(city,zip,want,via='default',query='',region='CA'){
   let body
   home({method:'GET',url:'/'+query,headers:{'x-vercel-ip-country':'US','x-vercel-ip-country-region':region,
     'x-vercel-ip-city':city,'x-vercel-ip-postal-code':zip}},
     {setHeader(){},end(s){body=s}})
   assert.ok(body.includes('data-via="'+via+'" data-town="'+want+'">'+(want?want+', CA':'Southern California')+'</span>'),city+' '+zip+' '+want)
   assert.doesNotMatch(body,/navigator.geolocation|serviceAreaEdit|areaEntry|Change service area|Set service area/)
 }
 for(const [name,zips] of Object.entries(places)){
   assert.match(name,/^[A-Za-z ñ]+$/u)
   check('', '', name, 'campaign', '?city='+encodeURIComponent(name))
   for(const zip of zips) check('', '', name, 'campaign', '?zip='+zip)
 }
 for(const zip of ['90045','90291','90094','90024','90292','90001']){
   check('Los Angeles',zip,'','default')
 }
 check('US','90045','','default')
 check('Los Angeles','90045','','default','?city=US')
 check('Los Angeles','90045','Anaheim','campaign','?city=anaheim')
 check('Westchester','90045','','default')
 check('Westchester','90291','','default')
 check('','90045','','default')
 check('Westchester','90045','Venice Beach','campaign','?city=venice-beach')
 check('Westchester','90045','Venice Beach','campaign','?zip=90291')
 check('Westchester','90045','','default','?city=%3Cscript%3E')
 check('Los Angeles','90401','Santa Monica','ip_zip')
 check('Los Angeles','92801','Anaheim','ip_zip')
 check('US','92802-1234','Anaheim','ip_zip')
 check('Anaheim%20Hills','92808','Anaheim','ip')
 check('Anaheim','99999','Anaheim','ip')
 check('Anaheim','92802x','Anaheim','ip')
 check('','92802x','','default')
 check('Anaheim','','Anaheim','ip')
 for(const code of places.Anaheim){
   check('Anaheim',code,'Anaheim','ip')
   check('',code,'Anaheim','ip_zip')
 }
 check('Anaheim','90045','','default')
 check('Anaheim','92802','Long Beach','campaign','?city=long-beach')
 check('Santa Monica','90401','Santa Monica','ip')
 check('','90401','Santa Monica','ip_zip')
 check('Santa Monica','90291','','default')
 check('Los Angeles','90001','Venice Beach','campaign','?city=venice-beach')
 check('Los Angeles','','Santa Monica','campaign','?zip=90405')
 check('San Diego','90291','','default')
 check('Los Angeles','90291','','default','','TX')
 check('','90291<script>','','default')
})

test('new Prius jobs keep the requested order, photos and case-specific warranties',()=>{
 const landing=fs.readFileSync('templates/home.html','utf8')
 const sitemap=fs.readFileSync('sitemap.xml','utf8')
 let prev=-1
 for(const [slug,service,years] of [['stanton','replacement',0],['anaheim','replacement',3],['long-beach','repair',0]]){
  const path='jobs/'+slug+'-prius-hybrid-battery-'+service+'.html'
  const pos=landing.indexOf('href="/'+path+'"')
  assert.ok(pos>prev)
  prev=pos
  const html=fs.readFileSync(path,'utf8'),url='https://gofixtoday.com/'+path
  const data=JSON.parse(html.split('application/ld+json">')[1].split('</script>')[0])['@graph'].find(x=>x['@type']==='WebPage')
  const article=html.split('<article')[1].split('</article>')[0]
  assert.equal(data.url,url)
  assert.equal(data.image,'https://gofixtoday.com/'+slug+'-prius.webp')
  assert.ok(sitemap.includes('<loc>'+url+'</loc>')&&html.includes('rel="canonical" href="'+url+'"'))
  assert.ok(fs.existsSync(slug+'-prius.webp')&&html.includes('src="/'+slug+'-prius.webp"'))
  assert.equal(article.match(/([0-9]+)-year warranty/)?.[1]||'0',String(years))
  if(service==='repair'){
    assert.match(article,/3-month warranty/)
    assert.match(data.description,/3-month repair warranty/)
    assert.doesNotMatch(article,/1-year/)
  }
  assert.doesNotMatch(article,/Garden Grove|2015 Toyota Prius/)
 }
})

test('network coordinates only fill gaps inside service cities',()=>{
 const {resolvePlace}=require('../lib/location')
 const estimate=(city='',zip='',lat='33.8366',lon='-117.9143',region='CA')=>
   resolvePlace(new URLSearchParams(),{'x-vercel-ip-country':'US','x-vercel-ip-country-region':region,
     'x-vercel-ip-city':city,'x-vercel-ip-postal-code':zip,'x-vercel-ip-latitude':lat,'x-vercel-ip-longitude':lon})
 for (const name of ['Los Angeles','US','','Southern California']) {
   assert.deepEqual(estimate(name),{town:'Anaheim',via:'ip_grid'})
 }
 assert.equal(estimate('Anaheim','90045').town,'')
 assert.equal(estimate('Los Angeles','90045').town,'')
 assert.equal(estimate('','','bogus').town,'')
 assert.equal(estimate('','','33.8366','-117.9143','TX').town,'')
 assert.equal(estimate('','','0','0').town,'')
 assert.equal(estimate('','90401').town,'Santa Monica')
})

test('all ten featured jobs are visible in county lists without expanding a menu',()=>{
 const work=fs.readFileSync('templates/home.html','utf8').split('id="work"')[1].split('</section>')[0]
 assert.doesNotMatch(work,/<details| hidden/)
 const groups=work.split('<h3>').slice(1)
 assert.equal(groups.length,2)
 assert.match(groups[0],/^Orange County/)
 assert.match(groups[1],/^Los Angeles County/)
 assert.deepEqual(groups.map(g=>g.match(/class="localCase"/g).length),[4,6])
 assert.equal(new Set([...work.matchAll(/href="(\/jobs\/[^"]+)"/g)].map(m=>m[1])).size,10)
})

test('local service pages have distinct canonical URLs, FAQs and the quiz open on year',()=>{
 const site='https://gofixtoday.com'
 for(const route of ['/service-areas/orange-county.html','/prius-v-battery-replacement/']){
  const html=fs.readFileSync(route.slice(1)+(route.endsWith('/')?'index.html':''),'utf8')
  assert.ok(html.includes('rel="canonical" href="'+site+route+'"'))
  const graph=JSON.parse(html.split('application/ld+json">')[1].split('</script>')[0])['@graph']
  assert.equal(graph.find(x=>x['@type']==='WebPage').url,site+route)
  for(const q of graph.find(x=>x['@type']==='FAQPage').mainEntity)
   assert.ok(html.includes('<summary>'+q.name+'</summary><p>'+q.acceptedAnswer.text+'</p>'))
  assert.equal(html.match(/<h1>/g).length,1)
  assert.match(html,/id="trayYear" class="tray" tabindex="-1">/)
  assert.equal(html.match(/data-year="/g).length,11)
  assert.ok(fs.readFileSync('templates/home.html','utf8').includes('href="'+route+'"'))
 }
})

test('booking defaults match the page and never infer a city from the county',()=>{
 const wagon=fs.readFileSync('prius-v-battery-replacement/index.html','utf8')
 const county=fs.readFileSync('service-areas/orange-county.html','utf8')
 assert.match(wagon,/value="Prius V" aria-describedby="errVehicle" checked/)
 assert.doesNotMatch(wagon,/value="Prius C" aria-describedby="errVehicle" checked/)
 assert.match(county,/id="fCity"[^>]+value=""/)
 assert.doesNotMatch(county,/data-city="/)
 const profile=require('../vercel.json').redirects.find(x=>x.source==='/review')
 assert.ok(fs.readFileSync('templates/home.html','utf8').includes('href="'+profile.destination+'"'))
})

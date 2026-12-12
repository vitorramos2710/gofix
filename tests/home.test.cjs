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
  ['Anaheim','CA','US','?city=irvine','Anaheim','ip'],
  ['Huntington%20Beach','CA','US','','Huntington Beach','ip'],
  ['Garden+Grove','CA','US','','Garden Grove','ip'],
  ['Los%20Angeles','CA','US','','Los Angeles','ip'],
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
 assert.equal(paths.length,15)
 const page=p=>p==='/'?'templates/home.html':p.slice(1)+(p.endsWith('/')?'index.html':'')
 const read=p=>fs.readFileSync(page(p),'utf8')
 for(const path of paths){
  const html=read(path)
  if(path!=='/'&&!path.endsWith('/'))continue
  assert.ok(html.includes('https://gofixtoday.com'+path))
  assert.doesNotMatch(html,/noindex|Camry|\/traffic.html/)
  for(const m of html.matchAll(/(?:src|href)="([^"]+)"/g)){
   const url=new URL(m[1],'https://gofixtoday.com'+path)
   if(url.host!=='gofixtoday.com')continue
   assert.ok(fs.existsSync(page(url.pathname)),path+' '+url.pathname)
   if(url.hash)assert.ok(read(url.pathname).includes('id="'+url.hash.slice(1)+'"'),path+' '+url.hash)
  }
  for(const m of html.matchAll(/<script(.*?)>([\s\S]*?)<\/script>/g)){
   if(m[1].includes('ld+json'))JSON.parse(m[2])
   else new Function(m[2])
  }
 }
})

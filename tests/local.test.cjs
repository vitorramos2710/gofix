const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const read = f => fs.readFileSync(f,'utf8')
const cities=['garden-grove','long-beach','hawthorne','westminster','huntington-beach','irvine','san-fernando-valley']
test('City pages have distinct search copy, relevant SMS, and a matching booking city',()=>{
 const titles=new Set(),descriptions=new Set()
 for (const slug of cities) {
  const html=read(slug+'/index.html')
  const city=slug.split('-').map(x=>x[0].toUpperCase()+x.slice(1)).join(' ')
  const title=html.match(/<title>(.*?)<\/title>/)[1].replaceAll('&amp;', '&')
  const desc=html.match(/name="description" content="([^"]+)"/)[1]
  assert.ok(title.includes(city)&&desc.includes(city))
  titles.add(title); descriptions.add(desc)
  const graph=JSON.parse(html.split('application/ld+json">')[1].split('</script>')[0])['@graph']
  assert.equal(graph.find(x=>x['@type']==='WebPage').name,title)
  assert.ok(html.includes('data-city="'+city+'"'))
  assert.ok(decodeURIComponent(html.match(/href="sms:([^"]+)" data-place="hero"/)[1]).includes(city))
  assert.equal((html.match(/<h1>/g)||[]).length,1)
  for(const q of graph.find(x=>x['@type']==='FAQPage').mainEntity) assert.ok(html.includes('<summary>'+q.name+'</summary><p>'+q.acceptedAnswer.text+'</p>'))
  assert.ok(html.includes('class="localRates"') && html.includes('data-place="other_year"'))
 }
 assert.equal(titles.size,cities.length);assert.equal(descriptions.size,cities.length)
})
test('Fifteen case studies offer SMS and matching city links where available',()=>{
 const cases=fs.readdirSync('jobs').filter(f=>f.endsWith('.html')&&f!=='index.html')
 assert.equal(cases.length,15)
 for(const f of cases){
  const html=read('jobs/'+f)
  assert.ok(html.includes('data-place="job_local"'))
  for(const city of cities) if(f.startsWith(city+'-'))assert.ok(html.includes('/'+city+'/?model=Prius#options'))
 }
})
test('Service area paragraphs are specific to each of ten services',()=>{
 const pages=fs.readdirSync('.').map(d=>d+'/index.html').filter(f=>fs.existsSync(f)).map(read)
 const blocks=pages.filter(h=>!h.includes('localHero')&&h.includes('cols localRoute'))
 assert.equal(blocks.length,10)
 for(const county of ['Orange County','Los Angeles County']){
  const paragraphs=blocks.map(h=>h.split('cols localRoute')[1].split(' in '+county+'</h2><p>')[1].split('</p>')[0])
  assert.equal(new Set(paragraphs).size,10)
 }
})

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
  if (slug === 'san-fernando-valley') {
    assert.match(html,/data-region="San Fernando Valley"/)
    assert.match(html,/id="fCity"[^>]*value=""/)
    assert.doesNotMatch(html,/data-city="/)
    assert.match(html,/data-city-pick="Sylmar"/)
  } else assert.ok(html.includes('data-city="'+city+'"'))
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

test('All standard Prius years select one price row and draft the correct SMS',()=>{
  const html=read('hybrid-battery-replacement-cost/index.html')
  const rows=[...html.matchAll(/<th scope="row">([^<]+)<\/th><td>([^<]+)/g)].map(([,th,td])=>{
    const row={th,td,classList:{toggle(_,active){row.active=active}}}
    return row
  })
  const years=[...html.split('id="quoteYear"')[1].split('</select>')[0].matchAll(/<option>(\d{4})/g)].map(m=>m[1])
  assert.equal(years.length,12)
  const picker={hidden:true},link={href:'initial'},status={}
  const select={value:'',closest:()=>picker,addEventListener(_,fn){this.change=fn}}
  const js=read('assets/site.js')
  require('node:vm').runInNewContext(js.slice(js.indexOf('const quoteYear ='),js.indexOf("document.addEventListener('click'")),{
    $:(s,r)=>s==='#quoteYear'?select:s==='[role=status]'?status:s.startsWith('a[')?link:{textContent:r[s]},
    $$:()=>rows,smsHref:s=>s,track:()=>{}
  })
  assert.equal(picker.hidden,false)
  for(const year of years){
    select.value=year;select.change()
    assert.equal(rows.filter(r=>r.active).length,1)
    assert.ok(link.href.includes(year+' Prius'))
    assert.ok(status.textContent.includes('$1,300 installed'))
  }
  select.value='';select.change();assert.equal(link.href,'initial')
})
test('City actions, diagnostic facts and FAQ schema remain consistent',()=>{
 const page=read('irvine/index.html')
 for(const place of ['work','home'])assert.ok(page.includes('data-place="irvine_'+place+'"'))
 const job=read('jobs/east-hollywood-prius-hybrid-battery-diagnostic.html')
 assert.match(job,/<dd>Hybrid battery diagnostic<\/dd>/)
 assert.doesNotMatch(job,/replaced the hybrid battery on site/)
 assert.ok(read('sitemap.xml').includes('east-hollywood-prius-hybrid-battery-diagnostic.html'))
 const html=read('hybrid-battery-replacement/index.html')
 const faq=JSON.parse(html.split('application/ld+json">')[1].split('</script>')[0])['@graph'].find(x=>x['@type']==='FAQPage')
 const q=faq.mainEntity.find(q=>q.name.includes('battery dies'))
 assert.ok(html.includes('<summary>'+q.name+'</summary><p>'+q.acceptedAnswer.text+'</p>'))
})

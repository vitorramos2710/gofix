const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const html = require('node:fs').readFileSync('templates/home.html','utf8')
const js = require('node:fs').readFileSync('assets/site.js','utf8')
const loader = html.split('<script id="gofix-measurement">')[1].split('</script>')[0]
function run(hostname='gofixtoday.com', search='', gpc=false) {
  const tags=[], hits=[]
  const ctx={location:{hostname,search},navigator:{globalPrivacyControl:gpc},URLSearchParams,
    document:{querySelector:()=>null, createElement:()=>({}),head:{appendChild:t=>tags.push(t.src)},getElementById:()=>({dataset:{}})},
    window:{gtag:(...args)=>hits.push(args)},record(){},TEST_MODE:false,LIVE:hostname==="gofixtoday.com",PRIVATE:gpc}
  vm.runInNewContext(loader,ctx)
  vm.runInNewContext(loader,ctx)
  return {tags,hits,ctx}
}
test('one GoFix Clarity tag, no previews, debug or GPC',()=>{
  assert.deepEqual(run().tags,['https://www.clarity.ms/tag/zsr5hp0d5y'])
  for(const sample of [run('example.vercel.app'),run(undefined,'?gofix_debug=1'),run(undefined,'',true)]) assert.equal(sample.tags.length,0)
})
test('Clarity receives event names only, never the quiz details',()=>{
  const {ctx,hits}=run()
  vm.runInNewContext('function track(name, data) {'+js.split('function track(name, data) {')[1].split('function convert(')[0],ctx)
  const names=['form_start','quiz_complete','message_click','call_click','review_profile_click','map_city_select','quiz_error']
  for(const name of [...names,'unknown']) ctx.track(name,{city:'Private'})
  assert.deepEqual(Array.from(ctx.window.clarity.q, args=>Array.from(args)),names.map(n=>['event',n]))
  assert.ok(!hits.some(h=>h[1]==='conversion'||h[1]==='quiz_error'))
  assert.match(html,/id="leadForm" data-clarity-mask="true"/)
  assert.doesNotMatch(js,/sendBtn\.setAttribute\('href'/)
  assert.match(js,/var href = smsHref\(buildMessage\(\)\)/)
})
test('contact links use active channels across public pages',()=>{
  const fs = require('node:fs')
  const pages = fs.readdirSync('.', { recursive:true }).filter(p => p.endsWith('.html') && !p.includes('node_modules'))
  assert.ok(pages.includes('templates/home.html'))
  for(const path of pages) assert.doesNotMatch(fs.readFileSync(path,'utf8'),/whatsapp|wa\.me\//i,path)
  assert.match(html,/href="sms:/)
  assert.match(html,/href="tel:/)
  assert.doesNotMatch(js,/whatsapp_click/)
})
test('diagnostic keeps all three examples and booking without a canvas',()=>{
  const page=require('node:fs').readFileSync('hybrid-battery-diagnostic/index.html','utf8')
  assert.equal((page.match(/of 28 weak in this example/g)||[]).length,3)
  assert.doesNotMatch(page,/<canvas/)
  assert.match(page,/id="leadForm"/)
  assert.match(page,/href="#options"/)
})

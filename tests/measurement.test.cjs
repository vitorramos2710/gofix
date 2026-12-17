const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const html = require('node:fs').readFileSync('templates/home.html','utf8')
const loader = html.split('<script id="gofix-measurement">')[1].split('</script>')[0]
function run(hostname='gofixtoday.com', search='', gpc=false) {
  const tags=[], hits=[]
  const ctx={location:{hostname,search},navigator:{globalPrivacyControl:gpc},URLSearchParams,
    document:{querySelector:()=>null, createElement:()=>({}),head:{appendChild:t=>tags.push(t.src)},getElementById:()=>({dataset:{}})},
    window:{gtag:(...args)=>hits.push(args)},record(){},TEST_MODE:false}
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
  const js=require('node:fs').readFileSync('pricing.js','utf8')
  vm.runInNewContext(js.split('\n').find(s=>s.includes('const report ='))+'; report("quote_sms_intent",{city:"Private"})',ctx)
  assert.deepEqual(Array.from(ctx.window.clarity.q, args=>Array.from(args)),[['event','quote_sms_intent']])
  assert.ok(!hits.some(h=>h[1]==='conversion'))
  assert.match(html,/id="leadForm" data-clarity-mask="true"/)
  assert.doesNotMatch(js,/gtag\('event',\s*'conversion'|sendBtn\.setAttribute\('href'/)
  assert.match(js,/window.location.href = sms\(message.value\)/)
})

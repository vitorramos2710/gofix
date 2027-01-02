const test=require('node:test')
const assert=require('node:assert/strict')
const read=p=>require('node:fs').readFileSync(p,'utf8')
test('Each page uses each job photo once, no borrowed city covers',()=>{
 for(const [,url] of read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)){
  const path=new URL(url).pathname
  const s=read(path==='/'?'templates/home.html':path.slice(1)+(path.endsWith('/')?'index.html':''))
  const pics=[...s.matchAll(/<img [^>]*?src="\/([^/"]+\.(?:webp|jpg))"/g)].map(m=>m[1])
  assert.equal(new Set(pics).size,pics.length,url)
  if(['/irvine/','/hawthorne/','/westminster/'].includes(path)){
   assert.ok(s.includes('property="og:image" content="https://gofixtoday.com/assets/img/og.jpg"'))
   assert.doesNotMatch(s,/class="heroShot"/)
  }
 }
})
test('Buyer page has a dedicated intake, matching FAQ and route pricing',()=>{
 const s=read('pre-purchase-hybrid-battery-inspection/index.html')
 assert.match(s,/From \$150 locally/)
 assert.match(s,/id="buyerForm"/)
 assert.doesNotMatch(s,/leadForm|whatsapp|wa\.me/i)
 const faq=JSON.parse(s.split('application/ld+json">')[1].split('</script>')[0])['@graph'].find(x=>x['@type']==='FAQPage')
 for(const q of faq.mainEntity)assert.ok(s.includes('<summary>'+q.name+'</summary><p>'+q.acceptedAnswer.text+'</p>'))
})
test('Buyer hands off an encoded draft only on submit, respects debug mode',()=>{
 const js=read('assets/site.js').split("const buyer = ")[1].split("const form =")[0]
 for(const debug of [true,false]){
  let submit
  const form={addEventListener:(event,fn)=>{assert.equal(event,'submit');submit=fn},querySelectorAll:()=>['2017 Prius','Orange & Main',''].map(value=>({value}))}
  const location={}
  require('node:vm').runInNewContext('const buyer = '+js,{$:id=>id==='#buyerForm'?form:{},smsHref:encodeURIComponent,TEST_MODE:debug,track:()=>{},convert:()=>{},location})
  assert.equal(location.href,undefined)
  submit({preventDefault(){}})
  if(debug)assert.equal(location.href,undefined)
  else assert.match(decodeURIComponent(location.href),/2017 Prius\nMeeting city or ZIP: Orange & Main$/)
 }
})

const fs = require('node:fs')
const path = require('node:path')
const html = fs.readFileSync(path.join(process.cwd(),'templates/home.html'),'utf8')
const cities=["Santa Clarita", "Van Nuys", "Burbank", "Glendale", "Pasadena", "Los Angeles", "Santa Monica", "Malibu", "Culver City", "Inglewood", "Downey", "Whittier", "Long Beach", "Torrance", "Thousand Oaks", "Fullerton", "Anaheim", "Garden Grove", "Westminster", "Santa Ana", "Huntington Beach", "Costa Mesa", "Irvine", "Lancaster", "Sylmar", "Stanton", "Orange", "Lomita", "Buena Park", "Yorba Linda", "Bellflower"]
function known(v){return cities.find(c=>c.toLowerCase()===String(v||'').trim().replace(/[-+]/g,' ').toLowerCase())}

module.exports = function home(req,res) {
  const headers = req.headers
  const california = headers['x-vercel-ip-country'] === 'US' &&
    headers['x-vercel-ip-country-region'] === 'CA'
  let estimate
  if (california) {
    try {
      estimate = known(decodeURIComponent(headers['x-vercel-ip-city'] || ''))
    } catch { /* Ignore malformed location data. */ }
  }
  const campaign = known(new URL(req.url, 'https://gofixtoday.com').searchParams.get('city'))
  const town = estimate || campaign || ''
  const via = estimate ? 'ip' : campaign ? 'campaign' : 'default'
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.end(req.method === 'HEAD' ? '' : html.replace(
    'data-via="default" data-town="">Southern California</span>',
    'data-via="'+via+'" data-town="'+town+'">'+(town ? town+', CA' : 'Southern California')+'</span>'
  ))
}

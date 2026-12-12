const fs = require('node:fs')
const path = require('node:path')
const html = fs.readFileSync(path.join(process.cwd(),'templates/home.html'),'utf8')
const { resolvePlace } = require('../lib/location')

module.exports = function home(req,res) {
  const {town,via} = resolvePlace(req.headers, new URL(req.url, 'https://gofixtoday.com').searchParams)
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.end(req.method === 'HEAD' ? '' : html.replace(
    'data-via="default" data-town="">Southern California</span>',
    'data-via="'+via+'" data-town="'+town+'">'+(town ? town+', CA' : 'Southern California')+'</span>'
  ))
}

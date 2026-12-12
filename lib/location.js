// Local lookup only. Postal city names are approximate service labels, not boundaries.
// Sources: github.com/millbj92/US-Zip-Codes-JSON, 2024 Census ZCTA Gazetteer,
// LA City Office of Finance ZIP directory. Empty arrays allow names only.
const {losAngeles,other} = require('./service-places.json')
const places = {...losAngeles,...other}
const key = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .toLowerCase().replace(/[+\s-]+/g,' ').trim()
const names = new Map(Object.keys(places).map(name => [key(name), name]))
for (const [alias,place] of Object.entries({
  venice:'Venice Beach', la:'Los Angeles', dtla:'Downtown Los Angeles',
  'n hollywood':'North Hollywood', 'w hollywood':'West Hollywood',
  'w los angeles':'West Los Angeles', 'silverlake':'Silver Lake'
})) names.set(alias,place)
const byZip = new Map(Object.entries(places).flatMap(([name,zips])=>zips.map(zip=>[zip,name])))
function resolvePlace(headers, params) {
  const campaign = names.get(key(params.get('city'))) || byZip.get(params.get('zip'))
  const inCA = headers['x-vercel-ip-country']==='US' && headers['x-vercel-ip-country-region']==='CA'
  let raw = ''
  if (inCA) {
    try { raw = key(decodeURIComponent(headers['x-vercel-ip-city'] || '')) }
    catch { /* ignore malformed city */ }
  }
  const city = names.get(raw)
  const zip = inCA && byZip.get(headers['x-vercel-ip-postal-code'])
  // Do not replace a specific city with an unrelated IP ZIP or campaign.
  if (city && city !== 'Los Angeles') return {town:city,via:'ip'}
  if (city === 'Los Angeles' || !raw) {
    if (campaign) return {town:campaign,via:'campaign'}
    if (zip && zip !== city && (!city || Object.hasOwn(losAngeles,zip)))
      return {town:zip,via:'ip_zip'}
  }
  if (city) return {town:city,via:'ip'}
  if (campaign) return {town:campaign,via:'campaign'}
  return {town:'',via:'default'}
}
module.exports = {resolvePlace}

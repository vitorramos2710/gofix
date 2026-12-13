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
// Only use city-level estimates in our service area. Never infer a neighborhood
// from a generic LA carrier gateway or treat IP and ZIP as independent proof.
const automatic = new Set([
 'Anaheim','Aliso Viejo','Brea','Buena Park','Costa Mesa','Cypress','Dana Point',
 'Fountain Valley','Fullerton','Garden Grove','Huntington Beach','Irvine','La Habra',
 'La Palma','Laguna Beach','Laguna Hills','Laguna Niguel','Laguna Woods','Lake Forest',
 'Los Alamitos','Mission Viejo','Newport Beach','Orange','Placentia','Rancho Santa Margarita',
 'San Clemente','San Juan Capistrano','Santa Ana','Seal Beach','Stanton','Tustin',
 'Villa Park','Westminster','Yorba Linda','Agoura Hills','Alhambra','Arcadia','Artesia',
 'Azusa','Baldwin Park','Bell','Bellflower','Beverly Hills','Burbank','Calabasas','Carson',
 'Cerritos','Claremont','Compton','Covina','Culver City','Diamond Bar','Downey','Duarte',
 'El Monte','El Segundo','Gardena','Glendale','Glendora','Hawthorne','Hermosa Beach',
 'Inglewood','Lakewood','Lancaster','Lawndale','Lomita','Long Beach','Lynwood','Malibu',
 'Manhattan Beach','Monrovia','Montebello','Monterey Park','Norwalk','Palmdale','Paramount',
 'Pasadena','Pico Rivera','Pomona','Redondo Beach','San Dimas','San Fernando','San Gabriel',
 'San Marino','Santa Clarita','Santa Monica','South Gate','South Pasadena','Torrance',
 'Walnut','West Covina','West Hollywood','Whittier','Thousand Oaks','Westlake Village'
])
// 0.005-degree cells inside Census city boundaries (see tools/city-grid.py).
// These are network coordinates. Skip borders and conflicting city/ZIP data.
const grid = require('./city-grid.json')
function networkCity(headers) {
  const y = Math.floor(Number(headers['x-vercel-ip-latitude']) * 200)
  const x = Math.floor(Number(headers['x-vercel-ip-longitude']) * 200)
  if (!(y>=6600 && y<7100 && x>=-24000 && x<-23200)) return
  for (const [name,rows] of Object.entries(grid)) {
    const row = rows.find(r=>r[0]===y)
    if (!row) continue
    for (let i=1;i<row.length;i+=2) {
      if (x>=row[i] && x<row[i+1]) return name
    }
  }
}
function resolvePlace(params,headers={}) {
  const campaign = names.get(key(params.get('city'))) || byZip.get(params.get('zip'))
  if (campaign) return {town:campaign,via:'campaign'}
  const regional = {town:'',via:'default'}
  if (headers['x-vercel-ip-country']!=='US' || headers['x-vercel-ip-country-region']!=='CA') return regional
  let raw
  try { raw = key(decodeURIComponent(headers['x-vercel-ip-city'] || '')) }
  catch { return regional }
  const city = raw === 'anaheim hills' ? 'Anaheim' : names.get(raw)
  const postal = String(headers['x-vercel-ip-postal-code'] || '').trim()
  const zipTown = byZip.get(postal.match(/^(\d{5})(?:-\d{4})?$/)?.[1])
  if (automatic.has(city)) {
    if (zipTown && city !== zipTown) return regional
    return {town:city,via:'ip'}
  }
  // Carrier gateways sometimes return a generic metro or country label.
  // Only use a mapped service city, never a neighborhood, in that case.
  if (!raw || ['us','united states','california','southern california','orange county'].includes(raw) || city==='Los Angeles') {
    if (automatic.has(zipTown)) return {town:zipTown,via:'ip_zip'}
    if (!zipTown) {
      const town = networkCity(headers)
      if (town) return {town,via:'ip_grid'}
    }
  }
  return regional
}
const lookup = Object.fromEntries([...names,...byZip])
module.exports = {resolvePlace,lookup}

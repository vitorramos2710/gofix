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
// City and ZIP from the same public IP are not independent location signals.
// Reserve neighborhood-level copy for explicitly targeted links.
const districts = new Set([
  'Arleta','Atwater Village','Beverly Grove','Boyle Heights','Canoga Park',
  'Century City','Chatsworth','Downtown Los Angeles','Eagle Rock','East Hollywood',
  'Echo Park','Encino','Granada Hills','Harbor City','Hollywood','Hollywood Hills',
  'Koreatown','Los Feliz','Mar Vista','Mission Hills','North Hills','North Hollywood',
  'Northridge','Pacific Palisades','Pacoima','Palms','Panorama City','Playa Vista',
  'Playa del Rey','Porter Ranch','Rancho Park','Reseda','San Pedro','Sawtelle',
  'Sherman Oaks','Silver Lake','Studio City','Sun Valley','Sunland','Sylmar',
  'Tarzana','Toluca Lake','Tujunga','Valley Village','Van Nuys','Venice Beach',
  'West Adams','West Hills','West Los Angeles','Westchester','Westwood',
  'Westwood Village','Wilmington','Winnetka','Woodland Hills'
])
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
  if (campaign) return {town:campaign,via:'campaign'}
  if (city === 'Los Angeles' || districts.has(city)) return {town:'Los Angeles',via:'ip'}
  if (city) return {town:city,via:'ip'}
  if (!raw && zip) return {town:districts.has(zip) ? 'Los Angeles' : zip,via:'ip_zip'}
  return {town:'',via:'default'}
}
module.exports = {resolvePlace}

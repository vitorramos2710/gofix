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
// Carrier IP and IP ZIP are both estimates. Neither selects the service city.
function resolvePlace(params) {
  const town = names.get(key(params.get('city'))) || byZip.get(params.get('zip'))
  return town ? {town,via:'campaign'} : {town:'',via:'default'}
}
const lookup = Object.fromEntries([...names,...byZip])
module.exports = {resolvePlace,lookup}

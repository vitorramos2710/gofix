(()=>{
 window.validServiceCity=v=>/^(?:\d{5}|(?=.*\p{L}.*\p{L})[\p{L}\p{M} .'’,-]+)$/u.test(v.trim())
 const labels={'Red triangle of death':'Red triangle','Check hybrid system light':'Hybrid warning','Loss of MPG':'Low MPG',"Won't accelerate / limp mode":'Limp mode','P0A80 code':'P0A80','Just need a diagnostic':'Diagnostic'}
 window.quoteRef='GF-'+(window.goFixEntry ? window.goFixEntry+'-' : '')+crypto.randomUUID().slice(0,8).toUpperCase()
 window.quoteBody=({year,model,city,symptoms})=>{
 const msg=['Hi GoFix! When can you come?', 'Vehicle: '+[year,model].filter(Boolean).join(' '),'City: '+city.trim()]
 if(symptoms.length)msg.push('Issue: '+symptoms.map(n=>labels[n]||n).join(', '))
 return [...msg,'Ref: '+window.quoteRef].join('\n')
 }
})()

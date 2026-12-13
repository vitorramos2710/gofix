# U.S. Census 2024 cartographic boundaries, cb_2024_06_place_500k.zip
# Run at repo root with shapely 2, numpy and pyshp. Download from https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_06_place_500k.zip
# Keep only grid cells fully inside the city with a margin around the edges.
import shapefile,shapely,shapely.geometry,json,re,numpy as np
cities=re.findall("'([^']+)'",open('lib/location.js').read().split('const automatic = new Set([')[1].split('])')[0])
out={}
for f in shapefile.Reader('cb_2024_06_place_500k.zip').iterShapeRecords():
 n=f.record.NAME
 if n not in cities or f.record.NAMELSAD!=n+' city':continue
 g=shapely.geometry.shape(f.shape.__geo_interface__).buffer(-.002)
 if g.is_empty:continue
 shapely.prepare(g)
 a,b,c,d=np.array(g.bounds)*200
 rows=[]
 for y in range(int(b),int(d)):
  x=np.arange(int(np.floor(a)),int(c)+1)
  ok=shapely.contains(g,shapely.box(x/200,y/200,(x+1)/200,(y+1)/200))
  if ok.any():
   spans=np.flatnonzero(np.diff(np.r_[False,ok,False]))+x[0]
   rows.append([y,*spans.tolist()])
 if rows:out[n]=rows
open('lib/city-grid.json','w').write(json.dumps(out,separators=(',',':'))+'\n')
print(len(out),set(cities)-out.keys())

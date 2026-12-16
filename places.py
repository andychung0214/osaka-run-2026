"""Extract an ODbL POI subset, then associate street-facing signs and course junctions."""
import osmium,json,math,sys
import shapely as sh
from pathlib import Path
route=json.load(open('route.json'))
def xy(lat,lon):return (lon-route[0][2])*91400,(lat-route[0][1])*111200
path=sh.LineString([xy(a,b) for _,a,b,*_ in route])
shops=json.load(open('shops.json'))
points=[sh.Point(x,y) for _,x,y,_,_ in shops]
index=sh.STRtree(points)
signs={};crossings=[];sources=[]
for node in osmium.FileProcessor(sys.argv[1],osmium.osm.NODE).with_filter(osmium.filter.KeyFilter('name')):
 lat,lon=node.location.lat,node.location.lon
 if not (34.635<lat<34.714 and 135.46<lon<135.55):continue
 tag=node.tags
 name=tag.get('name:ja',tag['name'])
 x,y=xy(lat,lon)
 pt=sh.Point(x,y)
 if (tag.get('highway')=='traffic_signals' or tag.get('junction')=='yes') and pt.distance(path)<28:
    crossings.append([node.id,name,x,y])
 elif tag.get('shop') or tag.get('amenity') in ['fast_food','restaurant','cafe','bar','pub','ice_cream','pharmacy','bank']:
    j=int(index.nearest(pt))
    dist=pt.distance(points[j])
    if dist>9 or node.id==2597856632:continue
    m,u,v,a,w=shops[j]
    if (x-u)*math.sin(a)-(y-v)*math.cos(a)>3:continue
    if j not in signs or dist<signs[j][0]:
        signs[j]=[round(dist,1),node.id,name]
 else:continue
 sources.append([node.id,lat,lon,name])
candidates=[]
for i,(p,q) in enumerate(zip(path.coords,list(path.coords)[1:])):
 seg=sh.LineString([p,q])
 for uid,name,x,y in crossings:
    pt=sh.Point(x,y)
    if pt.distance(seg)>(28 if name=="東野田町" else 21):continue
    m=round(i*50+50*seg.project(pt,normalized=True))
    if m<=route[-1][0]:candidates.append([pt.distance(seg),m,name,uid])
junctions=[]
for _,m,name,uid in sorted(candidates):
    if any(abs(k-m)<(80 if n==name else 36) for k,n,_ in junctions):continue
    junctions.append([m,name,uid])
junctions.sort()
print(len(signs),len(junctions))
print(junctions[:14])
print(sorted((shops[k][0],*v) for k,v in signs.items() if shops[k][0]<2000))
json.dump([signs,junctions,sources],open('places.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))



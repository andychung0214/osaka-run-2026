from pathlib import Path
import shapely as s,json
from shapely.geometry import shape
from shapely.affinity import affine_transform
route=json.load(open('route.json'))
def transform(g):return affine_transform(g,[91400,0,0,111200,-91400*route[0][2],-111200*route[0][1]])
pts=[transform(s.Point(b,a)) for _,a,b,*_ in route]
path=s.LineString(pts)
rivers=[];names={}
for f in json.load(open('work/water.geojson',encoding='utf8')):
 g=transform(shape(f['geometry']))
 if g.geom_type=='Point':names[f['properties']['knj']]=g
 else:rivers.append(g.buffer(0))
water=s.union_all(rivers).intersection(path.buffer(225)).simplify(.8)
intervals=[]
for j,(a,b) in enumerate(zip(pts,pts[1:])):
 line=s.LineString([a,b])
 for part in s.get_parts(line.intersection(water)):
    if part.length<.3:continue
    start,end=[round(j*50+line.project(s.Point(c))/line.length*50) for c in [part.coords[0],part.coords[-1]]]
    if intervals and start-intervals[-1][1]<8:intervals[-1][1]=end
    else:intervals.append([start,end])
for start,end in intervals:
 p=pts[round((start+end)/100)]
 print(start,end,sorted((round(g.distance(p)),k) for k,g in names.items())[:2])
json.dump([[[round(x,1),round(y,1)] for x,y in g.exterior.coords] for g in s.get_parts(water) if g.area>80],open('water.json','w'))


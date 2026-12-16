import shapely as sh,json
from pathlib import Path
route=json.load(open('route.json'))
pts=[((b-route[0][2])*91400,(a-route[0][1])*111200) for _,a,b,*_ in route]
pts.insert(33,(518,1225))
first=sh.LineString(pts[:42])
later=sh.LineString(pts[41:])
corridor=later.buffer(3.15)
sh.prepare(corridor)
roads=[];items=[];count=0;hits=[]
for row in json.load(open('work/features.json')):
    name,h,q,uid=row
    poly=sh.Polygon(q).buffer(0)
    if not h:
        if poly.distance(first)<30:roads.append(poly)
    else:
        if first.intersects(poly): hits.append(uid)
        if corridor.intersects(poly):
            count+=1
            for part in sh.get_parts(poly.difference(corridor)):
                if part.area>4:items.append([name,h,list(part.simplify(.1).exterior.coords)[:-1],uid])
            continue
    items.append(row)
print('road gaps',first.difference(sh.union_all(roads)).length,'first conflicts',hits,'later clipped',count)
assert not hits
json.dump(items,open('work/playable.json','w'))


import re,json,shapely as sh
from pathlib import Path
route=json.load(open('route.json'))
def xy(lat,lon):return ((lon-route[0][2])*91400,(lat-route[0][1])*111200)
line=sh.LineString([xy(r[1],r[2]) for r in route])
first=sh.LineString(list(line.coords)[:44])
area=line.buffer(105).union(first.buffer(230))
sh.prepare(area)
items=[]
for path in sorted(Path('work/udx').glob('*/*.gml')):
    building=path.parent.name=='bldg'
    raw=path.read_bytes()
    for block in raw.split(b'<core:cityObjectMember>')[1:]:
        key=b'lod0FootPrint' if building else b'lod1MultiSurface'
        if key not in block:continue
        part=block.split(key,2)[1]
        h=re.search(rb'<bldg:measuredHeight[^>]*>([\d.]+)',block)
        if building and not h:continue
        for outer in re.findall(rb'<gml:exterior>(.*?)</gml:exterior>',part,re.S):
            coords=list(map(float,re.search(rb'<gml:posList[^>]*>(.*?)</gml:posList>',outer,re.S)[1].split()))
            pts=[xy(a,b) for a,b in zip(coords[::3],coords[1::3])]
            if len(pts)<4:continue
            poly=sh.Polygon(pts)
            if not area.intersects(poly):continue
            name=re.search(rb'<gml:name>(.*?)</gml:name>',block)
            name=name[1].decode() if name else ''
            if name and first.distance(poly)<180:print(name,poly.centroid.coords[0],first.project(poly.centroid),poly.distance(first),flush=True)
            if building and poly.intersects(line):
                print('conflict',name,round(line.project(poly.centroid)),flush=True)
            for p in sh.get_parts(poly.buffer(0).simplify(.35)):
                if p.area<3:continue
                items.append([name,float(h[1]) if building else 0,[[round(x,2),round(y,2)] for x,y in list(p.exterior.coords)[:-1]],block.split(b'gml:id="')[1].split(b'"')[0].decode()])
print(len(items))
json.dump(items,open('work/features.json','w'))


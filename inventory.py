"""Build the route-side PLATEAU review list without private track details."""
import csv,json,math
from pathlib import Path
import shapely as s
from shapely.ops import nearest_points
route=json.load(open('route.json'))
pts=[((b-route[0][2])*91400,(a-route[0][1])*111200) for _,a,b,*_ in route]
segments=[s.LineString([a,b]) for a,b in zip(pts,pts[1:])]
idx=s.STRtree(segments)
refs={r['name']:r['url'] for r in json.load(open('photos.json',encoding='utf8'))}
refs['大阪府庁舎']='https://commons.wikimedia.org/wiki/File:Osaka_Prefectural_Government_Main_Building_view_from_Osaka_Castle.jpg'
entries={}
for name,h,q,uid in json.load(open('work/features.json')):
 if not h:continue
 poly=s.Polygon(q).buffer(0)
 for i in idx.query(poly,predicate='dwithin',distance=60):
    line=segments[i]
    a,b=nearest_points(line,poly)
    dist=a.distance(b)
    m=min(round(i*50+line.project(a,normalized=True)*50),round(route[-1][0]))
    key=(uid,m//2000)
    if key in entries and dist>=entries[key][2]:continue
    x,y=poly.centroid.coords[0]
    heading=math.degrees(math.atan2(x-a.x,y-a.y))%360
    lat=route[0][1]+a.y/111200
    lon=route[0][2]+a.x/91400
    link=f'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint={lat:.7f},{lon:.7f}&heading={heading:.1f}'
    entries[key]=[m//2000+1,m,round(dist,2),uid,name,h,round(heading,1),refs.get(name,''),link,'待街景核對' if name not in refs else '部分立面照片投影，待街景核對']
rows=sorted(entries.values())
with open('docs/survey.csv','w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f)
 w.writerow(['賽段','GPS 公尺','最近距離公尺','PLATEAU ID','建築名稱','高度公尺','取景方位','照片來源','街景連結','進度'])
 w.writerows(rows)
print(len(rows),len(set(r[3] for r in rows)),len([r for r in rows if r[0]==1]),len(set(r[4] for r in rows if r[7])))


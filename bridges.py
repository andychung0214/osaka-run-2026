import re,json
from pathlib import Path
import shapely as s
ids=set()
for file in Path('work/udx/tran').glob('*.gml'):
 for row in file.read_bytes().split(b'<tran:Road gml:id="')[1:]:
    if re.search(rb'<uro:sectionType[^>]*>[37]<',row):ids.add(row.split(b'"')[0].decode())
roads=s.union_all([s.Polygon(p).buffer(0) for _,h,p,i in json.load(open('work/features.json')) if not h and i in ids])
route=json.load(open('route.json'))
def xy(r):return (r[2]-route[0][2])*91400,(r[1]-route[0][1])*111200
intervals=[]
for a,b in zip(route,route[1:]):
 line=s.LineString([xy(a),xy(b)])
 for chunk in s.get_parts(line.intersection(roads)):
    if chunk.length<1:continue
    start,end=[round(a[0]+line.project(s.Point(c))/line.length*(b[0]-a[0])) for c in [chunk.coords[0],chunk.coords[-1]]]
    if intervals and start-intervals[-1][1]<5:intervals[-1][1]=end
    else:intervals.append([start,end])
print([p for p in intervals if p[1]-p[0]>18])

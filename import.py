import csv,sys,json,datetime,xml.etree.ElementTree as ET
from pathlib import Path
sys.path.insert(0,str(Path.home()/'.codex/skills/race-course-rehearsal/scripts'))
from sample_route import distance
points=ET.parse(sys.argv[1]).findall('.//{*}trkpt')
rows=[list(map(float,r)) for r in list(csv.reader(open('stations.csv',encoding='utf-8-sig')))[1:]]
d=t=i=0
for p in points:
    loc=float(p.get('lat')),float(p.get('lon'))
    stamp=datetime.datetime.fromisoformat(p.findtext('{*}time')).timestamp()
    if not d and not i: start=stamp; last=loc
    length=distance(last,loc)
    while i<len(rows) and rows[i][0]<=d+length+.00001:
        rows[i].append(round(t+(stamp-start-t)*(rows[i][0]-d)/(length or 1),2))
        i+=1
    d+=length
    last=loc
    t=stamp-start
assert i==len(rows) and rows[-1][-1]==t
json.dump(rows,open('route.json','w'))
print(rows[0],rows[1],rows[-1])

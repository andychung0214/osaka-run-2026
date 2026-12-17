import json,math,collections,csv,requests
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
groups=collections.defaultdict(list)
for row in json.load(open('work/playable.json')):
 name,h,p,uid=row
 x,y=p[0]
 groups[name or f'{"Buildings" if h else "Roads"} {int(x//250)} {int(y//250)}'].append(row)
indices={r[3]:i for i,r in enumerate(sum(list(groups.values()),[])) if r[1]}
city=json.load(open('city.json'))
rows=list(csv.reader(open('docs/survey.csv',encoding='utf-8-sig')))
items=[];tiles=set();seen=set()
def tile(x,y):
 lat=34.68629437+y/1112000
 lon=135.52055064+x/914000
 return ((lon+180)/360*2**18,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)*2**17)
for r in rows[1:]:
 if r[0] not in ['1','2'] or r[9]!='待街景核對' or r[3] in seen:continue
 seen.add(r[3])
 if r[3] not in indices:print('missing',r[1]);continue
 i=indices[r[3]]
 name,h,p,tri=city[i]
 assert abs(h-float(r[5])*10)<=1
 points=[tile(x,y) for x,y in zip(p[::2],p[1::2])]
 for a in range(math.floor(min(x for x,y in points)),math.floor(max(x for x,y in points))+1):
  for b in range(math.floor(min(y for x,y in points)),math.floor(max(y for x,y in points))+1):tiles.add((a,b))
 items.append(dict(index=i,uid=r[3],at=int(r[1]),heading=float(r[6]),street=r[8],name=r[4] or r[3][5:13]))
print(len(tiles),len(items))
Path("roofs").mkdir(exist_ok=True)
def download(t):
 a,b=t
 file=Path(f'roofs/{a}-{b}.jpg')
 if file.exists():return
 resp=requests.get(f'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/18/{a}/{b}.jpg',timeout=20)
 assert resp.content[:2]==b'\xff\xd8',(t,resp.status_code)
 file.write_bytes(resp.content)
with ThreadPoolExecutor(3) as pool:list(pool.map(download,sorted(tiles)))
Path("roof-assets.js").write_text('export default [\n'+''.join(f'[{a},{b},require("./roofs/{a}-{b}.jpg")],\n' for a,b in sorted(tiles))+'];\n')
json.dump(items,open('roofs.json','w'),separators=(',',':'))
covered={item['uid'] for item in items}
with open('docs/survey.csv','w',newline='',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(rows[0][:12]+['屋頂航照'])
 for r in rows[1:]:w.writerow(r[:12]+['地理院 seamlessphoto Z18' if r[3] in covered else ''])

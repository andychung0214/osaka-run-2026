from pathlib import Path
import re,json,csv,collections,shapely as sh
route=json.load(open('route.json'))
def xy(a,b):return ((b-route[0][2])*91400,(a-route[0][1])*111200)
def points(s):
 v=list(map(float,s.split()))
 return [(*xy(a,b),h) for a,b,h in zip(v[::3],v[1::3],v[2::3])]
rows=list(csv.reader(open('docs/survey.csv',encoding='utf-8-sig')))
ids={r[3]:r for r in reversed(rows[1:])}
old=[row for row in json.load(open('work/playable.json')) if row[1] and row[3] in ids]
polys=[sh.Polygon(row[2]).buffer(0) for row in old]
index=sh.STRtree(polys)
line=sh.LineString([xy(a,b) for _,a,b,*_ in route])
def official(block):
    hit=re.search(rb'<uro:buildingID>([^<]+)',block)
    return hit[1].decode() if hit else None
original={}
for f in Path('work/udx/bldg').glob('*.gml'):
    if not (Path('work/new/udx/bldg')/f.name).exists():continue
    for block in f.read_bytes().split(b'<bldg:Building gml:id="')[1:]:
        original[block.split(b'"')[0].decode()]=official(block)
# A pair of newer buildings can replace a group only after union validation.
paired={}
found=[];miss=[];used=set()
for f in sorted(Path('work/new/udx/bldg').glob('*.gml')):
 t=f.read_bytes()
 refs={}
 for tex in t.split(b'<app:ParameterizedTexture>')[1:]:
    uri=tex.split(b'<app:imageURI>')[1].split(b'<')[0].decode()
    for key,uv in re.findall(rb'textureCoordinates ring="#([^"]+)">([^<]+)',tex):
        refs[key]=[uri,list(map(float,uv.split()))]
 for b in t.split(b'<bldg:Building gml:id="')[1:]:
    if b'WallSurface' not in b:continue
    newId=b.split(b'"')[0].decode()
    rings=[]
    for kind,block in re.findall(rb'<bldg:(WallSurface|RoofSurface|GroundSurface) [^>]*>(.*?)</bldg:\1>',b,re.S):
        for key,p in re.findall(rb'<gml:LinearRing gml:id="([^"]+)">\s*<gml:posList>([^<]+)',block):
            if key in refs:
                uri,uv=refs[key]
                pts=points(p)
                if len(pts)*2==len(uv) and len(pts)>=4:rings.append([kind.decode(),uri,pts[:-1],uv[:-2]])
    if not any(k=='WallSurface' for k,*_ in rings):continue
    footprint=re.search(rb'<bldg:lod0FootPrint>.*?<gml:posList>([^<]+)',b,re.S)
    if footprint:poly=sh.Polygon([p[:2] for p in points(footprint[1])]).buffer(0)
    else:poly=sh.MultiPoint([pt[:2] for _,_,pts,_ in rings for pt in pts]).convex_hull
    matches=[]
    for j in index.query(poly):
        other=polys[j]
        a=poly.intersection(other).area
        if a>0:matches.append((a/(poly.area+other.area-a),j))
    if not matches:continue
    overlap,j=max(matches)
    name,h,coords,uid=old[j]
    same=official(b) and official(b)==original.get(uid)
    code=official(b)
    pairs={'950638':('08d540aa','7483024c'),'950567':('f3120e9f','a0a4f6b4'),'950847':('1a3624e3','b243e64c','918a8231')}
    suffix=code.split('-')[-1] if code else ''
    pair=next((start for start in pairs if suffix in (start,str(int(start)+1))),None)
    if pair:
        group=paired.setdefault(pair,{})
        group[code]=(poly,rings,newId)
        if len(group)<2:continue
        keys=pairs[pair]
        indices=[next(k for k,r in enumerate(old) if r[3][5:13]==key) for key in keys]
        oldUnion=sh.union_all([polys[k] for k in indices])
        newUnion=sh.union_all([p for p,_,_ in group.values()])
        score=newUnion.intersection(oldUnion).area/newUnion.union(oldUnion).area
        assert score>.75 and all(newUnion.intersection(polys[l]).area/polys[l].area>.80 for l in indices)
        assert all(old[l][3] not in used for l in indices)
        for k,(tag,(p,faces,gid)) in zip(indices,sorted(group.items())):
            n,height,vertices,ref=old[k]
            base=min(pt[2] for _,_,pts,_ in faces for pt in pts)
            data=[[uri,[[round(x,2),round(y,2),round(v-base,2),round(uv[2*i],5),round(uv[2*i+1],5)] for i,(x,y,v) in enumerate(pts)]] for _,uri,pts,uv in faces]
            found.append(dict(merged=[old[l][3] for l in indices[2:]] if k==indices[0] else [],reviewed=tag,official=None,uid=ref,id=gid,match=round(score,4),at=int(ids[ref][1]),key=[round(height*10),round(vertices[0][0]*10),round(vertices[0][1]*10)],data=data,joint=[x[2] for x in group.values()],location=list(p.representative_point().coords[0])))
        used.update(old[l][3] for l in indices)
        continue
    reviewed={
        '27100-bldg-329322':('8aa84423','dfe14669','06b43820'),
        '27100-bldg-327592':('84be87e1','77324d9f'),
        '27100-bldg-327580':('eb5843d9','cb6f433f'),
        '27100-bldg-327160':('a62c04e5','0f1e9143'),
        '27100-bldg-326893':('ef09c209','840a130d','bf3a2971'),
        '27100-bldg-450215':('aecc9f32','1895c11d','e77dc1c5'),
        '27100-bldg-950742':('914cf882','402c3f68'),
        '27100-bldg-950575':('57caab22',),
        '27100-bldg-950570':('4520a1d2','7cd1fb82'),
        '27100-bldg-950608':('426fc652','836ae41e')
    }.get(official(b))
    parts=[]
    if reviewed:
        parts=[k for _,k in matches if old[k][3][5:13] in reviewed]
        assert j in parts and len(parts)==len(reviewed)
        union=sh.union_all([polys[k] for k in parts])
        overlap=poly.intersection(union).area/poly.union(union).area
        print(official(b),overlap)
        assert overlap>=.63 and all(poly.intersection(polys[k]).area/polys[k].area>=(.70 if code=='27100-bldg-327160' else .80) and old[k][3] not in used for k in parts)
        used.update(old[k][3] for k in parts if k!=j)
    if (not reviewed and overlap<.70 and not (same and overlap>=.55)) or uid in used or poly.distance(line)<2.8 or (not reviewed and ids[uid][7].startswith('https://commons')):
        miss.append((uid,overlap,ids[uid][1],name))
        continue
    z=min(p[2] for _,_,pts,_ in rings for p in pts)
    data=[]
    for kind,uri,pts,uv in rings:
        data.append([uri,[[round(x,2),round(y,2),round(v-z,2),round(uv[2*i],5),round(uv[2*i+1],5)] for i,(x,y,v) in enumerate(pts)]])
    found.append(dict(merged=[old[k][3] for k in parts if k!=j],reviewed=official(b) if reviewed else None,official=official(b) if same else None,uid=uid,id=newId,match=round(overlap,4),at=int(ids[uid][1]),key=[round(h*10),round(coords[0][0]*10),round(coords[0][1]*10)],data=data))
    used.add(uid)
print('found',len(found),collections.Counter(ids[e['uid']][0] for e in found),'miss',len(miss),miss[:4])
print('first',[(r['at'],r['match']) for r in found][:10])
json.dump(found,open('work/matched.json','w'),separators=(',',':'))

import sys
if "--audit" in sys.argv:sys.exit()
import shutil
city=json.load(open('city.json'))
Path('atlas').mkdir(exist_ok=True)
assets=[]
found.sort(key=lambda r:r['at'])
for b in found:
    matches=[i for i,(_,h,p,_) in enumerate(city) if h and all(abs(x-y)<=1 for x,y in zip(b['key'],[h,*p[:2]]))]
    assert len(matches)==1
    b['index']=matches[0]
    del b['key']
    r=ids[b['uid']]
    b['street']=r[8]
    b['label']=r[4] or r[3][5:13]
    uri,=set(d[0] for d in b['data'])
    filename='atlas/'+Path(uri).name
    assert filename not in assets
    assets.append(filename)
    shutil.copyfile(Path('work/new/udx/bldg')/uri,filename)
    b['data']=[p for _,p in b['data']]
    p=city[b['index']][2]
    center=sh.Polygon([(x/10,y/10) for x,y in zip(p[::2],p[1::2])]).representative_point()
    b['center']=b.pop('location',[round(center.x,2),round(center.y,2)])
byId={uid:b for b in found for uid in [b['uid'],*b['merged']]}
for b in found:
    b['extra']=[]
    for uid in b['merged']:
        _,h,p,_=next(row for row in old if row[3]==uid)
        key=[round(h*10),round(p[0][0]*10),round(p[0][1]*10)]
        i,=[i for i,(_,height,coords,_) in enumerate(city) if height and all(abs(x-y)<=1 for x,y in zip(key,[height,*coords[:2]]))]
        b['extra'].append(i)
assert len({b['index'] for b in found})==len(found)
Path('atlas-assets.js').write_text('export default [\n'+''.join(f'  require("./{f}"),\n' for f in assets)+'];\n')
json.dump(found,open('lod2.json','w'),separators=(',',':'))
with open('docs/survey.csv','w',newline='',encoding='utf-8-sig') as f:
    writer=csv.writer(f)
    writer.writerow(rows[0][:10]+['2025 PLATEAU ID','輪廓交並比'])
    for r in rows[1:]:
        b=byId.get(r[3])
        writer.writerow(r[:9]+(['照片及航照・待街景核對' if r[7] else '航照貼圖・待街景核對',' / '.join(b.get('joint',[b['id']])),b['match']] if b else [r[9],'','']))
import math
anchors={}
for i in json.load(open('places.json'))[0]:
    m,x,y,a,w=json.load(open('shops.json'))[int(i)]
    options=[]
    for b in found:
        if math.dist(b['center'],[x,y])>120:continue
        for ring in b['data']:
            if max(p[2] for p in ring)<3 or min(p[2] for p in ring)>1:continue
            for p,q in zip(ring,ring[1:]+ring[:1]):
                dx,dy=q[0]-p[0],q[1]-p[1]
                length=math.hypot(dx,dy)
                if length<2.5 or max(p[2],q[2])>1:continue
                angle=math.atan2(dy,dx)
                angle+=round((a-angle)/math.pi)*math.pi
                if abs(angle-a)>.3:continue
                width=min(w,length-.2)
                margin=(width+.1)/(2*length)
                t=max(margin,min(1-margin,((x-p[0])*dx+(y-p[1])*dy)/length**2))
                u,v=p[0]+t*dx,p[1]+t*dy
                distance=math.hypot(x-u,y-v)
                if distance<1.8:options.append((distance,[m,round(u,2),round(v,2),round(angle,4),round(width,2)]))
    if options:anchors[i]=min(options)[1]
print(anchors)
json.dump(anchors,open('anchors.json','w'))

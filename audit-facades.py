"""Check the outstanding footprints against locally available textured PLATEAU walls."""
import csv
import json
import re
from pathlib import Path

import shapely as sh

route = json.loads(Path("route.json").read_text(encoding="utf8"))
city = json.loads(Path("city.json").read_text(encoding="utf8"))
roofs = json.loads(Path("roofs.json").read_text(encoding="utf8"))
tiles = sorted(Path("work/new/udx/bldg").glob("*.gml"))
if not tiles:
    raise RuntimeError("Extract PLATEAU Osaka 2025 building tiles under work/new/udx/bldg")
models = []
for tile in tiles:
    raw = tile.read_bytes()
    textured = set(re.findall(rb'textureCoordinates ring="#([^"]+)"', raw))
    for block in raw.split(b'<bldg:Building gml:id="')[1:]:
        walls = re.findall(rb'<bldg:WallSurface\b.*?</bldg:WallSurface>', block, re.S)
        if not any(key in textured for wall in walls for key in re.findall(rb'LinearRing gml:id="([^"]+)"',wall)):
            continue
        footprint = re.search(rb'<bldg:lod0FootPrint>.*?<gml:posList>([^<]+)',block,re.S)
        rings = [footprint[1]] if footprint else re.findall(rb'<gml:posList>([^<]+)',b''.join(walls))
        pts = []
        for ring in rings:
            values = list(map(float,ring.split()))
            pts.extend(((lon-route[0][2])*91400,(lat-route[0][1])*111200)
                       for lat,lon in zip(values[::3],values[1::3]))
        poly = sh.Polygon(pts).buffer(0) if footprint else sh.MultiPoint(pts).convex_hull
        if poly.area:
            models.append((block.split(b'"')[0].decode(),poly))
assert models
tree = sh.STRtree([poly for _,poly in models])
results = []
for row in sorted(roofs,key=lambda r:r["at"]):
    if row["at"]>=2000:
        continue
    coords=city[row["index"]][2]
    a=sh.Polygon([(x/10,y/10) for x,y in zip(coords[::2],coords[1::2])]).buffer(0)
    score,uid=0,""
    for i in tree.query(a):
        candidate,b=models[i]
        intersection=a.intersection(b).area
        ratio=intersection/(a.area+b.area-intersection)
        if ratio>score:
            score,uid=ratio,candidate
    results.append([row["at"],row["uid"],uid,round(score,4),row["heading"],row["street"]])
assert len(results)==len({r[1] for r in results})==201
print(len(tiles),len(models),len(results),sum(bool(r[2]) for r in results),max(r[3] for r in results))
with open("docs/facades-0-2km.csv","w",encoding="utf-8-sig",newline="") as f:
    out=csv.writer(f,lineterminator="\n")
    out.writerow(["GPS 公尺","待補立面 ID","重疊最多的 2025 貼圖模型（未確認）","輪廓交並比","取景方位","街景連結"])
    out.writerows(results)

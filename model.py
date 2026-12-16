import bpy,json
from pathlib import Path
from collections import defaultdict
bpy.ops.wm.read_factory_settings(use_empty=True)
groups=defaultdict(list)
for name,h,pts,uid in json.load(open('work/playable.json')):
    x,y=pts[0]
    groups[name or f'{"Buildings" if h else "Roads"} {int(x//250)} {int(y//250)}'].append((name,h,pts,uid))
out=[]
for label,rows in groups.items():
    vertices=[];faces=[];records=[]
    for name,h,pts,uid in rows:
        n=len(pts);start=len(vertices)
        vertices.extend((x,y,h) for x,y in pts)
        records.append((start,n,len(faces),name,uid))
        faces.append(list(reversed(range(start,start+n))))
        if h:
            vertices.extend((x,y,0) for x,y in pts)
            for i in range(n):
                a=start+i;b=start+(i+1)%n
                faces.append((a,b,b+n,a+n))
    mesh=bpy.data.meshes.new(label)
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    obj=bpy.data.objects.new(label,mesh)
    bpy.context.collection.objects.link(obj)
    obj['PLATEAU']=','.join(r[-1] for r in rows)
    tris=defaultdict(list)
    mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        tris[tri.polygon_index].extend(tri.vertices)
    for start,n,face,name,uid in records:
        points=[mesh.vertices[k].co for k in range(start,start+n)]
        out.append([name,round(points[0].z*10),[round(c*10) for p in points for c in p[:2]],[i-start for i in tris[face]]])
bpy.ops.wm.save_as_mainfile(filepath=str(Path('work/osaka.blend').resolve()),compress=True)
json.dump(out,open('city.json','w'),separators=(',',':'),ensure_ascii=True)


import json,math,shapely as s
route=json.load(open('route.json'))
pts=[((b-route[0][2])*91400,(a-route[0][1])*111200) for _,a,b,*_ in route]
rows=[r for r in json.load(open('work/playable.json')) if r[1]>5]
polys=[s.Polygon(r[2]).buffer(0) for r in rows]
tree=s.STRtree(polys)
seen=set()
out=[]
for m in range(0,43300,6):
 i=m//50
 x,y=pts[i];dx,dy=pts[i+1][0]-x,pts[i+1][1]-y
 x+=dx*(m%50)/50;y+=dy*(m%50)/50
 a=math.atan2(dx,dy)
 for side in [-1,1]:
    ray=s.LineString([(x,y),(x+side*28*math.cos(a),y-side*28*math.sin(a))])
    indices=tree.query(ray,predicate='intersects')
    if not len(indices):continue
    p=s.Point(x,y)
    j=min(indices,key=lambda k:polys[k].distance(p))
    name,h,q,uid=rows[j]
    if name or uid in seen or h>48:continue
    for (u,v),(r,t) in zip(q,q[1:]+q[:1]):
        length=math.hypot(r-u,t-v)
        if length<4 or not ray.intersects(s.LineString([(u,v),(r,t)])):continue
        c,d=(u+r)/2,(v+t)/2
        nx,ny=(v-t)/length,(r-u)/length
        if (x-c)*nx+(y-d)*ny<2:continue
        seen.add(uid)
        out.append([m,round(c,2),round(d,2),round(math.atan2(nx,-ny),4),round(min(7,length*.88),2)])
        break
json.dump(out,open('shops.json','w'))
print(len(out),out[:6],len([r for r in out if r[0]<2000]))


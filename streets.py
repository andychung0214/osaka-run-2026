import json,math,shapely as s
route=json.load(open('route.json'))
pts=[((b-route[0][2])*91400,(a-route[0][1])*111200) for _,a,b,*_ in route]
rows=json.load(open('work/features.json'))
polys=[s.Polygon(r[2]).buffer(0) for r in rows]
tree=s.STRtree(polys)
water=s.STRtree([s.Polygon(r) for r in json.load(open('water.json'))])
trees=[]
stops={}
for m in range(0,43300,2):
 i=m//50
 x,y=pts[i];dx,dy=pts[i+1][0]-x,pts[i+1][1]-y
 x+=dx*(m%50)/50;y+=dy*(m%50)/50
 a=math.atan2(dx,dy)
 if m%16==0:
    for side in [-1,1]:
        for d in range(7,20):
            u=x+side*d*math.cos(a);v=y-side*d*math.sin(a)
            p=s.Point(u,v)
            if len(water.query(p,predicate='dwithin',distance=1)):break
            nearby=tree.query(p,predicate='dwithin',distance=1.8)
            if any(rows[j][1] for j in nearby):break
            if any(polys[j].distance(p)<.45 for j in nearby):continue
            if len(nearby) and not (m<85 and side<0):trees.append([round(u,2),round(v,2)])
            break
 if m<2000 or m%10:continue
 p=s.Point(x,y)
 for j in tree.query(p,predicate='dwithin',distance=65):
    name,h,_,_=rows[j]
    if not name or not h:continue
    c=polys[j].centroid;dist=p.distance(c)
    key=(m//2000,name)
    if key not in stops or dist<stops[key][0]:stops[key]=(dist,m,round(a-math.atan2(c.x-x,c.y-y),3))
out=[]
for seg in range(1,22):
 candidates=sorted([(dist,m,n,yaw) for (k,n),(dist,m,yaw) in stops.items() if k==seg])
 for d,m,n,yaw in candidates[:2]:out.append([m,n,yaw])
print(len(trees),len(out),out[:6])
json.dump([trees,out],open('streets.json','w'))



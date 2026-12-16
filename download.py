from remotezip import RemoteZip
from pathlib import Path
import json
route=json.load(open('route.json'))
def mesh(lat,lon):
    a,b=int(lat*120),int((lon-100)*80)
    return f'{a//80}{b//80}{a//10%8}{b//10%8}{a%10}{b%10}'
with RemoteZip('https://assets.cms.plateau.reearth.io/assets/cd/ece22b-6f97-45ee-ab58-51676c60fc2f/27100_osaka-shi_city_2022_citygml_3_op.zip') as z:
    for _,lat,lon,*rest in route:
        for i,j in [(0,0),(1,1),(-1,-1),(1,-1),(-1,1)]:
            key=mesh(lat+i*.0016,lon+j*.002)
            for layer in ['bldg','tran']:
                name=f'udx/{layer}/{key}_{layer}_6697_op.gml'
                if name in z.NameToInfo and not Path('work',name).exists():
                    z.extract(name,'work')

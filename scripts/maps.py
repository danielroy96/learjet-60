"""Render public-domain map layers from Natural Earth and georeferenced NAIP exports."""
from fetch import *
from PIL import Image, ImageDraw
import numpy as np, shapefile, zipfile, shapely.geometry as geo
from math import *
out=Path('public/maps')
bounds=(-103,20,-73,37)
canvas=Image.new('RGB',(4200,2380),'#102539')
draw=ImageDraw.Draw(canvas)
def xy(x,y,*_):return (round(140*(x+103)),round(140*(37-y)))
for k in ('coast','water','lines'):
    z=zipfile.ZipFile(path(k))
    def part(extension):return z.open(next(name for name in z.namelist() if name.endswith(extension)))
    r=shapefile.Reader(shp=part('.shp'),shx=part('.shx'),dbf=part('.dbf'))
    def render(g):
        if g.is_empty:return
        if g.geom_type.startswith('Multi') or g.geom_type=='GeometryCollection':
            for item in g.geoms:render(item)
        elif g.geom_type=='Polygon':
            draw.polygon([xy(*p) for p in g.exterior.coords],fill=('#213748' if k=='coast' else '#102539'),outline='#37536b')
            for h in g.interiors:draw.polygon([xy(*p) for p in h.coords],fill='#102539')
        elif g.geom_type=='LineString':draw.line([xy(*p) for p in g.coords],fill='#40586a',width=1)
    for obj in r.iterShapes(bbox=bounds):
        if obj.shapeType:render(geo.shape(obj.__geo_interface__).intersection(geo.box(*bounds)).simplify(.003))
canvas.save(out/'gulf.webp',quality=93)
data={'gulf':bounds}
for k,(w,s,e,n,size) in boxes.items():
    merc=lambda lat:asinh(tan(radians(lat)))
    angle=lambda m:degrees(atan(sinh(m)))
    # ImageServer expands the shorter side to the requested square aspect.
    side=max(radians(e-w),merc(n)-merc(s))
    mx=(e+w)/2;my=(merc(n)+merc(s))/2
    data[k]=[mx-degrees(side/2),angle(my-side/2),mx+degrees(side/2),angle(my+side/2)]
    a=Image.open(path(k))
    a.save(out/(k+'.webp'),quality=86 if k=='local' else 80,method=5)
(out/'bounds.json').write_text(json.dumps(data))

"""Reacquire public inputs to the optional preprocessing scripts. Run at project root."""
from concurrent.futures import ThreadPoolExecutor
import json, subprocess, re, gzip, hashlib, os
from pathlib import Path
root=Path(os.environ.get('LJ_CACHE','.cache'))
root.mkdir(exist_ok=True)
def path(k):return root/('lj-'+k)
def get(k,url,bounds=None):
    p=path(k)
    if not p.exists():
        extra=['-r',f'{bounds[0]}-{bounds[1]-1}'] if bounds else []
        result=subprocess.check_output(['curl','-fsSL','--retry','2','--max-filesize','40000000',*extra,url])
        if bounds: assert len(result)==bounds[1]-bounds[0]
        p.write_bytes(result)
    return p
boxes={'area':(-80.325,26.527,-80.005,26.813,3600),'zone':(-80.86,26.09,-79.56,27.25,3600),'fl':(-83.2,25.05,-79.6,28.27,3300),'local':(-80.123,26.625,-80.105,26.641,2400)}
scans=dict(extra='172950',early='173507',prior='174032',radar='174548')
if __name__=='__main__':
    tag='v2026.11.01-planes-readsb-prod-0'
    url=f'https://github.com/adsblol/globe_history_2026/releases/download/{tag}/{tag}.tar.aa'
    # Tar member ./traces/17/trace_full_a9ab17.json in this specific immutable release.
    data=gzip.decompress(get('member',url,(1956253696,1956253696+26333)).read_bytes())
    assert hashlib.sha256(data).hexdigest()==hashlib.sha256(Path('public/data/a9ab17.json').read_bytes()).hexdigest()
    jobs=[]
    for n,s in scans.items():
        jobs.append((n,f'https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KAMX/KAMX20261101_{s}_V06'))
    for name,product in [('glm','GLM-L2-LCFA'),('ir','ABI-L2-CMIPC')]:
        base='https://noaa-goes19.s3.amazonaws.com/'
        key=product+('/2026/305/17/OR_'+product)+('-M6C13' if name=='ir' else '')+'_G19_s2026305174'
        for j,k in enumerate(re.findall('<Key>([^<]+)',get(name,base+'?list-type=2&prefix='+key).read_text())):
            jobs.append((name+str(j)+'.nc',base+k))
    url='https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t18z.wrfprsf00.grib2'
    rows=[l.split(':') for l in get('hrrr',url+'.idx').read_text().splitlines()]
    for i,row in enumerate(rows):
        if row[3]=='HGT' and row[4] in [str(p)+' mb' for p in [150,225,275,*range(200,951,50)]]:
            jobs.append(('wx'+row[4].split()[0],url,(int(row[1]),int(rows[i+8][1]))))
    for key,(w,s,e,n,size) in boxes.items():
        jobs.append((key,f'https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?bbox={w},{s},{e},{n}&bboxSR=4326&imageSR=3857&size={size},{size}&format=jpg&compressionQuality=90&f=image'))
    for key,name in [('coast','physical/ne_10m_land'),('water','physical/ne_10m_lakes'),('lines','cultural/ne_10m_admin_1_states_provinces_lines')]:
        jobs.append((key,'https://naturalearth.s3.amazonaws.com/10m_'+name+'.zip'))
    for key,name in [('fr','N722BD_426342df.csv'),('gr','Flightradar24_N722BD_Granular_Data.csv')]:
        jobs.append((key,'https://www.flightradar24.com/blog/wp-content/uploads/2026/11/'+name))
    with ThreadPoolExecutor(4) as pool:
        for output in pool.map(lambda j:get(*j),jobs):print(output)

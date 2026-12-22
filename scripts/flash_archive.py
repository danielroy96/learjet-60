"""Fetch NOAA GOES-18 and GOES-19 optical lightning products covering replay.
Reads only public NOAA S3 indexes and Level 2 netCDFs on 1 November 2026.
"""
from concurrent.futures import ThreadPoolExecutor
import re
from fetch import get, path

# Include the periods containing the first and final positions and the file
# after the last one. Some first event times precede a product's time range.
START=15*3600+37*60
STOP=17*3600+50*60
def inventory(satellite):
    root=f'https://noaa-goes{satellite}.s3.amazonaws.com/'
    items={}
    for hour in [15,16,17]:
        prefix=f'GLM-L2-LCFA/2026/305/{hour}/OR_GLM-L2-LCFA_G{satellite}_s2026305{hour}'
        data=get(f'LCFA-{satellite}-{hour}',root+'?list-type=2&prefix='+prefix).read_text()
        assert '<IsTruncated>false</IsTruncated>' in data
        for key,size in re.findall(r'<Key>([^<]+)</Key>.*?<Size>([0-9]+)</Size>',data,re.S):
            match=re.fullmatch(prefix+r'(\d\d)(\d\d)0_e\d+_c\d+\.nc',key)
            if not match:continue
            m,s=map(int,match.groups())
            t=3600*hour+60*m+s
            if not START<=t<STOP:continue
            assert t not in items
            name=f'LCFA-{satellite}-{t}'
            if satellite==19 and t>=63600:
                name='glm'+str((t-63600)//20)+'.nc'
            items[t]=(name,root+key,int(size))
    return items

def fetch(item):
    name,url,size=item
    dest=get(name,url)
    assert dest.stat().st_size==size and dest.read_bytes()[:4]==b'\x89HDF',dest
    return dest

if __name__=='__main__':
    for sat in [19,18]:
        items=inventory(sat)
        left=set(range(START,STOP,20))-set(items)
        todo=[item for item in items.values() if not path(item[0]).exists()]
        print('GOES',sat,len(items),'files. Missing times',sorted(left),'MB to fetch',round(sum(i[2] for i in todo)*1e-6,2),flush=True)
        with ThreadPoolExecutor(5) as pool:
            for i,file in enumerate(pool.map(fetch,items.values())):
                if (i+1)%50==0 or i+1==len(items):print('GOES',sat,'checked',i+1,flush=True)

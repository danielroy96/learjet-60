"""Sensitivity to using one earlier HRRR cycle through the fall.
Use the 17 UTC initial grid, then its 1 h and 2 h forecasts for 18/19 UTC.
"""
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from hrdata import sources,acquire,HOURS
from fetch import path
from local_air import extract,get_field

def get_forecast():
    p=path('forecast17.npy')
    if p.exists():
        return np.load(p)
    jobs=[job for hour in HOURS[1:] for job in sources(hour,hour-17)]
    print('Input MB',round(sum(y-x for k,_,(x,y) in jobs if not path(k).exists())*1e-6,2),flush=True)
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(acquire,jobs))
    f=np.stack([get_field()[0],extract(18,1),extract(19,2)])
    np.save(p,f)
    return f

if __name__=='__main__':
    f=get_forecast()
    print('shape',f.shape)
    for hour,values in zip(HOURS,f):
        print(hour,'vertical',values[...,2].min(),values[...,2].max())


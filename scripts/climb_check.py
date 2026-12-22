"""Check the short climb with separate local fits from FR24's granular CSV."""
import json
import numpy as np
from load_check import inputs, DATA, FT

T0=64080.
WINDOWS=[6,8,10,12]
GAP=(.90,13.34)
HIGH=14.95
CENTERS=np.arange(221)/10


def fit(series,t,span,pressure):
    dt=series[:,0]-t
    take=np.abs(dt)<span/2
    offset=dt[take]
    u=np.abs(offset)/(span/2)
    weight=(1-u**3)**1.5
    mat=np.c_[np.ones_like(offset),offset]
    if pressure:
        mat=np.c_[mat,.5*offset**2]
    coef,_,rank,_=np.linalg.lstsq(weight[:,None]*mat,weight*series[take,1],rcond=None)
    assert rank==mat.shape[1] and len(offset)>=8
    return coef[-2],coef[-1]


def crossing(series,level):
    # Final downward crossing in the displayed interval. Requiring the
    # threshold to be sustained avoids selecting an earlier excursion.
    i=np.nonzero(series>level)[0][-1]
    assert i+1<len(series)
    f=(level-series[i])/(series[i+1]-series[i])
    return float(CENTERS[i]+f*(CENTERS[i+1]-CENTERS[i]))


def table(series,span,pressure):
    curve=np.array([fit(series,T0+t,span,pressure) for t in CENTERS])
    v=curve[:,0]
    return dict(zero=round(crossing(v,0),3),
        atHigh=np.round([np.interp(HIGH,CENTERS,col) for col in curve.T],3).tolist(),
        values=np.round(curve,3).tolist())


def bins(rate,width,shift,end=HIGH):
    # Use reports on or before the selected cutoff, after shifting
    # the clock. The second bin stops there. Both intervals are open on the left.
    times=rate[:,0]-T0+shift
    ends=[end-width,end]
    pairs=[]
    for stop in ends:
        rows=(times>stop-width)&(times<=stop)
        assert rows.sum()>=3
        pairs.append(dict(n=int(rows.sum()),center=round(float(times[rows].mean()),4),
                          fpm=round(float(rate[rows,1].mean()*60/FT),2)))
    return pairs


def make():
    data,delay,_=inputs()
    output=dict(zero=T0,offset=delay,gap=GAP,high=HIGH,step=.1,
        series=['reported vertical rate','pressure altitude slope'],
        units=['m/s','m/s²'],beforeShiftSeconds=[0,-delay,-.5,.5],windows={},before={})
    for span in WINDOWS:
        series=[table(data[k],span,k=='frPressure') for k in ['frRate','frPressure']]
        output['windows'][span]=series
        for name,q in zip(['rate','pressure'],series):
            print(span,name,'v=0',q['zero'],'crest v,a',q['atHigh'])
    for width in range(2,7):
        output['before'][width]=[bins(data['frRate'],width,shift) for shift in output['beforeShiftSeconds']]
        print(width, [[p['fpm'] for p in pair] for pair in output['before'][width]])
    # Alternative cutoffs check sensitivity to the first open fix after
    # the gap and the two equal reported highs in the higher-rate trace.
    output['cutoffs']={str(end):{
        width:[bins(data['frRate'],width,shift,end) for shift in output['beforeShiftSeconds']]
        for width in range(2,7)} for end in (13.34,13.81,14.96)}
    return output

if __name__=='__main__':
    file=make()
    (DATA/'climb-check.json').write_text(json.dumps(file,allow_nan=False,separators=(',',':')))

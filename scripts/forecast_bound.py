"""Do the early exclusion tests hold in the 17 UTC HRRR forecast?
Run from the repository root after forecast_check.py.
"""
import json
import numpy as np
from forecast_field import get_forecast
import changing_drag_bound as bounds


def cover(low,high,radius,w):
    c=bounds.certificate(low,high,radius,w)
    if c is not None:
        bounds.verify(c)
        return [c]
    if high-low<.125:
        raise ValueError(f'No bound found between {low} and {high} UTC seconds at {radius} m')
    mid=(low+high)/2
    return [*cover(low,mid,radius,w),*cover(mid,high,radius,w)]


def compare():
    w=2.70
    assert bounds.RAW[...,2].max()<=w
    print('Max upward wind',bounds.RAW[...,2].max())
    t=64094.95
    spans=[(t,t,2000),(64080.,64096.99,2000),(64080.,64109.,1500),(64080.,64119.,500)]
    results=[]
    for low,high,radius in spans:
        proofs=cover(low,high,radius,w)
        print('Verified',low,high,radius,'m',len(proofs),'intervals')
        assert proofs[0]['low']==low and proofs[-1]['high']==high
        assert all(a['high']==b['low'] for a,b in zip(proofs,proofs[1:]))
        results.append(dict(low=low,high=high,radius=radius,spans=proofs))
    # Keep track of the wider check too. A failed exclusion gives no example
    # of a flight that would actually land here.
    early=bounds.certificate(bounds.T0,bounds.T0,500,w)
    if early is not None:
        bounds.verify(early)
    print('At start of 5 min',early is not None)
    out={'up':w,'tests':results,'atStart':early}
    return out


if __name__=='__main__':
    # Use the same interval arithmetic, thresholds and full grid verification.
    # Start a separate process and replace the field before any cached calls.
    field=get_forecast()
    assert np.array_equal(bounds.RAW[0],field[0,...,:4])
    bounds.RAW=field[...,:4]
    bounds.hull.cache_clear()
    bounds.wind_volume.cache_clear()
    out=compare()
    (bounds.BASE/'forecast-bound.json').write_text(json.dumps(out,separators=(',',':'),allow_nan=False)+'\n')

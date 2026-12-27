"""Two-site release at a common instant near the fitted pitch change. See docs/tail-load.md."""
import json
import argparse
from pathlib import Path
from time import perf_counter
import numpy as np
from scipy.stats import qmc
from scipy.special import ndtri

import elevator_sites as ES

OUT = Path('public/data/tail-sites.json')
END = 64172.75
WINDOWS = ((64088.,64092.), (64092.,END), (64080.,64092.), (64080.,64094.95),
           (64094.95,END), (64109.,END), (64119.,END))
PAIRS = ((0,1), (2,1), (3,4), (0,5), (0,6))
MOTION = ((.5,.5), (.1,.05), (1.,1.))
POWER = 10


def cells(like,w):
    # 2 ways of flying, 2 sites, T instants and K drag draws shared across sites.
    a,b = like[:,0], like[:,1]
    simultaneous = (a[:,None]*b[None,:]).mean(axis=-1) @ w.T
    mean = w @ like
    independent = (mean[:,None,0]*mean[None,:,1]).mean(axis=-1)
    return np.stack([simultaneous, independent])


def score(v,m,n):
    a = np.einsum('xijw,i,j->xw',v,[1-m,m],[1-n,n])
    return np.log(a[:,np.array(PAIRS)[:,1]]/a[:,np.array(PAIRS)[:,0]])


def check(t, interval):
    w = np.stack([interval(t,*v) for v in WINDOWS])
    np.testing.assert_allclose(w.sum(axis=1), 1.)
    assert np.all(w>=0)
    rng=np.random.default_rng(99)
    z=rng.uniform(.05,.8,(2,2,len(t),3))
    v=cells(z,w)
    for m,n in MOTION:
        aa=(1-m)*z[0,0]+m*z[1,0]
        bb=(1-n)*z[0,1]+n*z[1,1]
        joint=aa@bb.T/3
        manual=np.stack([w @ np.diag(joint),np.diag(w@joint@w.T)])
        np.testing.assert_allclose(np.einsum('xijw,i,j->xw',v,[1-m,m],[1-n,n]),manual)
        np.testing.assert_allclose(score(cells(np.ones_like(z),w),m,n),0.,atol=1.e-12)
    return w


def run(model,w,name,location):
    dim,response=ES.cases(model,name,location)
    blocks=[]
    for seed in ES.SEEDS:
        draws=qmc.Sobol(dim,seed=seed,scramble=True).random_base2(POWER)
        blocks.append(sum(cells(response(z),w) for z in ndtri(draws))/len(draws))
    mean=np.mean(blocks,axis=0)
    assert np.isfinite(mean).all() and np.min(mean)>0.
    return dict(blocks=np.array(blocks).tolist(),values=[score(mean,*mix).tolist() for mix in MOTION])


def execute(advance):
    _,folder=ES.workspace(advance)
    assert json.loads((folder/'complete.json').read_text())['lead_s']==ES.lead(advance)
    import elevator_order as E
    w=check(E.model.S.TIMES,E.interval)
    E.model.begin()
    out={}
    start=perf_counter()
    for location in ('figure','outboard','both'):
        out[location]={}
        for name in E.SCENARIOS:
            values=run(E.model,w,name,location)
            out[location][name]=values
            print(round(perf_counter()-start),advance,location,name,
                  np.round(np.array(values['values'])[:,:,0],3).tolist(),flush=True)
    return out


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check',action='store_true')
    if parser.parse_args().check:
        import elevator_order as E
        check(E.model.S.TIMES,E.interval)
        data=json.loads(OUT.read_text())
        for x in data['models'].values():
            for y in x.values():
                for z in y.values():
                    for mix,value in zip(MOTION,z['values'],strict=True):
                        np.testing.assert_allclose(score(np.mean(z['blocks'],axis=0),*mix),value)
        print('Verified common times, independent times and window comparisons.')
        return
    from multiprocessing import get_context
    # Each process imports the model from its own launch-velocity workspace.
    with get_context('spawn').Pool(2,maxtasksperchild=1) as pool:
        a,b=pool.map(execute,[False,True],chunksize=1)
    out=dict(seeds=ES.SEEDS,power=POWER,windows=WINDOWS,pairs=PAIRS,mixes=MOTION,
             models=dict(original=a,adjusted=b))
    OUT.write_text(json.dumps(out,allow_nan=False,separators=(',',':'))+'\n')


if __name__=='__main__':
    main()

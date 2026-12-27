"""Refit each of eight combinations of force flexibility for the linked tail model."""
import argparse
from multiprocessing import Pool
from time import perf_counter
import json
import numpy as np
import tail_load as L
from tail_load import R, O, S, MODES, PROXY

OUT = O.DATA/'tail-forces.json'
STARTS = (-.40,-.24,-.22)
OPTIONS = ('','T','W','D','TW','TD','WD','TWD')


def setup():
    global RAW
    L.setup()
    RAW = json.loads(L.OUT.read_text())['fits']


def run(job):
    mode,start = job
    f = L.Linked(mode,'nominal')
    ref = next(v for v in RAW if v['case']=='nominal' and v['start']==start and v['mode']==mode)
    prior = R.seed(np.array(ref['params']),PROXY)
    prior[12] = ref['tail']
    out, seeds = {}, {}
    for option in OPTIONS:
        # The same initial thrust interval is available in all eight cells.
        cfg = dict(thrust=(0.,.13))
        for k,group in [('W',S.MILD),('T',S.THRUST),('D',S.TIGHT)]:
            if k in option:
                cfg.update(group)
        cfg.update(S.CASES[PROXY])
        cfg.update(stability=start,firm=f.coefficients['dCma']/start,size=f.loads)
        warm=[prior] + [v for k,v in seeds.items() if set(k)<set(option)]
        r=f.fit(cfg,seeds=R.SEEDS,warm=warm)
        seeds[option]=r['all']
        p=r['p']
        row=L.verify(mode,'nominal',start,f.convert(p)[0],p[12])
        row['spread']=round(r['spread'],5)
        out[option or 'base']=row
    return mode,start,out


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check',action='store_true')
    cli.add_argument('--workers',type=int,default=3)
    args=cli.parse_args()
    jobs=[(mode,start) for start in STARTS for mode in MODES]
    if args.check:
        setup()
        for (mode,start),batch in zip(jobs,json.loads(OUT.read_text()),strict=True):
            assert batch['mode']==mode and batch['start']==start
            for key,row in batch['cases'].items():
                p=np.array(row['params'])
                check=L.verify(mode,'nominal',start,p,row['tail'])
                assert abs(check['adaptive']-row['adaptive'])<1e-4 and abs(check['fixed']-row['fixed'])<1e-4
                if 'W' not in key:
                    assert p[24]==p[28]==0.
                if 'T' not in key:
                    assert p[36]==0.
                if 'D' not in key:
                    np.testing.assert_allclose(p[40:43],[.4,.8,8])
        print('Verified all force combinations and both integrations.')
        return
    out=[]
    t0=perf_counter()
    with Pool(args.workers,initializer=setup) as pool:
        for mode,start,cases in pool.imap(run,jobs,chunksize=1):
            print(round(perf_counter()-t0),mode,start,[r['adaptive'] for r in cases.values()],flush=True)
            out.append(dict(mode=mode,start=start,cases=cases))
    OUT.write_text(json.dumps(out,allow_nan=False,separators=(',',':'))+'\n')


if __name__=='__main__':
    main()

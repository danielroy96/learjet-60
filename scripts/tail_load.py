"""Correlated load, moment and derivative changes for the tail cut. See docs/tail-load.md."""
import argparse
from functools import lru_cache
from multiprocessing import Pool
from time import perf_counter
import json
import numpy as np

import tail_plan as P
from tail_response import S, R, I, O, WAY, MODES, PROXY, adaptive

OUT = O.DATA / 'tail-load.json'
STARTS = (-.64, -.40, -.32, -.28, -.26, -.24, -.22, -.20, -.18)
EXTRA = {'deeper': (-.40, -.32, -.28), 'no_rate': (-.40, -.24, -.20),
         'light': (-.40, -.24, -.22, -.20), 'no_help': (-.40, -.24, -.20)}
CASES = {'nominal': STARTS, **EXTRA}


@lru_cache(None)
def coefficients(larger=False, n=60, nc=6, station=None, mirror=False):
    scale, gap, i = (1.15, 3.6, 0) if larger else (1., 3.1, 1)
    cg = P.X0 + P.CG[i] * P.MAC
    def solve(kind):
        return P.panel(kind, n, nc, .74, scale=scale, gap=gap, split=True, qref=cg, station=station, mirror=mirror)
    a, b = solve('intact'), solve('elevator' if station is None else 'outer')
    tail_area = a[0][0] - P.panel('wing', n, nc, .74)[0]
    # The inputs are overall incidence and extra tail incidence. The two
    # output coordinates are overall CL and tail CL based on its own area.
    load = np.array([[s[1]/P.S for s in a[:2]], [s[3][2*n:].sum()/tail_area for s in a[:2]]])
    dl = np.array([(d[1]-u[1])/P.S for u,d in zip(a,b,strict=True)])
    dm = np.array([P.response(u)['magnitude'][i]-P.response(d)['magnitude'][i]
                   for u,d in zip(a,b,strict=True)])
    matrix = np.array([dl[:2], dm[:2]]) @ np.linalg.inv(load)
    r = json.loads(P.OUT.read_text())['cases'][8 if larger else 7]['cases']['deep' if larger else 'elevator']
    if n == 60 and nc == 6 and station is None:
        np.testing.assert_allclose(matrix[1] @ np.array(P.PROBES).T, r['offset'][i], atol=1e-7)
        assert abs(dm[0] - r['loss'][i]) < 1e-7
    return dict(transfer=matrix.tolist(), dCla=float(dl[0]), dCma=float(dm[0]), dCmq=float(dm[2]))


class Linked(O.Schedule):
    def __init__(self, mode, case, model=None, score_from=I.START):
        super().__init__(I.BASE, 'messages' if mode=='gap' else 'messages_advanced', I.INPUTS,
                         start=I.START, score_from=score_from, state=I.STATE, step=R.STEP)
        self.coefficients = coefficients(case=='deeper') if model is None else model
        self.released = self.coefficients.get('released')
        self.dCla = self.coefficients['dCla']
        self.dCmq = 0. if case == 'no_rate' else self.coefficients['dCmq']
        self.matrix = np.array(self.coefficients['transfer'])
        self.loads = (-.10, 0.) if case == 'light' else (-.10, -.02)

    def lift(self, p):
        u, h, w = self.state[:,None] + p[:,8:11].T
        q = .5*np.interp(h, *self.air[:2])*((u-self.tail[0])**2+w*w)
        return p[:,0]*9.80665/(q*P.S)

    def convert(self, p):
        # During optimization 'size' is the initial local tail lift coefficient.
        # All saved parameters use the normal balance-angle convention.
        p = np.atleast_2d(p).copy()
        dl, dm = self.matrix @ np.stack([self.lift(p), p[:,12]])
        p[:,12] = -np.degrees(dm/p[:,4])
        p[:,49] = -dl
        return p

    def call(self, p, **kwargs):
        return super().call(self.convert(p), **kwargs)


def setup():
    global REF
    R.initial()
    REF = json.loads((O.DATA/'tail-profile.json').read_text())


def verify(mode, case, start, p, ctl, model=None, loads=None, score_from=I.START):
    f = Linked(mode, case, model, score_from)
    if loads is not None:
        f.loads=loads
    assert f.loads[0] <= ctl <= f.loads[1]
    assert p[4] == start and p[13] == .5
    assert abs(p[4]*p[47] - f.coefficients['dCma']) < 1e-9
    raw = p.copy()
    raw[12], raw[49] = ctl, 0.
    np.testing.assert_allclose(f.convert(raw)[0], p, atol=1e-9)
    # Re-evaluate the physical parameters in the original solver and in
    # the independent continuous-time model.
    g = O.Schedule(I.BASE, 'messages' if mode=='gap' else 'messages_advanced', I.INPUTS,
                   start=I.START, score_from=score_from, state=I.STATE, step=R.STEP)
    g.dCla, g.dCmq = f.dCla, f.dCmq
    g.released = f.released
    np.testing.assert_allclose(f.call(raw), g.call(p), atol=1e-8)
    fixed = I.verify(g, p)
    score, parts = adaptive(g, p, tight=True)
    assert np.isfinite(score)
    return dict(mode=mode, case=case, start=start, final=start+f.coefficients['dCma'], cl0=f.lift(p[None])[0],
                tail=ctl, change_m=-start*np.radians(p[12]), change_l=-p[49], damping_change=f.dCmq,
                fixed=round(fixed, 5), adaptive=round(score, 5), parts=parts, params=p.tolist())

def run(job):
    mode, case, start = job
    f = Linked(mode, case)
    delta = f.coefficients['dCma']
    forces = 'alone' if case == 'no_help' else WAY
    cfg = S.HELP[forces] | S.CASES[PROXY] | dict(stability=start, firm=delta/start, size=f.loads)
    rows = sorted([v for v in REF if v['mode']==mode],
                  key=lambda v: abs((v['delta']-.4)-(delta+start)))[:3]
    warm = []
    for v in rows:
        w = R.seed(np.array(v['params']), PROXY)
        cm = -w[4]*np.radians(w[12])
        w[12] = (cm - f.matrix[1,0]*f.lift(w[None])[0])/f.matrix[1,1]
        warm.append(w)
    r = f.fit(cfg, seeds=R.SEEDS, warm=warm)
    u = r['p']
    v = verify(mode, case, start, f.convert(u)[0], u[12])
    assert abs(r['misfit']-v['fixed']) < 1e-5
    v['spread'] = round(r['spread'], 5)
    return v


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true')
    cli.add_argument('--workers', type=int, default=3)
    args = cli.parse_args()
    jobs = [(m, case, x) for case, grid in CASES.items() for x in grid for m in MODES]
    if args.check:
        setup()
        results = json.loads(OUT.read_text())
        for k, flag in [('nominal',False), ('deeper',True)]:
            for field, value in coefficients(flag).items():
                np.testing.assert_allclose(value, results[k][field], atol=1e-8)
        for job,row in zip(jobs,results['fits'],strict=True):
            assert job == (row['mode'],row['case'],row['start'])
            v = verify(*job,np.array(row['params']),row['tail'])
            for k in ('fixed','adaptive','parts','change_m','change_l','cl0','final','damping_change'):
                np.testing.assert_allclose(v[k],row[k],atol=1e-5)
        print('Checked all linked loads, derivatives and scores.')
        return
    results = dict(nominal=coefficients(),deeper=coefficients(True),fits=[])
    t0 = perf_counter()
    with Pool(args.workers, initializer=setup) as pool:
        for v in pool.imap(run, jobs, chunksize=1):
            print(round(perf_counter()-t0),v['case'],v['mode'],v['start'],round(v['tail'],4),v['adaptive'],v['spread'],flush=True)
            results['fits'].append(v)
    OUT.write_text(json.dumps(results, allow_nan=False, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    main()

"""Attitude-rate sensitivity to the literal-heading interpretation of the NTSB report."""
from multiprocessing import Pool
import json
import final_roll as F
from final_roll import np

OUT = F.FILE.with_name('wing-rates.json')


def trial(job):
    readings,ro,locked = job
    cam,d=F.sets()
    args = cam,F.table(d[readings],ro),'three'
    kw = dict(mark=None,path=None, hold={5:360.+F.zb.WING} if locked else {})
    def fit(start):
        return F.moving(*args, start=start, **kw)
    trials = [fit(None)]
    # Positive and negative rates are deliberate. The fit has no nose/path penalty.
    for yaw in (-300., -150., 0., 150., 300.):
        for roll in (-200., 0., 200.):
            trials.append(fit(np.array([6,4,16,-115,42,305.,67,60.,yaw,0.,roll])))
    q = min(trials, key=lambda v:v['misfit'])
    p = q['p']
    if locked:
        assert abs(p[5]-(360.+F.zb.WING)) < 1e-8
    # Direction of the nose in three dimensions, independent of the parametrization.
    f = F.turned([p[5:8], p[5:8]-.2*p[8:11]])[2]
    swing = np.degrees(np.arccos(np.clip(f[0]@f[1], -1., 1.)))
    return dict(readings=readings, readout=ro, locked=locked,score=q['misfit'],
                parts=q['parts'], p=p.tolist(), swing=swing,
                starts=[r['misfit'] for r in trials])


if __name__ == '__main__':
    with Pool(2) as pool:
        out = pool.map(trial, [(k,t,lock) for k in ('new','old') for t in (.02,0.) for lock in (False,True)])
    for r in out:
        print(r['readings'],r['readout'],r['locked'],round(r['score'],2),
              np.round(r['p'][5:],1),round(r['swing'],2))
    OUT.write_text(json.dumps(out,allow_nan=False,separators=(',',':'))+'\n')

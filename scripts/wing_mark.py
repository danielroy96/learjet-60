"""Compare interpretations of the reported impression in the existing camera fits."""
import argparse
import json
from pathlib import Path
from multiprocessing import Pool
from time import perf_counter
import final_roll as R
from final_roll import zb as Z, np, rad, axes

ROOT = Path(__file__).resolve().parents[1]
STATIONS = np.array(json.loads((ROOT/'src/wingStations.json').read_text()))
OUT = ROOT/'public/data/wing-mark.json'
TESTS = ('plan','span','front','rear','tip','nose','none','front10','rear10','tip10','nose10','exact','exact_free','cameras')


def edge(index=6, chord=2):
    # right, up, aft. All dimensions are shared with the displayed aircraft.
    return STATIONS[[3,index]][:,[0,1,chord]]


def bearing(d):
    return np.degrees(np.arctan2(d[0], d[1]))


def angle(name, right, up, nose, velocity):
    if name in ('nose','exact','exact_free'):
        return bearing(nose)
    if name == 'plan':
        return bearing(right) - 90
    if name == 'span':
        line = right
    else:
        x,y,z = np.diff({'front': edge(), 'rear': edge(chord=3), 'tip': edge(-1)}[name], axis=0)[0]
        # line from the inboard point to the outer one
        line = x*right+y*up-z*nose
    return bearing(line-velocity*(line[2]/velocity[2])) - 90


def direction(name, p):
    return angle(name,*axes(*(p[5:8]*rad)),np.array([p[3],p[4],-R.DOWN]))%360


def refit(job):
    which,ro,key = job
    cam, sets = R.sets()
    Z.READ = sets[which]
    name = key.removesuffix('10')
    def normal(*args):
        return angle(name, *args)
    kw = dict(first=True,second=R.zb_all(),mark=None if name=='none' else 10 if '10' in key else 2.,
              normal=normal,path=3,down=R.DOWN,readout=ro)
    if key in ('exact','exact_free','cameras'):
        kw.update(mark=None,path=3 if name=='exact' else None)
    replay = Z.joint(cam, **kw, pose=Z.POSES['between'])
    if name in ('exact','exact_free'):
        kw.update(heading=360+Z.WING)
    best = Z.joint(cam, **kw)
    p = best['x']
    # Follow the 5 degree bank search of zoom_bank.py in both directions.
    grid = np.arange(15,111,5)
    scores = {}
    for side in (grid[grid>=p[7]],grid[grid<p[7]][::-1]):
        prev = p
        for b in side:
            trial = Z.joint(cam, **kw, bank=b, start=prev)
            prev = trial['x']
            scores[b] = float(trial['misfit'])
    vals = [scores[i] for i in grid]
    fine = np.arange(15,110.1,.5)
    diff = np.interp(fine,grid,vals) - min(min(vals),best['misfit'])
    allowed = fine[diff<2]
    assert len(allowed)
    interval = [float(allowed.min()),float(allowed.max())]
    if name in ('plan','none'):
        r = R.D['joint'][which]['20 ms' if ro else 'instant']['all four' if name=='plan' else 'without wing mark']
        for y,v in [(p[5],'nose'),(p[6],'pitch'),(p[7],'bank'),(best['misfit'],'misfit')]:
            assert abs(y-r[v]) < .051, (job,v,y,r[v])
        assert np.max(np.abs(np.array(interval) - r['range'])) <= 1
    return dict(readings=which, readout=ro, method=key, nose=p[5]%360, pitch=p[6], bank=p[7],
                misfit=best['misfit'], shown=None if key.startswith('exact') else replay['misfit'], limits=interval, vector=p.tolist(),
                normal=None if name in ('none','cameras') else direction(name,p), off_axis=best['off_path'],
                parts=best['parts'], grid=vals)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--workers',type=int,default=2)
    args = cli.parse_args()
    jobs = [(which,ro,key) for key in TESTS for which in ('new','old') for ro in (.02,0.)]
    start=perf_counter()
    out=[]
    with Pool(args.workers) as pool:
        for v in pool.imap(refit,jobs,chunksize=1):
            print(round(perf_counter()-start),v['readings'],v['readout'],v['method'],
                  *[round(v[k],2) if v[k] is not None else '-' for k in ('nose','pitch','bank','misfit','shown')],v['limits'],flush=True)
            out.append(v)
    OUT.write_text(json.dumps(out,allow_nan=False,separators=(',',':'))+'\n')


if __name__ == '__main__':
    main()

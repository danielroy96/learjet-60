"""Paired mass, finer time grid and a uniform-wind translation check."""
import argparse
import json
import numpy as np

import assembly_free as F
import assembly_paths as A
import elevator_mass as E
import section_fall as R

OUT=A.BASE/'assembly-matched.json'
EPOCHS=np.unique(np.r_[F.TIMES_OUT,np.arange(1201.)])


def central():
    # Repeat the same measured-in-the-model geometry across all the aerodynamic
    # and initial rotation draws from the earlier experiment.
    example=json.loads(A.OUT.read_text())['draws']['selected']['central']
    pieces=F.draws()
    shapes=E.draw(np.random.default_rng(4),turn='assembly',indices=[example['index']])
    centers={}
    for name,body in pieces.items():
        v=shapes[name]
        body[:,:9]=[float(v[key][0]) for key in R.FIELDS[:9]]
        centers[name]=np.tile([v['gx'][0],v['gy'][0],0.],(F.N,1))
    for k,col in enumerate(('middle','outboard_loaded','outboard','loaded','bare')):
        b=pieces[col][0]
        np.testing.assert_allclose(b[0]/b[1],example['values'][k],rtol=1.e-12)
    return pieces,F.offsets((pieces,centers))


def translation(lib):
    raw=R.sections(np.random.default_rng(271),F.N)
    parts=F.draws()
    for k,v in raw.items():
        np.testing.assert_array_equal(v,parts[k])
    times=np.array([0.,.02,.1,.25,.5,1.,2.])
    weather=np.full_like(F.VOLUME,[0,0,0,.5])
    wind=np.array([12.,-5.,1.])
    t=F.LAUNCH[0]
    start=F.start(t,'low')[:8]
    b=parts['loaded'][:len(start)]
    original=F.fly(lib,b,start,t,times=times,weather=weather)
    moved=start.copy()
    moved[:,3:6]+=wind
    weather[...,:3]=wind
    result=F.fly(lib,b,moved,t,times=times,weather=weather)
    result[:,:,:3]-=times[None,:,None]*wind
    result[:,:,3:6]-=wind
    assert np.all(np.isfinite(result))
    diff=np.max(abs(original-result),axis=(0,1))
    print('Translation',diff,flush=True)
    np.testing.assert_allclose(original,result,atol=1.e-5,rtol=1.e-6)
    np.testing.assert_allclose(original[:,:,13:],original[:,:,:3]-start[:,None,:3],atol=5.e-7)


def run():
    lib=F.library()
    translation(lib)
    bodies,arms=central()
    rows=[]
    t=F.LAUNCH[0]
    base=np.searchsorted(EPOCHS,F.TIMES_OUT)
    np.testing.assert_array_equal(EPOCHS[base],F.TIMES_OUT)
    for k in F.SAMPLES:
        path=F.fly(lib,bodies['loaded'],F.start(t,k),t,times=EPOCHS)
        assert np.all(np.isnan(path[:,-1,0]))
        selected={}
        coarse=F.examine(lib,bodies,arms,path[:,base],t,'loaded',True)
        fine=F.examine(lib,bodies,arms,path,t,'loaded',True,epochs=EPOCHS,selected=selected)
        assert fine['cases'][0][1]['best']<=coarse['cases'][0][1]['best']
        assert fine['all']['best']<=coarse['all']['best']
        stop=1+int(np.searchsorted(EPOCHS,selected['time']))
        a=path[selected['draw'],:stop]
        trace=np.column_stack([EPOCHS[:stop],a[:,:3].round(2)]).tolist()
        # Refine the child integration of the selected illustration.
        starts=np.array(selected['initial'])
        ends=F.land(lib,starts,np.array(selected['beta'])[:,None],scale=.02)[:,0,:]
        change=np.max(abs(ends-np.array(selected['land'])),axis=0)
        print('Selected child endpoint change',change,flush=True)
        # The first screen used scale 0.45. Check a second refinement.
        near=F.land(lib,starts,np.array(selected['beta'])[:,None],scale=.01)[:,0,:]
        np.testing.assert_allclose(ends,selected['land'],atol=1.,rtol=0.)
        np.testing.assert_allclose(ends,near,atol=.005,rtol=0.)
        selected['refined']=ends.tolist()
        print(k,coarse['all']['best'],fine['all']['best'],fine['cases'][0][1],selected['time'],flush=True)
        rows.append(dict(attitude=k,coarse=coarse,fine=fine,selected=selected,path=trace))
    return dict(release=t,runs=rows)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check',action='store_true')
    payload=json.dumps(run(),allow_nan=False,separators=(',',':'))+'\n'
    if cli.parse_args().check:
        assert payload==OUT.read_text()
        print('Matched mass and dense time grid reproduced.')
    else:
        OUT.write_text(payload)

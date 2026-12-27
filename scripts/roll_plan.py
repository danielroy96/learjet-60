"""Roll increments due to a spanwise cut. See docs/rolling-moment.md."""
import argparse
import json
import numpy as np

import tail_plan as P
from partial_loss import PLANE, STATIONS
from onset_timing import DATA

OUT=DATA/'roll-plan.json'
B=float(np.ptp(P.wing(60)[0]))
X=P.X0+P.CG[1]*P.MAC


def elliptical(ar,n=120,nc=6):
    # Unit span. Zero-sweep quarter chord. The high-aspect ratio
    # comparison approaches the classical lifting-line result.
    edge=-.5*np.cos(np.linspace(0,np.pi,2*n+1))
    y=np.column_stack([edge[:-1],edge[1:]])
    chord=4/(ar*np.pi)*np.sqrt(np.maximum(0.,1.-(2*y)**2))
    incidence,rate=P.solve(y,-.25*chord,.75*chord,nc,roll_span=1.)
    lift=incidence[1]/incidence[0]
    damping=-np.dot(y.mean(1),rate[3])/rate[0]
    np.testing.assert_allclose(rate[1],0.,atol=1.e-10)
    np.testing.assert_allclose(np.dot(y.mean(1),incidence[3]),0.,atol=1.e-10)
    return dict(aspect=ar,cl=lift,lp=damping,lineCl=2*np.pi*ar/(ar+2),lineLp=-np.pi*ar/(4*(ar+4)))


def derive(station,n=60,nc=6,mirror=False,mach=.74):
    nominal='elevator' if station is None else 'outer'
    y1=P.wing(n)[0]
    y2=P.tail('intact',n,station=station)[0]
    y=np.vstack([y1,y2]).mean(1)
    def calculate(kind):
        return P.panel(kind,n,nc,mach,mirror=mirror,gap=3.1,split=True,qref=X,station=station,roll_span=B)
    def roll(legs):
        # y is positive to starboard, load is positive up. Positive
        # roll lifts the port side and lowers the starboard side.
        return np.array([-np.dot(y,u[3])/(P.S*B) for u in legs])
    intact,damaged=calculate('intact'),calculate(nominal)
    symmetric=roll(intact)
    np.testing.assert_allclose(symmetric[:3],0.,atol=1.e-9)
    assert symmetric[3]<0.
    total=roll(damaged)
    assert total[3]<0.
    tail_area=intact[0][0]-P.panel('wing',n,nc,mach)[0]
    load=np.array([[u[1]/P.S for u in intact[:2]],
                   [u[3][2*n:].sum()/tail_area for u in intact[:2]]])
    # The two columns reproduce the same initial reference as the pitch model.
    change=total-symmetric
    transfer=np.linalg.solve(load.T,change[:2])
    np.testing.assert_allclose(transfer@load,change[:2],atol=1.e-10)
    # Same coefficients as the pitch calculation when the fourth
    # antisymmetric RHS is dropped.
    dcma=P.response(intact[0])['magnitude'][1]-P.response(damaged[0])['magnitude'][1]
    return dict(n=n,nc=nc,mach=mach,transfer=transfer.tolist(),
                alpha=change[0],q=change[2],intact=symmetric[3],damaged=total[3],pitch=dcma)


def run():
    tests=[elliptical(ar) for ar in (6.,12.,24.,48.)]
    for t in tests:
        print('ellipse',t['aspect'],t['cl'],t['lineCl'],t['lp'],t['lineLp'],flush=True)
    params=json.loads(PLANE.read_text())
    cases={}
    for key in STATIONS:
        s=params[key]['station']
        vals=[derive(s,g['n'],g['nc']) for g in params[key]['grids']]
        for v,g in zip(vals,params[key]['grids'],strict=True):
            np.testing.assert_allclose(v['pitch'],g['dCma'],atol=1.e-8)
        flip=derive(s,mirror=True)
        for k in ('alpha','q','transfer'):
            np.testing.assert_allclose(vals[1][k],-np.asarray(flip[k]),atol=1.e-9)
        for k in ('intact','damaged','pitch'):
            np.testing.assert_allclose(vals[1][k],flip[k],atol=1.e-9)
        cases[key]=vals+[derive(s,mach=0.)]
        print(key,vals[1],flush=True)
    # Scale estimates from two LJ-25D loadings, Berger et al. (2017),
    # Tables 4, 7 and 8. The 60 has a different wing and no tip tanks.
    weights=np.array([12026.6,14281.3]) * .45359237
    inertia=np.array([11985.,26446.]) * (.45359237*9.80665*.3048)
    gyration=np.sqrt(inertia/weights)
    return dict(span=B,cases=cases,ellipse=tests,comparison=dict(
        weights=weights.tolist(),inertia=inertia.tolist(),gyration=gyration.tolist(),
        eFold=(1./np.array([2.278,1.035])).tolist()))


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check',action='store_true')
    args=cli.parse_args()
    d=run()
    if args.check:
        def same(u,v):
            if isinstance(u,dict):
                assert u.keys()==v.keys()
                for k in u:
                    same(u[k],v[k])
            elif isinstance(u,list) and isinstance(u[0],dict):
                for p,q in zip(u,v,strict=True):
                    same(p,q)
            else:
                np.testing.assert_allclose(u,v,atol=1.e-9)
        same(d,json.loads(OUT.read_text()))
        print('Checked symmetry, pitch and all roll coefficients.')
    else:
        OUT.write_text(json.dumps(d,separators=(',',':'),allow_nan=False)+'\n')

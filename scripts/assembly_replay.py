"""Plot paths for five release models with identical fragment masses and drag."""
import argparse
import json
import numpy as np
from scipy.integrate import solve_ivp
import assembly_paths as A
from elevator_split import samples,ground

OUT=A.BASE/'assembly-replay.json'


def points(legs,release):
    path=[]
    for i,segment in enumerate(legs):
        path.extend(samples(segment)[int(i>0):])
    for p in path:
        p[0]=round(p[0]-release,3)
    assert np.all(np.diff(np.array(path)[:,0])>0)
    return path


def pressure(f,t,y):
    air=f.field([t,y[1],y[0],y[2]])[0]
    return .5*air[3]*np.linalg.norm(y[3:6]-air[:3])**2


def plot(config,b):
    f=A.Trial(**config)
    trace=[]
    check=A.verify_leg((config,0,b),trace)
    angle,bearing,duration=b['setting']
    release=config['release']
    parent=points(trace[:-2],release) if duration else []
    split=b['split'][0]
    children=[dict(id=g,touch=leg.t[-1],miss=miss,path=points([leg],release))
              for g,leg,miss in zip(A.GROUPS,trace[-2:],b['miss'],strict=True)]
    result=dict(release=release,split=split,lift=None,parent=parent,children=children,
                qRelease=pressure(f,release,f.at[1:])/1000.)
    if duration:
        norm=np.hypot(b['lift'],b['drag'])/(9.80665*f.sigma)
        force=[norm*pressure(f,t,trace[1].sol(t)) for t in np.linspace(split-5.,split,51)]
        np.testing.assert_allclose(force[-1],b['force_ratio'],atol=1.e-6)
        time=trace[1].t[0]+np.arange(0.,duration,.02)
        velocities=trace[1].sol(time).T
        env=f.field(np.stack([time,velocities[:,1],velocities[:,0],velocities[:,2]],axis=1))
        dynamic=.5*env[:,3]*np.sum((velocities[:,3:6]-env[:,:3])**2,axis=1)
        k=int(dynamic.argmax())
        result.update(peak=[time[k]-release,dynamic[k]/1000.,dynamic[k]*norm],
                      lift=release+f.wait,heightAtSplit=b['split'][3],qSplit=b['q']/1000.,
                      angle=angle,bearing=bearing,duration=duration,ratio=b['ratio'],
                      air=np.linalg.norm(check['air'][:2]),force=[min(force),max(force)])
    return result


def rotating(config,record):
    f=A.Trial(**config)
    example=record['selected']
    np.testing.assert_allclose(f.beta,example['beta'])
    children=[]
    release=config['release']
    for beta,start,end,g,site in zip(example['beta'],example['initial'],example['refined'],A.GROUPS,A.TARGETS,strict=True):
        def rhs(t,y):
            air=f.field([t,y[1],y[0],max(0.,y[2])])[0]
            v=y[3:]-air[:3]
            return np.r_[y[3:],-air[3]*np.linalg.norm(v)*v/(2*beta)-[0.,0.,9.80665]]
        leg=solve_ivp(rhs,(start[0],A.END),start[1:],method='DOP853',rtol=1.e-9,atol=1.e-9,
                      max_step=1.,events=ground,dense_output=True)
        assert leg.status==1
        np.testing.assert_allclose(np.r_[leg.y[:2,-1],leg.t[-1]],end,rtol=0.,atol=.005)
        children.append(dict(id=g,touch=leg.t[-1],miss=np.linalg.norm(leg.y[:2,-1]-site),path=points([leg],release)))
    t,*pos=example['launch']
    assert release<t
    return dict(release=release,split=t,lift=None,parent=record['path'],children=children,
                qRelease=pressure(f,release,f.at[1:])/1000.,qSplit=pressure(f,t,pos)/1000.,
                heightAtSplit=pos[2],air=np.linalg.norm(example['air'][:2]),
                sample=record['attitude'],index=example['draw'])


def run():
    data=json.loads(A.OUT.read_text())
    ref=data['rows'][1]
    config=ref['config']
    assert config==dict(release=A.DATUM[0],profile='central',parent='loaded',child=1)
    A.setup(data['draws'],A.compile_model())
    r=json.loads((A.BASE/'assembly-matched.json').read_text())
    free=min(r['runs'],key=lambda s:max(s['selected']['miss']))
    late=next(row['best'] for row in data['later'] if all(row[k]==config[k] for k in ('profile','parent','child')))
    cases=dict(fit=plot(config,ref['best']),transfer=plot(config,ref['transfer']),
               free=rotating(config,free),early=plot(config,ref['direct']),
               late=plot(config|dict(release=late['split'][0]),late))
    for key,v in cases.items():
        print(key,v['release'],v['split'],v.get('air'),[p['miss'] for p in v['children']],v.get('force'))
        for child in v['children']:
            assert abs(child['path'][0][0]+v['release']-v['split'])<.00051
            assert abs(child['path'][-1][0]+v['release']-child['touch'])<.00051
    return dict(early=A.DATUM[0],targets=data['targets'],cases=cases)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check',action='store_true')
    args=cli.parse_args()
    payload=json.dumps(run(),allow_nan=False,separators=(',',':'))+'\n'
    if args.check:
        assert payload==OUT.read_text()
        print('Five displayed cases verified.')
    else:
        OUT.write_text(payload)

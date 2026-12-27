"""Illustrative mass moments and reference shifts of the recovered groups."""
import argparse
import json
import numpy as np

from retained_mass import body,WEIGHTS,O,P
from partial_loss import PLANE,SCALE

OUT=O.DATA/'cut-reference.json'


def calculate():
    result={}
    construction=json.loads(SCALE.read_text())['draws']['selected']
    plan=json.loads(PLANE.read_text())
    for profile in ('central','light','heavy'):
        rows=body(profile)
        for approach in ('Span','Area'):
            key=profile+approach
            out={}
            for weight in WEIGHTS:
                row=rows[key+'-'+weight]
                m=row['mass']
                original=np.array([-row['aft'],-row['left'],-row['high']])
                shift=-m*original/(8750-m)
                np.testing.assert_allclose(m*original+(8750-m)*shift,0.,atol=1.e-12)
                assert plan[key]['station']<row['relative']<1.
                # An independent difference of the two point-mass inertias.
                inertia=m*(original[0]**2+original[2]**2)+(8750-m)*(shift[0]**2+shift[2]**2)
                np.testing.assert_allclose(inertia,8750*m/(8750-m)*(row['aft']**2+row['high']**2))
                out[weight]=dict(body=row,nominalShift=shift.tolist(),inertia=inertia)
            src=construction[profile]
            np.testing.assert_allclose(out['loaded']['body']['mass']-out['bare']['body']['mass'],
                                       src['masses'][1]-src['masses'][2])
            result[key]=out
    return dict(mac=P.MAC,span=P.SPAN,nominal=8750,cuts=result)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check',action='store_true')
    args=cli.parse_args()
    d=calculate()
    for key,values in d['cuts'].items():
        print(key,[(round(b['body']['mass'],3),np.round(np.array(b['nominalShift'])*1000,3).tolist())
                   for b in values.values()])
    text=json.dumps(d,separators=(',',':'),allow_nan=False)+'\n'
    if args.check:
        assert text==OUT.read_text()
        print('All mass and center offsets reproduced.')
    else:
        OUT.write_text(text)

"""Summarise the two release-velocity integrations from elevator_sites.py."""
import argparse
from itertools import product
import json
from pathlib import Path

import numpy as np
from elevator_sites import compare, mix, LIMITS, LANDMARKS, OUT, SEEDS, lead

CHOICES = dict(equal=(.5, .5), limited=(.1, .05))
CORNERS = list(product((0., 1.), repeat=2))


def summary(r):
    replicates = np.array(r['common'])
    cells = replicates.mean(0)
    alternate = np.array(r['independent'])
    single = np.array(r['single'])
    assert cells.shape == (16, 2, 2, 2, 2)
    # Scale out a common normalizer per event & time window. It cancels
    # from all mixture ratios and retains the relative likelihood of gliding.
    scale = cells.max(axis=(1, 2, 3, 4), keepdims=True)
    # Timing-region-dependent joint mixtures. The optimum of a linear
    # mean is attained at a corner. Maximise the competitor in each region
    # independently, then minimise the support for the later pair.
    adverse = cells.max(axis=(1,2))
    adverse[:, 1, 1] = cells[:, :, :, 1, 1].min(axis=(1,2))
    output = {'cells': (cells/scale).reshape(16, 4, 4).round(14).tolist(),
              'floor': compare(adverse).round(5).tolist()}
    assert np.min(output['cells']) > 0
    for name, shares in CHOICES.items():
        y = mix(cells, shares)
        score = compare(y)
        checks = np.stack([compare(mix(x, shares)) for x in replicates])
        group = []
        for j, g in enumerate(shares):
            before, after = ((1-g)*single[0,j] + g*single[1,j]).T
            group.append(np.log(after/before).reshape(4, 4))
        output[name] = {
            'logs': score.round(5).tolist(),
            'separateDrag': compare(mix(alternate, shares)).round(5).tolist(),
            'alone': np.array(group).round(5).tolist(),
            'runs': checks.round(5).tolist(),
            'spread': np.ptp(checks, axis=0).round(5).tolist()}
        print(name, 'all', score[0].round(3), 'spread', np.ptp(checks, axis=0).max().round(4),
              'alone', np.array(group)[:, 0, 0].round(3), 'split', output[name]['separateDrag'][0][0])
    output['corners'] = np.stack([compare(mix(cells, shares)) for shares in CORNERS]).round(5).tolist()
    print('extreme full at lift', np.array(output['corners'])[:, 0, 0], 'min all', np.min(output['corners']))
    return output


def combine(inputs):
    data = {'limits': LIMITS, 'landmarks': LANDMARKS, 'seeds': SEEDS,
            'shares': CHOICES, 'corners': CORNERS, 'points': inputs[0]['points']}
    data['goals'] = inputs[0]['goals']
    for key, r in zip(('baseline', 'adjusted'), inputs, strict=True):
        assert data['goals'] == r['goals'] and inputs[0]['location'] == r['location']
        assert r['landmarks'] == list(LANDMARKS) and r['limits'] == [list(v) for v in LIMITS]
        assert r['points'] == data['points'] and r['seeds'] == list(SEEDS)
        assert r['advance'] == lead(key == 'adjusted')
        data[key] = {'advance': r['advance']}
        for name in ('broad', 'weighted'):
            print(key, name)
            data[key][name] = summary(r[name])
    return data


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('folder', type=Path, help='Folder holding sites-{figure,outboard,both}-{baseline,adjusted}.json')
    cli.add_argument('--output', type=Path, default=OUT)
    args = cli.parse_args()
    result = {}
    for location in ('figure','outboard','both'):
        print(location)
        records = [json.loads((args.folder / f'sites-{location}-{k}.json').read_text()) for k in ('baseline', 'adjusted')]
        assert records[0]['location'] == location
        result[location] = combine(records)
    assert len({r['points'] for r in result.values()}) == 1
    args.output.write_text(json.dumps(result, allow_nan=False, separators=(',', ':'))+'\n')

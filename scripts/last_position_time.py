"""Check whether 9.25 s could be missing from the end of the ADS-B trace.

Uses only public/data/a9ab17.json and numbers printed in the NTSB preliminary
report. Run from the repository root: python scripts/last_position_time.py
"""
import json
import math
import statistics

DAY = 86400
REPORT = 64182.0        # 17:49:42, whole seconds in the report
BANK = 64143.0          # 17:49:03, last call marked on an NTSB map
COMMENT = 64162.0       # 17:49:22, final comment
START = 63900.0         # 17:45:00, start of the comparison windows
RATE = 50000.0          # ft/min, "exceeding" in the report
SDP_LATENCY = 0.7       # s, SRT-047 Rev. 4, 3.3.1.2.3
KT = 0.514444


def load(path='public/data/a9ab17.json'):
    data = json.load(open(path))
    rows = []
    for r in data['trace']:
        t = (data['timestamp'] + r[0]) % DAY
        if t >= START - 60 and r[4] is not None and r[10] is not None:
            rows.append((t, r[1], r[2], r[10], r[4]))
    return rows


def step(a, b):
    n = (b[1] - a[1]) * 110800
    e = (b[2] - a[2]) * 111320 * math.cos(math.radians((a[1] + b[1]) / 2))
    return math.hypot(n, e)


def flown(rows):
    """Seconds needed to cover the positions at the reported ground speeds."""
    return sum(step(a, b) / ((a[4] + b[4]) / 2 * KT) for a, b in zip(rows, rows[1:]))


def missing(rows):
    """Time needed by the positions and speeds, less the time on the stamps."""
    return flown(rows) - (rows[-1][0] - rows[0][0])


def height(rows, t):
    for a, b in zip(rows, rows[1:]):
        if a[0] <= t <= b[0]:
            return a[3] + (b[3] - a[3]) * (t - a[0]) / (b[0] - a[0])
    raise ValueError(t)


def shifted(rows, count, by):
    return rows[:-count] + [(r[0] + by,) + r[1:] for r in rows[-count:]]


def fpm(rows, window):
    """Mean descent rate over the fixes within `window` of the last archive fix."""
    first = next(r for r in rows if r[0] >= window)
    return (first[3] - rows[-1][3]) / (rows[-1][0] - first[0]) * 60


def synthetic(gap):
    """Made-up curved descent with speeds in whole knots and a hidden time gap."""
    rows, x, y = [], 0.0, 0.0
    for i in range(61):
        t = i * 0.5
        v, a = 230 - 4 * t, math.radians(170 + 4 * t)
        rows.append((t + (0 if t < 20 else -gap), 26.6 + y / 110800,
                     -80.1 + x / (111320 * math.cos(math.radians(26.6))), 0, round(v / KT)))
        x += v * 0.5 * math.sin(a)
        y += v * 0.5 * math.cos(a)
    return rows


def main():
    rows = load()
    end = rows[-1]
    gap = REPORT - end[0]
    tail = [r for r in rows if r[0] >= BANK]
    span = tail[-1][0] - tail[0][0]

    # The same length of flight, ending at every earlier fix from 17:45:00.
    earlier = []
    for j in range(len(rows)):
        part = [r for r in rows[:j + 1] if r[0] >= rows[j][0] - span]
        if rows[j][0] - span < START or rows[j][0] > BANK:
            continue
        earlier.append(missing(part))

    # Every one-digit change of the seconds, among errors up to the minute's end.
    seconds = int(end[0] % 60)
    later = range(seconds + 1, 60)
    single = [s for s in later if (s // 10 == seconds // 10) + (s % 10 == seconds % 10) == 1]

    speed = -(end[3] - height(rows, end[0] - 3)) / 3          # ft/s over the last 3 s
    result = {
        'source': 'public/data/a9ab17.json and NTSB ERA27MA026 preliminary report, page 4',
        'archive_end': end[0], 'report_end': REPORT, 'difference_s': round(gap, 2),
        'difference_range_s': {'cut_off': [round(gap, 2), round(gap + 1, 2)],
                               'rounded': [round(gap - .5, 2), round(gap + .5, 2)]},
        'speed_check': {
            'from': tail[0][0], 'archive_span_s': round(span, 2),
            'needed_s': round(flown(tail), 2), 'missing_s': round(missing(tail), 2),
            'last_10_s_missing_s': round(missing([r for r in rows if r[0] >= end[0] - 10]), 2),
            'earlier_windows': len(earlier),
            'earlier_median_s': round(statistics.median(earlier), 2),
            'earlier_range_s': [round(min(earlier), 2), round(max(earlier), 2)],
            'synthetic_none_s': round(missing(synthetic(0)), 2),
            'synthetic_hidden_9_25_s': round(missing(synthetic(9.25)), 2)},
        'descent_fpm': {
            'comment_height_ft': round(height(rows, COMMENT)),
            'comment_to_archive_end': round((height(rows, COMMENT) - end[3]) / (end[0] - COMMENT) * 60),
            'comment_to_report_end': round((height(rows, COMMENT) - end[3]) / (REPORT - COMMENT) * 60),
            'windows': [{'s': w, 'archive': round(fpm(rows, end[0] - w)),
                         'last_fix_moved': round(fpm(shifted(rows, 1, gap), end[0] - w)),
                         'last_five_moved': round(fpm(shifted(rows, 5, gap), end[0] - w))}
                        for w in (.5, 1, 2, 3, 5, 10, 20, 30)]},
        'coast': {'horizontal_m': round(end[4] * KT * gap), 'height_change_ft': round(-speed * gap),
                  'one_25_ft_step_s': round(25 / speed, 3)},
        'latency_ratio': round(gap / SDP_LATENCY, 1),
        'one_digit': {'from_second': seconds, 'later_seconds': len(later),
                      'one_digit_changes': len(single), 'values': single,
                      'share': round(len(single) / len(later), 2)}}
    return result


if __name__ == '__main__':
    out = main()
    with open('public/data/last-position-time.json', 'w') as f:
        json.dump(out, f, indent=1)
        f.write('\n')
    print(json.dumps(out, indent=1))

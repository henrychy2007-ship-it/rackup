from drillgeo import *

# Paths keep this far from other balls: a real kiss needs 2R, and the app draws balls a little
# larger than scale, so leave visible daylight between a path and any ball it passes.
CLEAR = 2 * R + 0.07

POCKETS = [(0, 0), (4, 0), (0, 4), (4, 4), (0, 8), (4, 8)]
SPINS = ['stun', 'none', 'topspin', 'backspin', 'stop']
DISTS = [x / 4 for x in range(2, 21)]


def hits(path, others):
    return any(seg_dist(o, a, b) < CLEAR for o in others for a, b in zip(path, path[1:]))


def scratch(path):
    for p in POCKETS:
        pc = into(p)
        for a, b in zip(path[1:], path[2:]):
            if seg_dist(pc, a, b) < 0.22: return True
        if math.hypot(*sub(path[-1], pc)) < 0.35: return True
    return False


def pocket_ok(ball, pocket):
    """Side pockets only take balls coming in within ~50 degrees of square."""
    if pocket[1] != 4: return True
    o = norm(sub(into(pocket), ball))
    return abs(o[0]) >= math.cos(math.radians(50))


def plan(balls, cue, order, prefer=(12, 35)):
    """order: [(n, pocket)]. Picks spin and distance for each shot so the next cut stays in `prefer` degrees."""
    pos = dict(balls)
    order = list(order)
    left = set(pos)
    out, report = [], []
    if cue == 'auto':
        # Ball in hand: 1.4 diamonds behind the first ball on a 20-degree cut, on whichever side is clear.
        n0, p0 = order[0]
        o = norm(sub(into(p0), pos[n0]))
        g = ghost(pos[n0], p0)
        for ang in (20, -20, 30, -30, 12, -12):
            a = math.radians(ang)
            d = (o[0] * math.cos(a) - o[1] * math.sin(a), o[0] * math.sin(a) + o[1] * math.cos(a))
            c = sub(g, mul(d, 1.4))
            if LO_X < c[0] < HI_X and LO_Y < c[1] < HI_Y and not any(seg_dist(pos[m], c, g) < CLEAR for m in pos if m != n0):
                cue = c
                break
    for k, (n, pocket) in enumerate(order):
        left.discard(n)
        others = [pos[m] for m in left]
        ca = cut_angle(cue, pos[n], pocket)
        if k == len(order) - 1:
            path = cue_after(cue, pos[n], pocket, 'stop', 0)
            spin = 'stop'
        else:
            nn, np_fixed = order[k + 1]
            best = None
            for np_ in ([np_fixed] if np_fixed else POCKETS):
             for spin_ in SPINS:
                for d in ([0] if spin_ == 'stop' else DISTS):
                    p = cue_after(cue, pos[n], pocket, spin_, d)
                    if hits(p, others) or scratch(p): continue
                    rest = p[-1]
                    if any(math.hypot(*sub(rest, o)) < 2 * R + 0.05 for o in others): continue
                    if not pocket_ok(pos[nn], np_): continue
                    nxt = cut_angle(rest, pos[nn], np_)
                    if nxt > 55: continue
                    # cue ball must also see the next ball (no blocker between)
                    g = ghost(pos[nn], np_)
                    if any(seg_dist(o, rest, g) < CLEAR for m, o in pos.items() if m in left and m != nn): continue
                    if any(seg_dist(o, pos[nn], into(np_)) < CLEAR for m, o in pos.items() if m in left and m != nn): continue
                    lo, hi = prefer
                    pen = 0 if lo <= nxt <= hi else min(abs(nxt - lo), abs(nxt - hi))
                    dist_next = math.hypot(*sub(rest, pos[nn]))
                    pen += math.hypot(*sub(into(np_), pos[nn])) * 4
                    pen += abs(dist_next - 1.6) * 3 + d * 0.5 + (0 if spin_ in ('stun', 'none', 'stop') else 2)
                    if best is None or pen < best[0]: best = (pen, spin_, d, p, nxt, np_)
            if best is None: raise SystemExit(f'no route for ball {n}')
            _, spin, d, path, nxt, chosen = best
            order[k + 1] = (nn, chosen)
        report.append(f'{n}->{pocket} cut {ca:3.0f} {spin:8s} rest {r2(path[-1])}')
        out.append({'ball': n, 'pocket': list(pocket), 'cue': [r2(p) for p in path], 'spin': spin})
        cue = path[-1]
    return out, report


RUNOUTS = {
    'D12': dict(cue='auto', balls={1: (0.45, 0.6), 2: (3.55, 0.55), 3: (0.4, 4.6), 4: (3.55, 3.75), 5: (3.5, 7.4)},
                order=[(1, (0, 0)), (2, None), (4, None), (3, None), (5, None)]),
}

if __name__ == '__main__':
    for k, v in RUNOUTS.items():
        print(k)
        for line in plan(v['balls'], v['cue'], v['order'])[1]: print(' ', line)

RUNOUTS.update({
    # Silver: five-ball spread, mid-table balls
    'D15': dict(cue='auto', balls={1: (1.2, 1.2), 2: (2.9, 1.6), 3: (1, 3.4), 4: (3.1, 4.6), 5: (1.3, 6.6)},
                order=[(1, (0, 0)), (2, None), (4, None), (3, None), (5, None)]),
    # Gold: pattern with a rail ball
    'D18': dict(cue='auto', balls={1: (0.6, 2.4), 2: (3.91, 2.2), 3: (2.3, 1.0), 4: (0.8, 5.4), 5: (3.0, 6.9)},
                order=[(1, (0, 0)), (3, None), (2, None), (4, None), (5, None)]),
    # Platinum: balls near the head rail and a cluster-free spread
    'D23': dict(cue='auto', balls={1: (2.6, 5.2), 2: (1.0, 6.4), 3: (3.4, 6.8), 4: (0.6, 2.6), 5: (2.2, 0.7)},
                order=[(1, (4, 4)), (3, None), (2, None), (4, None), (5, None)]),
    # Platinum: rail runner
    'D24': dict(cue='auto', balls={1: (0.09, 1.6), 2: (3.91, 2.9), 3: (0.09, 5.6), 4: (3.91, 6.4), 5: (2.0, 7.2)},
                order=[(1, (0, 0)), (2, None), (3, None), (4, None), (5, None)]),
    # Diamond: up-and-down table pattern
    'D29': dict(cue='auto', balls={1: (3.2, 1.3), 2: (0.9, 6.8), 3: (1.3, 1.8), 4: (3.3, 6.2), 5: (2.0, 4.6)},
                order=[(1, (4, 0)), (2, None), (3, None), (4, None), (5, None)]),
    # Master: tough angles, two rail balls
    'D35': dict(cue='auto', balls={1: (0.09, 3.0), 2: (3.3, 0.8), 3: (1.6, 6.9), 4: (3.91, 5.0), 5: (1.1, 1.3)},
                order=[(1, (0, 0)), (2, None), (5, None), (4, None), (3, None)]),
    # Master: ten-ball run
    'D36': dict(cue='auto', balls={1: (1.0, 1.0), 2: (3.0, 1.2), 3: (0.6, 3.2), 4: (3.5, 3.0), 5: (1.6, 4.4),
                                     6: (3.2, 5.0), 7: (0.7, 6.0), 8: (2.6, 6.8), 9: (1.8, 2.4), 10: (3.4, 7.2)},
                order=[(1, (0, 0)), (2, None), (9, None), (3, None), (4, None), (5, None), (6, None), (7, None), (8, None), (10, None)]),
})

RUNOUTS['D30'] = dict(cue='auto', balls={1: (2.8, 2.6), 2: (0.7, 1.4), 3: (3.5, 5.6), 4: (1.2, 4.9), 5: (2.4, 7.2)},
                      order=[(1, (4, 0)), (2, None), (4, None), (3, None), (5, None)])

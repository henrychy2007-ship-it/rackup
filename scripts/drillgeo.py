"""Geometry helpers for authoring drill diagrams (diamond units, x 0..4, y 0..8 from the foot rail)."""
import math

R = 0.09  # ball radius in diamonds (2.25" ball, 12.5" diamond)
LO_X, HI_X, LO_Y, HI_Y = R, 4 - R, R, 8 - R


def sub(a, b): return (a[0] - b[0], a[1] - b[1])
def add(a, b): return (a[0] + b[0], a[1] + b[1])
def mul(a, k): return (a[0] * k, a[1] * k)
def dot(a, b): return a[0] * b[0] + a[1] * b[1]
def norm(a):
    l = math.hypot(*a) or 1
    return (a[0] / l, a[1] / l)


def into(p):
    """Aim point just inside a pocket mouth."""
    x, y = p
    nx = 0.1 if x == 0 else (3.9 if x == 4 else x)
    ny = 0.1 if y == 0 else (7.9 if y == 8 else y)
    return (nx, ny)


def ghost(ball, pocket):
    return sub(ball, mul(norm(sub(into(pocket), ball)), 2 * R))


def cut_angle(cue, ball, pocket):
    g = ghost(ball, pocket)
    i = norm(sub(g, cue))
    o = norm(sub(into(pocket), ball))
    return math.degrees(math.acos(max(-1, min(1, dot(i, o)))))


def travel(start, d, dist):
    """Roll from start in direction d for dist diamonds, bouncing off cushions. Returns points after start."""
    pts = []
    p = start
    left = dist
    for _ in range(6):
        ts = []
        if d[0] > 1e-9: ts.append(((HI_X - p[0]) / d[0], 'x'))
        if d[0] < -1e-9: ts.append(((LO_X - p[0]) / d[0], 'x'))
        if d[1] > 1e-9: ts.append(((HI_Y - p[1]) / d[1], 'y'))
        if d[1] < -1e-9: ts.append(((LO_Y - p[1]) / d[1], 'y'))
        t, axis = min(ts)
        if t >= left:
            pts.append(add(p, mul(d, left)))
            return pts
        p = add(p, mul(d, t))
        pts.append(p)
        left -= t
        d = (-d[0], d[1]) if axis == 'x' else (d[0], -d[1])
    return pts


def cue_after(cue, ball, pocket, spin, dist):
    """Cue path: start, contact (ghost), then the natural roll for the given spin."""
    g = ghost(ball, pocket)
    i = norm(sub(g, cue))
    o = norm(sub(into(pocket), ball))
    if spin == 'stop' or dist <= 0:
        return [cue, g]
    if cut_angle(cue, ball, pocket) < 6:
        d = mul(i, -1) if spin == 'backspin' else i
    else:
        t = norm(sub(i, mul(o, dot(i, o))))
        d = {'stun': t, 'none': norm(add(t, mul(o, 0.35))), 'topspin': norm(add(t, mul(o, 0.8))),
             'backspin': norm(sub(t, mul(o, 0.7)))}[spin]
    return [cue, g] + travel(g, d, dist)


def r2(p): return [round(p[0], 2), round(p[1], 2)]


def seg_dist(p, a, b):
    ab = sub(b, a)
    t = max(0, min(1, dot(sub(p, a), ab) / (dot(ab, ab) or 1)))
    return math.hypot(*sub(p, add(a, mul(ab, t))))

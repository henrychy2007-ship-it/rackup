"""Builds src/content/drills.v1.json: keeps the 8 original drills and adds 28 more (6 per tier).

Run from the repo root:  python3 scripts/gen_drills.py
Geometry (contact points, cue-ball roll, run-out position play) is computed in drillgeo.py / runouts.py.
"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from drillgeo import *
from runouts import RUNOUTS, plan

ROOT = os.path.join(os.path.dirname(__file__), '..')
SRC = os.path.join(ROOT, 'src/content/drills.v1.json')

TIP = {'none': (0, 0, 'Center'), 'stop': (0, -0.3, 'Stop'), 'backspin': (0, -0.6, 'Draw'),
       'topspin': (0, 0.6, 'Follow'), 'stun': (0, -0.15, 'Stun')}
SPIN_COACH = {
    'none': dict(bridge='FLAT AND LOW', strike='Centre ball. Smooth, medium pace.', mt='STRAIGHT THROUGH',
                 mc='A centre-ball hit lets the cue ball roll naturally off the object ball. Nothing fancy: just a straight cue.',
                 through='Stay down until the ball drops. The cue keeps moving through the line of the shot.', chip='STAY DOWN'),
    'stop': dict(bridge='FLAT AND LOW', strike='Just below centre. Firm enough to slide.', mt='SLIDES, THEN STOPS',
                 mc='The cue ball slides without spin into the object ball and dies on contact.',
                 through='Short, level finish. Grip loose, no jab.', chip='LEVEL FINISH'),
    'backspin': dict(bridge='LOW AND STABLE', strike='One to two tips below centre. Smooth acceleration.', mt='SPINS BACKWARDS',
                     mc='Backspin grips the cloth after contact and pulls the cue ball back toward you.',
                     through='Long, low follow-through. Let the cue finish on the cloth.', chip='FULL EXTENSION'),
    'topspin': dict(bridge='RAISED SLIGHTLY', strike='One tip above centre. Medium pace.', mt='ROLLS THROUGH',
                    mc='Topspin keeps the cue ball rolling forward after contact, in the direction of the shot.',
                    through='Finish long and level. Lifting the cue kills the follow.', chip='LONG FINISH'),
    'stun': dict(bridge='FLAT AND LOW', strike='Just below centre. Firmer than you think.', mt='STUNS OFF SQUARE',
                 mc='With no spin at contact, the cue ball leaves along the tangent line, square to the object ball.',
                 through='Crisp, level stroke. Accelerate through the ball.', chip='CRISP STROKE'),
}


def pos_text(p):
    x, y = p
    return f'{x:g} across from the left rail, {y:g} up from the foot rail'


def cue_for_cut(ball, pocket, angle, dist):
    """Cue ball position giving `angle` degrees of cut, `dist` diamonds from contact (positive angle = cut to the left)."""
    o = norm(sub(into(pocket), ball))
    g = ghost(ball, pocket)
    a = math.radians(angle)
    d = (o[0] * math.cos(a) - o[1] * math.sin(a), o[0] * math.sin(a) + o[1] * math.cos(a))
    return r2(sub(g, mul(d, dist)))


def single(id_, name, tag, tier, cue, ball, pocket, spin, dist, zone, goal, hook, cover, target, extra_setup=(), notes=()):
    if isinstance(cue, tuple) and len(cue) == 3:
        cue = tuple(cue_for_cut(ball, pocket, *cue[1:]))
    path = cue_after(cue, ball, pocket, spin, dist)
    scoring = 'pot' if tag in ('potting', 'bank') else 'zone'
    tx, ty, lab = TIP[spin]
    c = SPIN_COACH[spin]
    setup = [f'Object ball: {pos_text(ball)} (in diamonds).', f'Cue ball: {pos_text(cue)}.', *extra_setup,
             'Reset the same layout every shot.']
    note = ('Make: the object ball drops cleanly. Anything else is a Miss.' if scoring == 'pot'
            else 'In zone: pot and the cue ball stops in the zone. Close: within half a diamond of it. Missed the pot? Tap Out.')
    d = dict(id=id_, name=name, tag=tag, tier=tier, testLayout=False, rated=tag != 'bank', shots=10, scoring=scoring,
             goal=goal, setup=setup, scoringNote=note,
             tip=dict(x=tx, y=ty, label=lab, notes=[c['strike'], *notes] if notes else [c['strike']]),
             diagram=dict(cueBall=r2(cue), objectBall=r2(ball), pocket=list(pocket),
                          paths=[dict(kind='cue', points=[r2(p) for p in path]),
                                 dict(kind='object', points=[r2(ball), r2(into(pocket))])]),
             coach=dict(hook=hook, coverLabel=cover, bridge=c['bridge'], strikeCaption=c['strike'], spin=spin,
                        mechanicsTitle=c['mt'], mechanicsCaption=c['mc'], throughCaption=c['through'], throughChip=c['chip'],
                        targetCaption=target))
    if zone:
        d['diagram']['zone'] = zone
    return d


def bank(id_, name, tier, ball, pocket, rail, goal, hook, cover, target):
    """Object ball off one rail (rail: 'left'|'right'|'head'|'foot') into pocket; cue ball placed for a 10-degree cut."""
    t = into(pocket)
    m = {'left': (2 * LO_X - t[0], t[1]), 'right': (2 * HI_X - t[0], t[1]),
         'foot': (t[0], 2 * LO_Y - t[1]), 'head': (t[0], 2 * HI_Y - t[1])}[rail]
    o = norm(sub(m, ball))
    # rail contact point
    if rail in ('left', 'right'):
        k = ((LO_X if rail == 'left' else HI_X) - ball[0]) / o[0]
    else:
        k = ((LO_Y if rail == 'foot' else HI_Y) - ball[1]) / o[1]
    hit = add(ball, mul(o, k))
    g = sub(ball, mul(o, 2 * R))
    a = math.radians(10)
    d = (o[0] * math.cos(a) - o[1] * math.sin(a), o[0] * math.sin(a) + o[1] * math.cos(a))
    cue = sub(g, mul(d, 1.6))
    c = SPIN_COACH['none']
    return dict(id=id_, name=name, tag='bank', tier=tier, testLayout=False, rated=False, shots=10, scoring='pot', goal=goal,
                setup=[f'Object ball: {pos_text(ball)} (in diamonds).', f'Cue ball: {pos_text(r2(cue))}.',
                       f'Aim the object ball at the {rail} rail, at {pos_text(r2(hit))}.', 'Reset the same layout every shot.'],
                scoringNote='Make: the object ball banks in. Anything else is a Miss.',
                tip=dict(x=0, y=0, label='Center', notes=['Centre ball, medium pace. Too hard and the angle widens.']),
                diagram=dict(cueBall=r2(cue), objectBall=r2(ball), pocket=list(pocket),
                             paths=[dict(kind='cue', points=[r2(cue), r2(g)]),
                                    dict(kind='object', points=[r2(ball), r2(hit), r2(t)])]),
                coach=dict(hook=hook, coverLabel=cover, bridge=c['bridge'], strikeCaption='Centre ball. Medium pace, no side.', spin='none',
                           mechanicsTitle='MIRROR THE POCKET', mechanicsCaption='Picture the pocket reflected in the rail. Send the object ball straight at that reflection.',
                           throughCaption=c['through'], throughChip=c['chip'], targetCaption=target))


def circle_at_end(id_, cue, ball, pocket, spin, dist, r=0.5):
    if isinstance(cue, tuple) and len(cue) == 3:
        cue = tuple(cue_for_cut(ball, pocket, *cue[1:]))
    end = cue_after(cue, ball, pocket, spin, dist)[-1]
    return dict(shape='circle', at=r2(end), r=r)


def runout(id_, name, tier, goal, hook, cover):
    v = RUNOUTS[id_]
    steps, _ = plan(v['balls'], v['cue'], v['order'])
    # Number the balls in the order they are played, so the drawing reads 1, 2, 3...
    relabel = {s['ball']: i + 1 for i, s in enumerate(steps)}
    v = dict(v, balls={relabel[n]: p for n, p in v['balls'].items()})
    steps = [dict(s, ball=relabel[s['ball']]) for s in steps]
    balls = [dict(n=n, at=list(p)) for n, p in sorted(v['balls'].items())]
    n = len(balls)
    first = steps[0]
    start = first['cue'][0]
    b1 = dict(v['balls'])[first['ball']]
    setup = [f'Cue ball in hand: start {pos_text(start)}.'] + [f'Ball {b["n"]}: {pos_text(b["at"])}.' for b in balls] + [
        'Follow the numbered order in the drawing. Mark spots with chalk or stickers so you can re-rack fast.',
        f'{10 // n} racks of {n} balls = 10 shots.' if n < 10 else 'One rack of 10 balls = 10 shots.']
    order = ' → '.join(str(s['ball']) for s in steps)
    return dict(id=id_, name=name, tag='cueBall', tier=tier, testLayout=False, rated=True, shots=10, scoring='run',
                goal=goal, setup=setup,
                scoringNote='Log every ball. In: potted and the cue ball finished close to the spot in the drawing. Close: potted but out of line for the next. Out: missed, put the ball back and play it again.',
                tip=dict(x=0, y=0, label='Center', notes=['Each shot has its own spin: follow the drawing.',
                                                          'Plan two balls ahead before you get down.']),
                diagram=dict(cueBall=r2(start), objectBall=list(b1), pocket=first['pocket'],
                             paths=[dict(kind='cue', points=first['cue']), dict(kind='object', points=[list(b1), r2(into(first['pocket']))])],
                             rack=dict(balls=balls, steps=[{k: s[k] for k in ('ball', 'pocket', 'cue', 'spin')} for s in steps])),
                coach=dict(hook=hook, coverLabel=cover, bridge='SET IT EVERY SHOT', strikeCaption='Read the drawing: each shot names its own strike.',
                           spin='none', mechanicsTitle='THINK ONE AHEAD',
                           mechanicsCaption=f'Order: {order}. Before each shot, pick where the cue ball must stop for the next ball, then choose the spin that gets it there.',
                           throughCaption='Same pre-shot routine on every ball. Rushing the easy ones loses racks.', throughChip='ROUTINE',
                           targetCaption='In = potted and on the spot for the next. Close = potted, out of line. Out = missed, replay it.'))


def build():
    lib = json.load(open(SRC))
    keep = {d['id']: d for d in lib['drills'] if d['id'] in {'D01', 'D02', 'D03', 'D04', 'D05', 'D06', 'D07', 'D08'}}
    tiers = {'D01': 'bronze', 'D04': 'bronze', 'D02': 'silver', 'D05': 'silver', 'D06': 'silver',
             'D03': 'gold', 'D07': 'gold', 'D08': 'gold'}
    for k, t in tiers.items():
        keep[k] = {**keep[k], 'tier': t}

    new = []
    # ---------- Bronze ----------
    new.append(single('D09', 'Straight into the side', 'potting', 'bronze', (2.1, 4), (0.6, 4), (0, 4), 'none', 0, None,
                      'Pot a straight ball into the side pocket every time.', 'The side pocket is bigger than you think.',
                      'STRAIGHT IN, DEAD CENTRE', 'Make = drops clean in the side. Rattles count as a Miss.'))
    z = circle_at_end('D10', (2.2, 2.2), (0.9, 0.9), (0, 0), 'stop', 0, 0.35)
    new.append(single('D10', 'Short stop shot', 'speed', 'bronze', (2.2, 2.2), (0.9, 0.9), (0, 0), 'stop', 0, z,
                      'Stop the cue ball dead on a short straight shot.', 'Where it hits is where it stays.',
                      'STOP IT ON THE SPOT', 'In zone = stops within a ball of contact. Close = rolls a little. Missed pot = Out.'))
    new.append(single('D11', 'Easy cut to the corner', 'potting', 'bronze', (2.4, 2.6), (1.1, 1.4), (0, 0), 'none', 1.2, None,
                      'Learn a gentle cut by aiming at the ghost ball.', 'Aim at the ghost, not the ball.',
                      'HIT THE GHOST BALL', 'Make = drops clean. Anything else is a Miss.'))
    new.append(runout('D12', 'Five hangers', 'bronze', 'Pot five balls hanging near the pockets, in order.',
                      'Your first run-out.', 'FIVE BALLS, ONE AT A TIME'))
    # ---------- Silver ----------
    new.append(single('D13', 'Cut into the side', 'potting', 'silver', (2.3, 2.6), (0.8, 3.3), (0, 4), 'none', 1.0, None,
                      'Cut a ball into the side pocket without hitting the point.', 'Hit the middle of the side pocket.',
                      'CUT INTO THE SIDE', 'Make = drops clean in the side. Anything else is a Miss.'))
    z = circle_at_end('D14', ('cut', -25, 1.6), (1.2, 1.6), (0, 0), 'backspin', 1.6, 0.5)
    new.append(single('D14', 'Draw off a cut', 'cueBall', 'silver', ('cut', -25, 1.6), (1.2, 1.6), (0, 0), 'backspin', 1.6, z,
                      'Pull the cue ball back off a cut into a target circle.', 'Draw works on cuts too.',
                      'DRAW BACK TO THE CIRCLE', 'In zone = pot and stop in the circle. Close = half a diamond off. Missed pot = Out.'))
    new.append(runout('D15', 'Five-ball spread', 'silver', 'Run five balls spread around the table.',
                      'Think one ball ahead.', 'PLAY POSITION, NOT POTS'))
    # ---------- Gold ----------
    new.append(single('D16', 'Back cut', 'potting', 'gold', ('cut', 40, 1.4), (1.4, 1.5), (0, 0), 'none', 1.2, None,
                      'Pot a ball when the cue ball is past the pocket line.', 'Trust the ghost ball on the back cut.',
                      'THE BACK CUT', 'Make = drops clean. Anything else is a Miss.'))
    z = circle_at_end('D17', (2.6, 4.2), (1.3, 1.6), (0, 0), 'topspin', 4.5, 0.5)
    new.append(single('D17', 'Two-rail position', 'cueBall', 'gold', (2.6, 4.2), (1.3, 1.6), (0, 0), 'topspin', 4.5, z,
                      'Send the cue ball two rails into a target circle.', 'Use the rails, not just the cloth.',
                      'TWO RAILS TO THE CIRCLE', 'In zone = pot and finish in the circle. Close = half a diamond off. Missed pot = Out.'))
    new.append(runout('D18', 'Gold pattern', 'gold', 'Five balls with a rail ball in the pattern.',
                      'Shape for the next one decides it.', 'GOLD PATTERN') if 'D18' in RUNOUTS else None)
    # ---------- Platinum ----------
    new.append(single('D19', 'Frozen rail cut', 'potting', 'platinum', ('cut', 30, 1.8), (3.91, 2.2), (4, 0), 'none', 0.8, None,
                      'Pot a ball frozen to the side rail.', 'Hit ball and rail at the same time.',
                      'BALL AND RAIL TOGETHER', 'Make = drops clean. Anything else is a Miss.'))
    z = circle_at_end('D20', (2.8, 3.8), (0.8, 1.2), (0, 0), 'backspin', 3.0, 0.5)
    new.append(single('D20', 'Long draw', 'speed', 'platinum', (2.8, 3.8), (0.8, 1.2), (0, 0), 'backspin', 3.0, z,
                      'Draw the cue ball back three diamonds on command.', 'Distance is a stroke, not a hit.',
                      'THREE DIAMONDS BACK', 'In zone = pot and stop in the circle. Close = half a diamond off. Missed pot = Out.'))
    z = circle_at_end('D21', (1.0, 4.2), (2.0, 2.0), (4, 0), 'stun', 2.0, 0.5)
    new.append(single('D21', 'Stun across the table', 'cueBall', 'platinum', (1.0, 4.2), (2.0, 2.0), (4, 0), 'stun', 2.0, z,
                      'Stun the cue ball off the tangent line into a circle.', 'Square off, every time.',
                      'STUN TO THE CIRCLE', 'In zone = pot and finish in the circle. Close = half a diamond off. Missed pot = Out.'))
    new.append(bank('D22', 'Bank to the side', 'platinum', (2.6, 2.8), (0, 4), 'right',
                      'Bank a ball off the far rail into the side pocket.', 'Mirror the pocket in the rail.',
                      'BANK IT IN THE SIDE', 'Make = drops in the side. Anything else is a Miss.'))
    new.append(runout('D23', 'Head-rail pattern', 'platinum', 'Five balls clustered at the head end.',
                      'Small moves win.', 'SOFT SHAPE, SHORT ROLLS') if 'D23' in RUNOUTS else None)
    new.append(runout('D24', 'Rail runner', 'platinum', 'Five balls on the rails, run them in order.',
                      'Rail balls punish lazy shape.', 'OFF THE RAIL, ON THE SPOT') if 'D24' in RUNOUTS else None)
    # ---------- Diamond ----------
    new.append(single('D25', 'Thin cut, long', 'potting', 'diamond', ('cut', 50, 3.5), (3.6, 1.0), (4, 0), 'none', 1.5, None,
                      'Shave a long thin cut into the corner.', 'Feather it, don\'t fear it.',
                      'THE THIN ONE', 'Make = drops clean. Anything else is a Miss.'))
    z = circle_at_end('D26', ('cut', 0, 2.4), (2, 2), (4, 0), 'backspin', 1.8, 0.5)
    new.append(single('D26', 'Spot-to-spot draw', 'speed', 'diamond', ('cut', 0, 2.4), (2.0, 2.0), (4, 0), 'backspin', 1.8, z,
                      'Pot from the foot spot and draw back up table.', 'Control the length of the table.',
                      'DRAW THE LENGTH', 'In zone = pot and stop in the circle. Close = half a diamond off. Missed pot = Out.'))
    z = circle_at_end('D27', (2.8, 4.8), (1.4, 1.8), (0, 0), 'topspin', 7.0, 0.5)
    new.append(single('D27', 'Three-rail position', 'cueBall', 'diamond', (2.8, 4.8), (1.4, 1.8), (0, 0), 'topspin', 7.0, z,
                      'Take the cue ball around three rails into a circle.', 'Speed and spin, together.',
                      'AROUND THE TABLE', 'In zone = pot and finish in the circle. Close = half a diamond off. Missed pot = Out.'))
    new.append(bank('D28', 'Cross-corner bank', 'diamond', (2.0, 4.6), (4, 0), 'left',
                      'Bank a ball across the table into the far corner.', 'The hardest bank most players never practise.',
                      'CROSS-CORNER BANK', 'Make = drops in the corner. Anything else is a Miss.'))
    new.append(runout('D29', 'Up and down', 'diamond', 'Five balls that force you up and down the table.',
                      'Speed control end to end.', 'LENGTH OF THE TABLE') if 'D29' in RUNOUTS else None)
    new.append(runout('D30', 'Diamond pattern', 'diamond', 'Five balls, no easy angles.',
                      'Every ball sets the next.', 'NO FREE SHOTS'))
    # ---------- Master ----------
    new.append(single('D31', 'Long rail cut', 'potting', 'master', (1.6, 6.8), (3.91, 3.0), (4, 0), 'none', 0.8, None,
                      'Pot a ball frozen to the rail from distance.', 'Master the shot that ends matches.',
                      'LONG ON THE RAIL', 'Make = drops clean. Anything else is a Miss.'))
    z = circle_at_end('D32', ('cut', 0, 2.8), (2.8, 1.2), (4, 0), 'backspin', 3.0, 0.5)
    new.append(single('D32', 'Power draw', 'speed', 'master', ('cut', 0, 2.8), (2.8, 1.2), (4, 0), 'backspin', 3.0, z,
                      'Draw the cue ball back the length of the table.', 'Power with control.',
                      'ALL THE WAY BACK', 'In zone = pot and stop in the circle. Close = half a diamond off. Missed pot = Out.'))
    z = circle_at_end('D33', (1.0, 5.0), (2.4, 2.4), (4, 0), 'topspin', 5.5, 0.4)
    new.append(single('D33', 'Follow to a small circle', 'cueBall', 'master', (1.0, 5.0), (2.4, 2.4), (4, 0), 'topspin', 5.5, z,
                      'Two-rail follow into a smaller circle.', 'Smaller target, same stroke.',
                      'HIT THE SMALL CIRCLE', 'In zone = pot and finish in the circle. Close = half a diamond off. Missed pot = Out.'))
    new.append(bank('D34', 'Long bank', 'master', (2.2, 5.2), (0, 0), 'head',
                      'Bank a ball the length of the table.', 'Pure feel for angles.',
                      'THE LONG BANK', 'Make = drops in the corner. Anything else is a Miss.'))
    new.append(runout('D35', 'Master pattern', 'master', 'Five balls with two on the rails and tough angles.',
                      'Run it like a pro.', 'NOTHING EASY'))
    new.append(runout('D36', 'Ten-ball run', 'master', 'Run all ten balls in order.',
                      'The full rack.', 'TEN IN A ROW'))
    new = [d for d in new if d]

    drills = [keep[k] for k in sorted(keep)] + new
    for i, d in enumerate(drills):
        d['number'] = i + 1
    # key order: keep JSON readable
    order = ['id', 'number', 'name', 'tag', 'tier', 'testLayout', 'rated', 'shots', 'scoring', 'goal', 'setup', 'scoringNote', 'tip', 'diagram', 'coach']
    drills = [{k: d[k] for k in order if k in d} for d in drills]
    json.dump({'version': 2, 'drills': drills}, open(SRC, 'w'), indent=2)
    print(len(drills), 'drills')


if __name__ == '__main__':
    build()

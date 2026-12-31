import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { PlanInk, PlanTurn, type Box, type FloorPlan, type InkMarks, type InkName } from 'kyr-cartographer';
import type { Frame } from '../../src/creation/protocol';
import { QuestionMenu } from '../../src/frame/question-menu';
import type { Choice } from '../../src/presentation/choice-list';
import { ChoiceIds } from '../../src/presentation/choice-ids';
import type { FloorSheet } from '../../src/presentation/floor-sheet';
import { Typography } from '../../src/presentation/typography';
import { Guidance } from './guidance';
import { PlanPainted } from './plans/plan-painted';
import type { ReaderApp } from './reader-app';

interface Drawn { plan: FloorPlan; box: Box; scale: number; marks: InkMarks; turned: boolean;
  // The room the page has for it, from the corner of the marks, in points of the page.
  seen: Box }
interface Pressed { id: string; name: string; choice?: Choice; led: boolean }
type Size = readonly [w: number, h: number];

// The floor painted, cut away (PlanPainted), the room the company is in known by its lantern alone; and over it, there
// before it is, the marks (PlanInk): the names, and where a room, a stair or a way on is pressed. What is pressed is a
// row of the page's, and does as it does; where there is no row, nothing is pressed.
export class PlanDrawn {
  // The last sheet the engine sent each page, so that a plan opened again is there at once.
  private static readonly held = new WeakMap<ReaderApp, FloorSheet>();
  static View({ app, frame }: { app: ReaderApp; frame: Frame }) {
    const [sheet, sent] = useState(PlanDrawn.held.get(app)), room = useRef<HTMLDivElement>(null);
    const [size, fit] = useState<Size>();
    useEffect(() => {
      let on = true;
      void app.engine.request<FloorSheet | null>({ kind: 'floor' }).catch(() => null).then(next => {
        if (on && next) { PlanDrawn.held.set(app, next); sent(next); }
      });
      return () => { on = false; };
    }, [app, frame.revision]);
    useLayoutEffect(() => {
      const el = room.current!, seen = new ResizeObserver(() => { fit([el.clientWidth, el.clientHeight]); });
      seen.observe(el);
      return () => { seen.disconnect(); };
    }, []);
    const now = sheet?.here === frame.screen.place.id ? sheet : undefined;
    return <div className="plan-room" ref={room}>
      {now && size && size[0] > 0 && <PlanDrawn.Floor app={app} frame={frame} sheet={now} size={size} />}</div>;
  }
  private static Floor({ app, frame, sheet, size }: { app: ReaderApp; frame: Frame; sheet: FloorSheet; size: Size }) {
    const drawn = useMemo(() => PlanDrawn.drawn(sheet, size), [sheet, size]);
    const pressed = useMemo(() => PlanDrawn.pressed(app, frame, sheet), [app, frame, sheet]),
      { marks, box, scale, plan, seen } = drawn;
    const [w, h] = [box[2] * scale, box[3] * scale];
    return <div className="plan-floor" data-plan={sheet.plan.made} data-turned={drawn.turned
      || undefined} style={{ width: w, height: h }}>
      <PlanPainted.View name={`${sheet.key}${drawn.turned ? ' turned' : ''}`} plan={plan} here={sheet.here} left={box[0] / PlanInk.unit} top={box[1] / PlanInk.unit}
        square={scale * PlanInk.unit} seen={seen} />
      <svg className="plan-over" viewBox={box.join(' ')} role="group" aria-label="The rooms and ways you know on this floor">
        {marks.rooms.map(r => PlanDrawn.spot(app, pressed(r.id), <path d={r.d} className="edge" />,
          r.id === sheet.here))}
        {marks.stairs.map(s => PlanDrawn.spot(app, pressed(s.id), <path d={s.d} className="edge" />))}
        {marks.ends.map(e => PlanDrawn.spot(app, pressed(e.id, e.way),
          <circle cx={e.at[0]} cy={e.at[1]} r="13" className="edge" />))}
        {marks.names.map(n => PlanDrawn.name(n, n.id === sheet.here))}
      </svg>
      {marks.north && <p className="north" style={{ left: (marks.north[0] - box[0]) * scale, top: (marks.north[1] - box[1]) * scale }} aria-label="North is to the right">N<span aria-hidden="true"> →</span></p>}
    </div>;
  }
  // Turned by the whole floor's own shape, known or not, so that it never turns round as more is found; its names as
  // tall as the page's small print whatever the scale, and at a phone's width those a step away before the rest,
  // which are written only where there is room outside.
  private static drawn(sheet: FloorSheet, [w, h]: Size): Drawn {
    const { plan: laid, names, here, alike } = sheet, turned = laid.width > laid.height !== w > h && Math.abs(w - h) > 80;
    const plan = turned ? PlanTurn.of(laid) : laid, [x, y, wide, tall] = PlanInk.frame(plan);
    const near = w < PlanDrawn.phone, room = Math.min((w - (near ? PlanDrawn.beside : 0)) / wide, h / tall,
      near ? PlanDrawn.closest : PlanDrawn.most);
    const scale = PlanPainted.whole(room * PlanInk.unit) / PlanInk.unit;
    // A name may stand anywhere in the room there is, past the drawing's own edge.
    const [across, down] = [w / scale, h / scale], within = [x + (wide - across) / 2, y + (tall - down) / 2, across,
      down] as const;
    const called = Object.fromEntries(Object.entries(names).map(([id, name]) => [id, Typography.curl(name)]));
    return { turned, scale, plan, box: [x, y, wide, tall],
      seen: [(wide * scale - w) / 2, (tall * scale - h) / 2, w, h],
      marks: PlanInk.marks(plan, { names: called, here, near, within, ...alike && { alike },
        // Which way is north is said at its corner.
        ...turned && { north: [x + wide - 32 / scale, y, 32 / scale, 16 / scale] as const }, size: Math.max(9, (near ? 13 : 14) / scale) }) };
  }
  private static readonly most = 2.2;
  private static readonly phone = 560;
  // As near as a phone shows a small floor: so far out that there is ground about the room stood in, where its ways go.
  private static readonly closest = 1.05;
  // The width kept at a phone's for a name beside the drawing.
  private static readonly beside = 76;
  // The row of the page's that goes to each place, and whether it is the one the page leads by.
  private static pressed(app: ReaderApp, { screen, leaf, question, combat }: Frame, sheet: FloorSheet): (id: string,
    way?: string) => Pressed {
    const choices = QuestionMenu.drawn({ screen, question, combat }, 'here',
      []).choices.flatMap(c => [c, ...c.children ?? []]);
    const led = Guidance.shown(app) ? leaf.glance?.acts.find(a => a.continues)?.choice : undefined;
    return (id, way) => {
      const to = sheet.off[id] ?? id, exits = screen.exits.filter(e => e.destination.id === to);
      const exit = exits.find(e => ChoiceIds.under(e.id, way ?? id)) ?? exits[0];
      const choice = (exit && choices.find(c => ChoiceIds.under(c.id,
        exit.id))) ?? choices.find(c => c.id === `travel:${to}`);
      return { id, name: Typography.curl(sheet.names[id] ?? ''), ...choice && id !== sheet.here ? { choice } : {},
        led: !!led && !!choice && id !== sheet.here
          && (led === choice.id || (!!exit && ChoiceIds.under(led, exit.id))) };
    };
  }
  private static spot(app: ReaderApp, { id, name, choice, led }: Pressed, mark: React.ReactNode, here = false) {
    const go = choice && !choice.disabled;
    // The scene is what a step comes to, and the page it is told on.
    // One that is a risk, or is held to be taken, is taken by its row, which says so.
    const take = () => { if (go) { app.setState({ view: 'here' },
      () => { if (!choice.risk && !choice.grave && !choice.press) { app.choose(choice); } }); } };
    const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault();
      e.stopPropagation(); take(); } };
    return <g key={id} className={['spot', here ? 'here' : '', go ? 'go' : '',
      led ? 'led' : ''].filter(Boolean).join(' ')} data-place={id}
      {...here ? { 'aria-current': 'location' as const } : {}}
      {...go ? { role: 'button', tabIndex: 0, onClick: take, onKeyDown: key, 'data-act': choice.id,
        'aria-label': Typography.curl(choice.label) } : {}}>
      <title>{choice?.disabled ? `${name}: ${Typography.curl(choice.disabled)}` : name}</title>{mark}</g>;
  }
  private static name({ id, lines, at: [x, y], size }: InkName, here: boolean) {
    return <text key={`name ${id}`} className={here ? 'here' : undefined} fontSize={size} strokeWidth={size * 0.3}>
      {lines.map((line, i) => <tspan key={i} x={x} y={y + i * size * 1.05}>{line}</tspan>)}</text>;
  }
}

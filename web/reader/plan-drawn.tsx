import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { PlanInk, PlanTurn, type InkMarks, type InkName } from 'kyr-cartographer';
import type { Frame } from '../../src/creation/protocol';
import { QuestionMenu } from '../../src/frame/question-menu';
import type { Choice } from '../../src/presentation/choice-list';
import { ChoiceIds } from '../../src/presentation/choice-ids';
import type { FloorSheet } from '../../src/presentation/floor-sheet';
import { Typography } from '../../src/presentation/typography';
import { Guidance } from './guidance';
import type { ReaderApp } from './reader-app';

interface Drawn { still: string; box: string; scale: number; marks: InkMarks; turned: boolean }
interface Pressed { id: string; name: string; choice?: Choice; led: boolean }
type Size = readonly [w: number, h: number];

// The floor drawn, cut away (PlanInk): a picture that is made once and stands while nothing more of the floor is known,
// and over it what changes with a step: the company's light, the names, and where a room, a stair or a way on is
// pressed. What is pressed is a row of the page's, and does as it does; where there is no row, nothing is pressed.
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
      { marks, box, scale } = drawn;
    const [w, h] = box.split(' ').slice(2).map(n => Number(n) * scale);
    return <div className="plan-floor" data-plan={sheet.plan.made} data-turned={drawn.turned || undefined} style={{ width: w, height: h }}>
      <PlanDrawn.Still key={sheet.key} svg={drawn.still} />
      <svg className="plan-over" viewBox={box} role="group" aria-label="The rooms and ways you know on this floor">
        <radialGradient id="plan-lantern"><stop offset="0" className="lit" /><stop offset="1" className="dark" /></radialGradient>
        {marks.rooms.map(r => PlanDrawn.spot(app, pressed(r.id), <path d={r.d} className="edge" />, r.id === sheet.here))}
        {marks.stairs.map(s => PlanDrawn.spot(app, pressed(s.id), <path d={s.d} className="edge" />))}
        {marks.ends.map(e => PlanDrawn.spot(app, pressed(e.id, e.way), <circle cx={e.at[0]} cy={e.at[1]} r="13" className="edge" />))}
        {marks.names.map(n => PlanDrawn.name(n, n.id === sheet.here))}
      </svg>
      {drawn.turned && <p className="north" aria-label="North is to the right">N<span aria-hidden="true"> →</span></p>}
    </div>;
  }
  // As a picture by itself: the page lays it out and paints over it as it does any other, and never its lines again.
  private static readonly Still = memo(function Still({ svg }: { svg: string }) {
    const [src, set] = useState('');
    useEffect(() => {
      const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      set(url);
      return () => { URL.revokeObjectURL(url); };
    }, [svg]);
    return src ? <img className="plan-still" src={src} alt="" draggable={false} /> : null;
  });
  // Turned by the whole floor's own shape, known or not, so that it never turns round as more is found; its names as
  // tall as the page's small print whatever the scale, and at a phone's width only those a step away.
  private static drawn(sheet: FloorSheet, [w, h]: Size): Drawn {
    const { plan: laid, names, here } = sheet, turned = laid.width > laid.height !== w > h && Math.abs(w - h) > 80;
    const plan = turned ? PlanTurn.of(laid) : laid, [x, y, wide, tall] = PlanInk.frame(plan);
    const near = w < PlanDrawn.phone, scale = Math.min((w - (near ? PlanDrawn.beside : 0)) / wide, h / tall, PlanDrawn.most);
    // A name may stand anywhere in the room there is, past the drawing's own edge.
    const [across, down] = [w / scale, h / scale], within = [x + (wide - across) / 2, y + (tall - down) / 2, across, down] as const;
    const called = Object.fromEntries(Object.entries(names).map(([id, name]) => [id, Typography.curl(name)]));
    return { turned, scale, box: [x, y, wide, tall].map(n => Math.round(n * 10) / 10).join(' '), still: this.still(sheet.key, turned, plan),
      marks: PlanInk.marks(plan, { names: called, here, near, within, size: Math.max(9, (near ? 13 : 14) / scale) }) };
  }
  private static readonly most = 2.2;
  private static readonly phone = 560;
  // The width kept at a phone's for a name beside the drawing.
  private static readonly beside = 76;
  // The last picture made, for the same floor at another size or another place on it.
  private static last = { key: '', svg: '' };
  private static still(key: string, turned: boolean, plan: FloorSheet['plan']): string {
    const asked = `${key} ${turned}`;
    if (this.last.key !== asked) { this.last = { key: asked, svg: PlanInk.still(plan) }; }
    return this.last.svg;
  }
  // The row of the page's that goes to each place, and whether it is the one the page leads by.
  private static pressed(app: ReaderApp, { screen, leaf, question, combat }: Frame, sheet: FloorSheet): (id: string,
    way?: string) => Pressed {
    const choices = QuestionMenu.drawn({ screen, question, combat }, 'here', []).choices.flatMap(c => [c, ...c.children ?? []]);
    const led = Guidance.shown(app) ? leaf.glance?.acts.find(a => a.continues)?.choice : undefined;
    return (id, way) => {
      const to = sheet.off[id] ?? id, exits = screen.exits.filter(e => e.destination.id === to);
      const exit = exits.find(e => ChoiceIds.under(e.id, way ?? id)) ?? exits[0];
      const choice = (exit && choices.find(c => ChoiceIds.under(c.id, exit.id))) ?? choices.find(c => c.id === `travel:${to}`);
      return { id, name: Typography.curl(sheet.names[id] ?? ''), ...choice && id !== sheet.here ? { choice } : {},
        led: !!led && !!choice && id !== sheet.here
          && (led === choice.id || (!!exit && ChoiceIds.under(led, exit.id))) };
    };
  }
  private static spot(app: ReaderApp, { id, name, choice, led }: Pressed, mark: React.ReactNode, here = false) {
    const go = choice && !choice.disabled;
    // The scene is what a step comes to, and the page it is told on.
    // One that is a risk, or is held to be taken, is taken by its row, which says so.
    const take = () => { if (go) { app.setState({ view: 'here' }, () => { if (!choice.risk && !choice.grave && !choice.press) { app.choose(choice); } }); } };
    const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); take(); } };
    return <g key={id} className={['spot', here ? 'here' : '', go ? 'go' : '', led ? 'led' : ''].filter(Boolean).join(' ')} data-place={id}
      {...here ? { 'aria-current': 'location' as const } : {}}
      {...go ? { role: 'button', tabIndex: 0, onClick: take, onKeyDown: key, 'data-act': choice.id, 'aria-label': Typography.curl(choice.label) } : {}}>
      <title>{choice?.disabled ? `${name}: ${Typography.curl(choice.disabled)}` : name}</title>{mark}</g>;
  }
  private static name({ id, lines, at: [x, y], size }: InkName, here: boolean) {
    return <text key={`name ${id}`} className={here ? 'here' : undefined} fontSize={size} strokeWidth={size * 0.3}>
      {lines.map((line, i) => <tspan key={i} x={x} y={y + i * size * 1.05}>{line}</tspan>)}</text>;
  }
}

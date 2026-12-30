import text from '../../../data/generation/deep/mechanisms.kyrt' with { type: 'text' };
import { KyrTemplates } from '../kyr-template';
import type { DeepLayout, DeepLevel, DeepLink, DeepRoom } from './deep-layout';
import type { MechanismWords } from './deep-purposes';

// What the makers cut where they sealed the way down: the site's old name, their fate, what the keeper cannot bear,
// and the fact reading it teaches.
// kept: what its brittle thing keeps, by the name the site gives it.
interface Words { fate: string; oldup: string; bane?: string; taught?: string; kept?: string }

// The working parts of a deep site, as Kyr: each a thing with states and the changes that move it, and the ways and
// rules that follow from it, in the words its purpose gives them (a mine's cage on a winding wheel, a barrow's portal
// stone on its counterweight). A way between levels that runs only once its gear is freed, with a climb beside it
// meanwhile; a seal across the way down, with the makers' warning cut in it; a drowned level that drains only while
// water is turned onto a wheel a level up and the wheel's chain engaged, and time passes; a hidden way out, found by
// what comes through it (a draft, a thread of daylight). Each acts the same way in every site that has it.
export class DeepMechanisms {
  static readonly q = JSON.stringify;
  static lines(layout: DeepLayout, words: Words, said: MechanismWords): string[] {
    return [...layout.links.flatMap(l => l.mechanism === 'winch' && said.winch ? this.winch(l, said.winch)
      : l.mechanism === 'seal' && said.seal ? this.seal(l, words, said.seal, layout)
        : l.between && l.needs && said.holds ? this.holds(l, said.holds) : []),
    ...said.drowned ? layout.levels.filter(l => l.flooded).flatMap(l => this.drowned(layout, l, said.drowned!)) : [],
    ...said.vent ? this.vent(layout, said.vent) : [],
    ...said.kindling ? this.kindling(layout, said.kindling, words.taught) : [],
    ...said.brittle && words.kept ? this.brittle(layout, said.brittle, words.kept) : []];
  }
  static readonly template = KyrTemplates.parse(text);
  private static kyr(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.group(this.template, group, values, 'deep mechanisms');
  }
  // What fire takes; its light may show what the keeper cannot bear (told), where the site has a bane to teach.
  private static kindling(layout: DeepLayout, k: NonNullable<MechanismWords['kindling']>, taught?: string): string[] {
    const room = this.room(layout, k.role);
    if (!room) { return []; }
    const shows = taught && k.told ? { text: `${k.catches} ${k.told}`, taught } : undefined;
    return this.kyr('kindling', { id: `${room.id}_kindling`, room: room.id, thing: k.thing, whole: k.whole,
      burnt: k.burnt, catches: shows?.text ?? k.catches, teaches: shows ? ` teaches ${shows.taught}` : '' });
  }
  // What sound breaks, and what it keeps until it is broken.
  private static brittle(layout: DeepLayout, b: NonNullable<MechanismWords['brittle']>, kept: string): string[] {
    const room = this.room(layout, b.role), q = this.q;
    return room ? this.kyr('brittle', { id: `${room.id}_brittle`, room: room.id, thing: q(b.thing), sealed: q(b.sealed),
      broken: q(b.broken), breaks: q(b.breaks), name: q(kept), kind: b.keeps }) : [];
  }
  static room(layout: DeepLayout, role: string): DeepRoom | undefined {
    return layout.levels.flatMap(l => l.rooms).find(r => r.role === role);
  }
  // The thing wanted to mend what a deep place does to its village (DeepWrong).
  private static wanted(layout: DeepLayout): string { return `${layout.site}_wanted_kind`; }
  private static way(l: DeepLink): Record<string, string> {
    return { id: l.id, name: l.name, a: l.a, b: l.b, minutes: String(l.minutes) };
  }
  private static winch(l: DeepLink, w: NonNullable<MechanismWords['winch']>): string[] {
    const gear = `${l.id}_wheel`, { lift, lifted } = w;
    return [...this.kyr('winch', { ...this.way(l), gear, kind: w.kind, thing: w.thing, seized: w.seized,
      turning: w.turning, free: w.free, shut: w.shut, climb: w.climb }),
    ...lift && lifted ? this.kyr('winchbelow', { id: l.id, b: l.b, gear,
      lift: this.q(lift), lifted: this.q(lifted) }) : []];
  }
  // Of a climb between levels, never handled here: a second way beside it, made from its foot.
  private static holds({ id, a, b }: DeepLink, w: NonNullable<MechanismWords['holds']>): string[] {
    return this.kyr('holds', { ...w, id, a, b, make: this.q(w.make), made: this.q(w.made) });
  }
  private static seal(l: DeepLink, words: Words, w: NonNullable<MechanismWords['seal']>, layout: DeepLayout): string[] {
    const cut = `${l.id}_cut`;
    const read = w.read.replace('{oldup}', words.oldup).replace('{FATE}', words.fate.toUpperCase());
    return [...this.kyr('seal', { ...this.way(l), kind: w.kind, wall: `${l.id}_wall`, cut, thing: w.thing,
      standing: w.standing, broken: w.broken, breaks: w.break, needs: w.needs ?? 'brawn or crowbar', rebuild: w.rebuild,
      answers: w.answers ? `\n    Change answer ${this.q(w.answers)} from standing to broken needing ${this.wanted(layout)}.` : '',
      builds: w.needs ?? 'brawn', words: w.words, unread: w.unread, label: w.readLabel,
      read: `${read}${words.bane ? ` ${words.bane}` : ''}` }),
    ...words.taught ? this.kyr('sealtold', { cut, a: l.a, taught: words.taught, told: w.told }) : []];
  }
  // A drowned level: every way on it but the one into it is under water until the water is down; it goes down only
  // while the water above is turned onto the wheel and the wheel's chain draws it, a watch at a time.
  private static drowned(layout: DeepLayout, level: DeepLevel, w: NonNullable<MechanismWords['drowned']>): string[] {
    const spring = this.room(layout, 'race_head'), pump = this.room(layout, 'pump'), id = level.id, q = this.q;
    const arrival = layout.links.find(l => l.between && level.rooms.some(r => r.id === l.b))?.b;
    const ways = layout.links.filter(l => !l.between && level.rooms.some(r => r.id === l.a));
    const lines = [...this.kyr('drowned', { level: id }),
      ...ways.flatMap(l => this.kyr('drownedway', { ...this.way(l), kind: l.kind, level: id, flooded: w.flooded,
        sinking: w.sinking })),
      ...arrival ? this.kyr('drownedarrival', { level: id, arrival, deep: w.deep, going: w.going }) : []];
    if (!spring || !pump) { return lines; }
    const gate = `${spring.id}_gate`;
    const outflow = w.flowing && w.diverted ? [layout.levels[0]!.rooms[0]!.id, layout.site].flatMap(at =>
      this.kyr('outflow', { gate, at, flowing: w.flowing!, diverted: w.diverted! })) : [];
    return [...lines, ...outflow, ...this.kyr(w.begun ? 'sluicewrong' : 'sluice', { gate, spring: spring.id,
      gatething: q(w.gate), gateshut: q(w.gateShut), gateopen: q(w.gateOpen), open: q(w.open), shut: q(w.shut),
      key: this.wanted(layout) }), ...this.kyr('pumping', { level: id, gate, chain: `${pump.id}_chain`,
      spring: spring.id, pump: pump.id,
      chainthing: w.chain, slack: w.slack, engaged: w.engaged, engage: w.engage, drained: w.drained,
      running: w.running, idle: w.idle, dry: w.dry, heard: w.heard })];
  }
  // A hidden way out off a room: hidden until what comes through it is followed, then a climb to the open air.
  private static vent(layout: DeepLayout, w: NonNullable<MechanismWords['vent']>): string[] {
    const vent = this.room(layout, 'vent'), way = vent && layout.links.find(l => l.b === vent.id && !l.between);
    if (!vent || !way) { return []; }
    const at = { vent: vent.id, from: way.a, found: `${vent.id}_found` };
    return [...this.kyr('vent', { ...at, foundtext: w.found, byday: w.night ? ' and not dark()' : '', sign: w.sign }),
      ...w.night ? this.kyr('ventnight', { ...at, night: w.night }) : [],
      ...this.kyr('ventways', { ...at, way: way.id, crawl: w.crawl, rungs: w.rungs, site: layout.site })];
  }
}

import text from '../../../data/generation/deep/rooms.kyrt' with { type: 'text' };
import world from '../../../data/generation/scenes/orsino-world.json';
import table from '../../../data/generation/deep/hoards.json';
import { Canon } from '../../canon/canon';
import { ItemNames } from 'kyr-lang';
import { Draw } from '../land/draw';
import { RegionMarvels, type Fragment } from '../region-marvels';
import type { DeepContent, DeepDwellers } from './deep-pacing';
import type { DeepGroup, DeepPurpose } from './deep-purposes';
import type { DeepRoom } from './deep-layout';
import { Counted } from '../../counted';
import { KyrTemplates } from '../kyr-template';
import { Stones } from './stones';
import { DeepPlacement } from './deep-placement';

interface Riddle { question: string; answer: string; kind: string }
type Hoard = [string, string, string];
type Device = NonNullable<DeepPurpose['devices']>[number];
// What a site deals its rooms, by the room (DeepRooms.dealt).
export type DealtRooms = Map<string, { hoard?: Hoard; device?: Device }>;

// What one room of a deep site holds, as Kyr: whoever lives there (with their aspect, and fewer and stronger when
// they are an elite); the trap on the way in; a riddle casket, Orsino's riddle of the depth's difficulty, which opens
// to its right word and pays by its difficulty, and breathes cold on a wrong one; a wonder; what lies about; coin; and
// where a room is special, an earlier party's camp, with what their notebook says of what is below. The casket, the
// coin and the camp are the author's, in data/generation/deep/rooms.kyrt; this chooses and draws them.
export class DeepRooms {
  static readonly q = JSON.stringify;
  static readonly template = KyrTemplates.parse(text);
  static section(group: string, values: Record<string, string>): string[] {
    return KyrTemplates.declared(this.template.sections.filter(t => t.group === group).flatMap(t => t.lines), values,
      `deep rooms ${group}`);
  }
  static readonly riddles = world.riddles as Record<string, Riddle[]>;
  static readonly answers = (world as unknown as { riddleAnswers: Record<string, string[]> }).riddleAnswers;
  // A wrong word's breath, by the riddle's difficulty.
  static readonly breath: Record<string, string> = { easy: '1d4', medium: '1d6', hard: '2d6', deadly: '4d6' };
  // What a right word pays: the treasure tier, by difficulty (Orsino's riddle loot).
  static readonly paid: Record<string, string> = { easy: 'minor', medium: 'minor', hard: 'major', deadly: 'grand' };
  // key: the site's, the world's own in it, by which each room's draws are made with the room's id (DR-013; OR-11175).
  static lines(c: DeepContent, at: { site: string; key: string; purpose: DeepPurpose; first?: string;
    fragment?: Fragment; dealt?: DealtRooms }): string[] {
    const r = c.room, key = `${at.key}:${r.id}`, { hoard, device } = at.dealt?.get(r.id) ?? {};
    return [...c.dwellers ? this.dwellers(c.dwellers, r.id) : [],
      ...c.dwellers && device ? this.placed(device, r.id, c.dwellers.level) : [],
      ...c.trap ? this.snare(c, c.trap) : [],
      ...c.riddle ? this.casket(r.id, { difficulty: c.riddle, purpose: at.purpose, key }) : [],
      ...c.wonder ? this.wonder(c.wonder, r.id, at.fragment) : [],
      ...(c.treasure?.items ?? []).flatMap((kind, n) => this.section('find', { room: r.id, n: String(n),
        name: this.q(this.called(kind, at.purpose)), kind })),
      ...(c.treasure?.stones ?? []).flatMap((g, n) => this.section('stone', { room: r.id, n: String(n), kind: g.kind,
        name: this.q(g.name), type: g.type, worth: String(g.worth), text: this.q(g.text) })),
      ...c.treasure?.coin && DeepPlacement.coined.has(c.guide) 
        ? this.coins(r.id, c.treasure.coin, { key, ...hoard ? { pairs: [hoard] } : {} }) : [],
      ...c.special ? this.camp(r.id, { level: r.level, purpose: at.purpose, first: at.first === r.id }) : [],
      ...c.special ? this.left(r, key) : []];
  }
  // The trap on the way in: on one of the level's plain passages, which have one name among them, told by its ends.
  private static snare({ room }: DeepContent, { way, trap }: NonNullable<DeepContent['trap']>): string[] {
    return RegionMarvels.snare({ id: room.id, way: way.id, trap, under: !room.open,
      ...way.kind === 'tunnel' ? { between: [way.a, way.b] } : {} });
  }
  // A thing by its own name: the makers' own by the name the site gives it, a catalog item by the catalog's.
  static called(id: string, purpose?: DeepPurpose): string {
    const own = Object.values(purpose?.valuables ?? {}).flat().find(v => v.id === id);
    return own ? own.name : ItemNames.called(Canon.item(id)?.name ?? id.replace(/_/g, ' '));
  }
  // What a room's dwellers are called, their aspect with them.
  static label(d: DeepDwellers): string {
    return d.aspect ? d.group.label.replace(/^the /, `the ${d.aspect} `) : d.group.label;
  }
  private static dwellers(d: DeepDwellers, room: string): string[] {
    const q = this.q, g = d.group, label = this.label(d);
    const who = this.who(g);
    // A party's second kind stands beside the first, and is fought with it (data/rules/inhabitants.kyr, beside).
    const b = d.beside, varied = DeepRooms.varied;
    return [...this.section(d.holds ? 'holder' : 'dwellers', { id: d.id, label: q(label), room, role: q(g.role), who,
      count: String(g.count), level: String(d.level), temperament: g.temperament,
      aspect: d.aspect && g.species ? ` Aspect ${d.aspect}.` : '', varied: varied(g.variations),
      ...d.holds ? { they: `T${label.slice(1)}`, s: g.count > 1 ? '' : 's', es: g.count > 1 ? '' : 'es',
        guards: d.holds.map(w => ` Guards ${w}.`).join('') } : {} }),
    ...b ? this.section('beside', { id: b.id, label: q(b.group.label), room, role: q(b.group.role),
      who: this.who(b.group), count: String(b.group.count), level: String(b.level),
      // One set beside by the purpose has the temper written for it; one a party was composed with, its kind's own.
      temper: g.beside?.includes(b.group) ? ` Temperament ${b.group.temperament}.` : '',
      varied: varied(b.group.variations), by: d.id }) : []];
  }
  // Its kind, or its people and calling, as Kyr.
  static who(g: DeepGroup): string {
    return g.species ? `Species ${g.species}.` : `Ancestry ${g.ancestry}. Calling ${g.calling ?? 'warrior'}.`;
  }
  // What its kind is varied by, as a dweller's own words say it.
  static varied(this: void, ids?: string[]): string {
    return (ids ?? []).map(id => ` Variant ${id}.`).join('');
  }
  // What each room of a site draws from a short list of looks, no look twice while the list has another: how its coin
  // lies, and a device among its dwellers, as Orsino sets one in a fifth of its encounters, of the kinds the place has
  // (a tomb's charge, a temple's ward): a thing with its own acts, never someone to fight (OR-10873), and none at all
  // where every look is taken. Each room had drawn by itself, and one deep had told the same rotted pouch in three
  // rooms and the same barricade in two (OR-11896). A room has its own draw where no room before it had the same.
  static dealt(content: readonly DeepContent[], at: { key: string; purpose: DeepPurpose }): DealtRooms {
    const hoards = new Set(this.hoards), devices = new Set(at.purpose.devices ?? []), dealt: DealtRooms = new Map();
    for (const c of content) {
      const key = `${at.key}:${c.room.id}`, d = new Draw(`${key}:device`), kinds = at.purpose.devices ?? [];
      const coin = !!c.treasure?.coin && DeepPlacement.coined.has(c.guide);
      const hoard = coin ? this.untold(this.hoards, hoards, new Draw(`${key}:coins`)) : undefined;
      const device = c.dwellers && kinds.length && d.chance(0.2) ? this.untold(kinds, devices, d) : undefined;
      if (!hoards.size) { this.hoards.forEach(h => hoards.add(h)); }
      dealt.set(c.room.id, { ...hoard ? { hoard } : {}, ...device ? { device } : {} });
    }
    return dealt;
  }
  // One drawn of all, or where it is taken, one drawn of those left, which it is taken from.
  private static untold<T>(all: readonly T[], left: Set<T>, draw: Draw): T | undefined {
    const own = draw.pick([...all]), one = left.has(own) ? own : left.size ? draw.pick([...left]) : undefined;
    if (one !== undefined) { left.delete(one); }
    return one;
  }
  // One of them in a room, by its kind's section.
  static placed(d: Device, room: string, level: number): string[] {
    const q = this.q;
    return this.section(d.kind, { id: `${room}_device`, room, label: q(d.label), seen: q(d.seen), the: d.label.replace(/^an? /, 'the '),
      called: d.label.replace(/^an? /, 'The '), harm: `${Math.min(6, 1 + Math.floor(level / 2))}d6` });
  }
  // A casket with a riddle on its lid and four words with a hollow beside each; the right one opens it.
  private static casket(room: string, at: { difficulty: string; purpose: DeepPurpose; key: string }): string[] {
    const difficulty = at.difficulty;
    const draw = new Draw(`${at.key}:riddle`), q = this.q, id = `${room}_casket`;
    const pool = (this.riddles[difficulty] ?? []).filter(r => (this.answers[r.kind]?.length ?? 0) >= 4);
    if (!pool.length) { return []; }
    const riddle = draw.pick(pool), wrong = draw.shuffle(this.answers[riddle.kind]!
      .filter(a => a.toLowerCase() !== riddle.answer.toLowerCase())).slice(0, 3);
    const tier = at.purpose.finds?.[this.paid[difficulty]!] ?? Stones.tiers[this.paid[difficulty]!] ?? [];
    const own = (at.purpose.valuables?.[this.paid[difficulty]!] ?? []).map(v => v.id);
    const reward = own.length && draw.next() < 0.6 ? draw.pick(own) : tier.length ? draw.pick(tier) : undefined;
    return [...this.section('casket', { id, room, breath: this.breath[difficulty]!, question: riddle.question,
      row: riddle.answer.length === 1 ? 'letters' : 'words' }),
    ...reward ? this.section('gift', { id, name: q(this.called(reward, at.purpose)), kind: reward }) : [],
    ...draw.shuffle([riddle.answer, ...wrong]).flatMap((word, n) => this.section(word === riddle.answer ? 'right' : 'wrong',
      { id, room, word, n: String(n), unit: word.length === 1 ? 'letter' : 'word' }))];
  }
  private static wonder(key: string, room: string, fragment?: Fragment): string[] {
    const found = RegionMarvels.wonders.find(([k]) => k === key);
    return found ? RegionMarvels.wonder(found, room, `${room}_wonder`, { fragment }) : [];
  }
  // How the coin left in a room lies there, each room its own way (one purse rotted through in nearly every room
  // of one barrow: the play-structure investigation's PT-15): the author's, in data/generation/deep/hoards.json.
  static readonly hoards = table.hoards as Hoard[];
  // Or a band's, with its own ways of lying (DeepCarried), drawn by its own key.
  static coins(room: string, coin: number,
    own?: { id?: string; key: string; pairs?: Hoard[] }): string[] {
    const [lying, gathered, name] = new Draw(own ? `${own.key}:coins` : `${room}:coins`).pick(own?.pairs ?? this.hoards);
    return this.section('coins', { id: own?.id ?? `${room}_coins`, room, lying, gathered, name, coin: String(coin),
      count: (Counted.words[coin] ?? String(coin)).toLowerCase() });
  }
  // What the earlier party left at their camp, of what a company carries against the worst (hoards.json#left), none of
  // it dearer than its depth allows (Stones.dearest).
  static readonly kept = table.left;
  private static left({ id: room, level }: DeepRoom, key: string): string[] {
    const draw = new Draw(`${key}:left`), stocks = world.shops as unknown as Record<string, { stock: [string, number][] }>;
    const kinds = this.kept.flatMap((kind, n) => {
      const pool = (stocks[kind]?.stock ?? []).filter(([k]) => Stones.worth(k) <= Stones.dearest(level));
      return pool.length && (n === 0 || draw.next() < 0.5) ? [draw.pick(pool)[0]] : [];
    });
    return kinds.length ? [...this.section('pack', { room }),
      ...kinds.flatMap((kind, n) => this.section('left', { room, n: String(n), name: this.q(this.called(kind)),
        kind: kind! }))] : [];
  }
  private static camp(room: string, at: { level: number; purpose: DeepPurpose; first: boolean }): string[] {
    const camp = at.purpose.camp, journal = camp.journal[Math.min(at.level, camp.journal.length - 1)]!;
    return this.section('camp', { room, journal, scene: at.first ? camp.scene : camp.later ?? camp.scene });
  }
}

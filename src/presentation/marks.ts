import { Counted } from '../counted';
import { FictionalTime } from '../time';
import { Words } from './words';
import type { Mark } from './glance-types';
import { ChoiceList, type Choice, type Section } from './choice-list';
import { Patience } from './patience';
import type { Reckoning } from './danger-sense';
import { LedFight, type KeptFrom } from './led-fight';
import type { Act, ExitRow, Screen, TargetRow } from './screen-types';

// What a choice risks, said on it before it is chosen, wherever it is drawn (the glance, every way, More): a way with
// no coming back, what cannot be undone, a fight and how it would go, a trap, a risk on something not looked at
// closely, something heard in a way in, a bitter night in the open, someone who will not wait, a journey that ends
// after dark (the cold review's quick corrections: mark one-way, irreversible or danger-advancing choices before
// activation).
// Pure: read from the screen's own rows, by what each act is, never by its words.
interface Here {
  acts: Map<string, Act>; exits: ExitRow[]; threat?: TargetRow; screen: Screen;
  // What is done toward whoever warns the company off is no wait to them (see ChoiceList.marked).
  toward?: string;
}
export class Marks {
  static on(screen: Screen, sections: Section[]): Section[] {
    const here: Here = { acts: this.acts(screen), exits: screen.exits, screen,
      ...screen.warned?.id ? { toward: screen.warned.id } : {} };
    const threat = screen.people.find(p => Marks.threat(p));
    if (threat) { here.threat = threat; }
    return sections.map(s => ({ ...s, choices: s.choices.map(c => this.marked(c, s, here)) }));
  }
  private static marked(c: Choice, s: Section, here: Here): Choice {
    const marks = this.of(c, s, here);
    return { ...c, ...marks.length ? { marks } : {},
      ...c.children ? { children: c.children.map(k => this.marked(k, s, here)) } : {} };
  }
  // What a trap does if it goes off, against the company: risked blind, a novice had died of four harm in one round
  // (the product-design review's PD-01). Against the one the row sends first, by name, where it says who; else the
  // weakest ("Risk the humming thing — Edwy goes first", and under it "You have 5 left: it could kill", Edwy whole:
  // the impatient presser of 26 December, P72, P75; OR-11885).
  private static harm(exit: ExitRow | undefined, screen: Screen, act?: Act): string {
    if (!exit?.harm) { return ''; }
    const n = Math.round(exit.harm), who = new Set(Object.values(act?.binds ?? {}));
    const first = screen.party.find(m => who.has(m.ref ?? m.id)), at = first ? this.named(first, screen, ['you', '']) : 'whoever goes first';
    const least = first ?? screen.party.filter(m => m.hp > 0).sort((a, b) => a.hp - b.hp)[0];
    const said = `If it goes off: about ${n} harm to ${at}.`;
    return least && n >= least.hp ? `${said} ${this.named(least, screen, ['You have', ' has'])} ${least.hp} left: it could kill.` : said;
  }
  private static named(m: Screen['party'][number], screen: Screen, [you, after]: readonly [string, string]): string {
    return m === screen.party[0] ? you : `${m.name}${after}`;
  }
  // Every mark one choice carries, the gravest first.
  static of(c: Choice, s: Section, here: Here): Mark[] {
    const act = c.command ? here.acts.get(c.command) : undefined;
    const exit = s.tone === 'way' ? here.exits.find(e => c.id === e.id || c.id.startsWith(`${e.id}/`)) : undefined;
    const marks: Mark[] = [];
    if (exit?.oneWay && c.command) { marks.push({ kind: 'one-way', said: ChoiceList.oneWay, ask: true }); }
    const exposed = !!act?.until && !!c.grave;
    if (c.grave && !exposed && c.grave !== ChoiceList.oneWay) { marks.push({ kind: 'grave', said: c.grave, ask: true }); }
    if (exposed) { marks.push({ kind: 'exposed', said: c.grave! }); }
    const fight = this.fight(c, s, here, act);
    if (fight) { marks.push(fight); }
    // A risk is asked about before it is taken, as what cannot be undone is: a wrong word on a speaking door, chosen
    // for something else, had killed a company (the owner's play, 31 October).
    else if (c.risk && c.command) {
      marks.push({ kind: 'trap', said: [exit?.hazard ?? 'It could go wrong.', this.harm(exit, here.screen, act)].join(' ').trim(),
        ask: true });
    }
    if (c.gutters && c.command) { marks.push({ kind: 'gutters', said: c.gutters, ask: true }); }
    if (c.roused && c.command) { marks.push({ kind: 'roused', said: c.roused }); }
    if (c.note?.split(' · ').includes(ChoiceList.unexamined)) {
      marks.push({ kind: 'unlooked', said: 'Not looked at closely yet.' });
    }
    if (exit?.warded && c.command) {
      marks.push({ ...this.ward, signs: [...exit.signs ?? [], this.company(here.screen)] });
    }
    else if (exit && c.command && exit.lurks) { marks.push({ kind: 'lurks', said: 'Something lies in wait in there.' }); }
    else if (exit && c.command && this.heard(exit)) { marks.push(this.met(act?.reckoned)); }
    const warned = this.warned(c, s, here);
    if (warned) { marks.push(warned); }
    if (exit && c.command && (c.minutes ?? 0) > 10) {
      for (const m of this.late(here.screen.elapsed, c.minutes!)) { marks.push(m); }
    }
    return marks;
  }
  // Into a site no company like this one has any business in (ExitRow.warded), naming nothing that is in there: a
  // danger, and asked before it is taken, as a fight that could be lost is. It is no fight itself, only the way to
  // some: an aim whose own way it is still leads by it, in gold and asking (Guarded.lairs), as into a lair. As a fight
  // it had put the gold out, and the lost sister's aim led nowhere from the coast's culvert.
  // Made as it is asked for: made as this file is read, it asked for the list of choices before that was there, and the
  // page did not start.
  static get ward(): Mark {
    return { kind: 'lurks', danger: 'deadly', ask: true, brief: ChoiceList.chances.deadly,
      said: 'By every sign, the first fights in there are more than you can take.' };
  }
  // How many they are and how practised, which is what such a way is reckoned against.
  private static company({ party }: Pick<Screen, 'party'>): string {
    const up = party.filter(m => m.hp > 0), top = up.reduce((n, m) => Math.max(n, m.level), 1);
    const level = Words.ordinals[top - 1], alike = up.every(m => m.level === top);
    const of = `of the ${level ?? `${top}th`} level`;
    return up.length < 2 ? `You are alone, and ${of}.`
      : `There are ${Counted.words[up.length] ?? up.length} of you, ${alike ? '' : 'the strongest '}${of}.`;
  }
  // A fight it begins, as the company reckons it: an attack on someone it could fight, or a challenge taken up. It is
  // asked again only when it could be lost, or could fell the one who plays (asks).
  private static fight(c: Choice, s: Section, here: Here, act?: Act): Mark | undefined {
    const row = here.screen.people.find(p => p.id === s.id);
    const reckoning = act?.reckoned ?? (row?.reckoning && c.label === 'Attack' ? row.reckoning : undefined);
    if (!reckoning || !c.command || 'heard' in reckoning && reckoning.heard) { return undefined; }
    const help = 'help' in reckoning && reckoning.help ? [reckoning.help] : [];
    // A word whose failure is a fight says the failure first, its chances with it (ChoiceFight.falls).
    const failed = 'failed' in reckoning && reckoning.failed;
    const said = [failed ? reckoning.text : [ChoiceList.chances[reckoning.danger], reckoning.text].filter(Boolean)
      .join(': '), ...help].join(' ');
    // Words likely to come off are led at a risk: only their failure is the fight (ChoiceFight.risky).
    const kept = !failed || c.risk ? this.kept(reckoning, here.screen.party) : undefined;
    return { kind: 'fight', said,
      danger: reckoning.danger, ...this.asks(reckoning) ? { ask: true } : {},
      ...kept ? { kept } : {},
      ...failed ? {} : { brief: ChoiceList.chances[reckoning.danger] } };
  }
  // Whether a fight is asked before it is begun: one that could be lost, or one in which the one who plays fell in a
  // fight the reckoning played out (DangerSense's mortal; OR-322). The quantity gate's census reads this one rule.
  static asks(r: { danger: string; mortal?: boolean }): boolean {
    return r.danger === 'grave' || r.danger === 'deadly' || !!r.mortal;
  }
  // How far the page keeps from leading to it (LedFight).
  private static kept(r: Pick<Reckoning, 'danger' | 'mortal' | 'odds' | 'apt' | 'never'>, party: Screen['party']):
    KeptFrom | undefined {
    return LedFight.kept(r, party.filter(m => m.hp > 0).length < 2);
  }
  // A way into a room whose dwellers, drawn out, it is kept from (by its acts: the draw-out's fight; shuns) is
  // never led, as a fight the page asks of is not (OR-412): gone round, or in by the company's own choice. A
  // lone mage of four hit points come over the hills had been led into the robbers' camp, "unvisited", and the
  // forecourt's dead killed her there (OR-2092).
  // A way into a band heard from here that falls on whoever comes in is marked so (heard) and reckoned on its going,
  // but still led: withheld, the aim led back to it from outside, round and round (OR-2761); a ward is led before it.
  static dreaded(acts: readonly Act[], party: Screen['party']): boolean {
    return this.drawn(acts, r => this.kept(r, party) === 'never');
  }
  // As dreaded, of a fight there that would be asked before it is begun, a hard one too: what a ward is raised before.
  static braced(acts: readonly Act[]): boolean { return this.drawn(acts, r => this.asks(r)); }
  private static drawn(acts: readonly Act[], is: (r: NonNullable<Act['reckoned']>) => boolean): boolean {
    return acts.some(a => a.children?.length ? this.drawn(a.children, is)
      : !!a.command && a.does === 'draw_out' && !!a.reckoned && is(a.reckoned));
  }
  // An act that meets what is heard in there: drawing it out, or going in to it (a going reckoned: ChoiceFight).
  private static meets(a: Act): boolean {
    return !!a.command && (a.does === 'draw_out' || (a.does === 'go' && !!a.reckoned));
  }
  // What a choice carries that its look does not say already (cannot be undone, a risk); a way with no coming back says
  // that, in place of cannot be undone.
  static tags(c: Pick<Choice, 'marks' | 'grave' | 'risk'>): Mark[] {
    return (c.marks ?? []).filter(m => !(c.grave && ['grave', 'exposed'].includes(m.kind))
      && !(c.risk && m.kind === 'trap'));
  }
  // Those of its marks that a line said of it has not said, in words, for a dress that draws no signs (the Spectrum:
  // "An old boar badger will not wait for it" had stood on the painted page's row alone, OR-11905). endangered: the
  // line says a danger's why, which is a fight's, a trap's or a grave act's already.
  static beyond(c: Pick<Choice, 'marks' | 'grave' | 'risk'>, said: string, endangered = false): string[] {
    const heard = said.toLowerCase();
    return this.tags(c).filter(m => !(endangered && ['fight', 'trap', 'grave', 'exposed'].includes(m.kind)))
      .map(m => m.said).filter(t => !heard.includes(t.replace(/\.$/, '').toLowerCase()));
  }
  // A danger here: someone the company could fight who is not with it, nor down (as SceneModel.threat has it).
  static threat(this: void, row: TargetRow): boolean { return !!row.reckoning && !row.companion && !row.state; }
  // What is heard in there, said on the way in: a band that can be drawn out is one that fights, and may be met on
  // the threshold (OR-1854: the forecourt's dead had come at a company as it went in, the way in saying only
  // "Something is in there"). Said by what the way's acts are, as every mark is, never by what the world holds.
  static readonly sound = 'What is in there may come at you as you go in.';
  // And how the fight would go, where the company should win it and the row has no fight's mark to say it (OR-12811).
  private static met(r: Act['reckoned']): Mark {
    return r?.heard ? { kind: 'heard', said: `${Marks.sound} ${r.text}`, danger: r.danger, brief: ChoiceList.chances[r.danger] }
      : { kind: 'heard', said: Marks.sound };
  }
  // Something to be drawn out of the way in is something heard there (see ChoiceGrouping's draw_out).
  private static heard(exit: ExitRow): boolean {
    return this.leaves(exit.acts).some(a => this.meets(a));
  }
  // Warned off, whatever would take the company past the minutes they will wait; and beside a danger, whatever the
  // company takes time over. A threat alone does not prevent a search (OR-10341).
  private static warned(c: Choice, s: Section, here: Here): Mark | undefined {
    const warned = here.screen.warned;
    const toward = !!here.toward && new RegExp(`[(,]${here.toward}[,)]`).test(c.command ?? '');
    // Anything done takes its minute at least: with a minute left, taking a moonstone off the vault's floor had brought
    // its keeper on, unmarked, and killed the company (cold play 3, CL-12). One reading with every client (Patience).
    if (warned && !toward && Patience.spends(here.screen, c)) { return this.rouses(here.screen, c.command); }
    if (here.threat && s.tone === 'company' && c.command && (c.minutes ?? 0) >= 10) {
      const who = ChoiceList.inline(here.threat.name.split(', ')[0]!).replace(/^an? /, 'the ');
      return { kind: 'warned', said: `Mind ${who}.` };
    }
    return undefined;
  }
  // What spends the last of a warner's patience begins their fight, and where that fight is one the page asks of before
  // it is begun (asks), it is marked as beginning it is: never gold, and asked before it is done (OR-10913: toward the
  // foot of a walled stair the gold had been "break the wall down" under the eyes of the dead set to keep it, and they
  // felled the one who followed it). And kept from as any fight is (LedFight): "Cross the plate in one long stride",
  // under the eyes of spiders three of the second level would lose to, had been the first of the four, and they fell.
  static rouses(screen: Pick<Screen, 'warned' | 'people' | 'party'>, command?: string): Mark {
    const { id, also = [] } = screen.warned!, said = Patience.note(screen, command);
    const fights = screen.people.flatMap(p => [id, ...also].includes(p.id) && p.reckoning
      ? [{ ...p.reckoning, kept: this.kept(p.reckoning, screen.party) }] : []);
    const fight = fights.find(r => r.kept === 'never') ?? fights.find(r => r.kept) ?? fights.find(r => this.asks(r));
    if (!fight) { return { kind: 'warned', said }; }
    const { text, danger, kept } = fight;
    return { kind: 'fight', said: `${said}, and it means a fight: ${text}`, danger, ask: true, ...kept ? { kept } : {} };
  }
  // What is said of a journey that ends after dark, or goes on through the night: by its own line where it is night
  // already, and would be still ("You would come there after dark." had been said at midnight: OR-12989).
  static late(elapsed: number, minutes: number): Mark[] {
    if (!this.journey(elapsed, minutes)) { return []; }
    const start = elapsed * 10, still = this.night(start) && this.dusks(start) === this.dusks(start + minutes);
    return [{ kind: 'night', said: still ? 'It is night, and would be still when you came there.'
      : 'You would come there after dark.' }];
  }
  // Whether a journey set out on now would end after dark, or go on through the night: said before it is begun (the
  // play-structure investigation's PT-31: a journey arrived at night, though the way had been told with "go in
  // daylight"). The day's hours as the world keeps them (FictionalTime.night): the first morning begins at eight, and
  // it is dark from nine in the evening to six (a journey had kept night an hour early: the navigation review).
  static journey(elapsed: number, minutes: number): boolean {
    const start = elapsed * 10, end = start + minutes;
    return this.night(end) || this.dusks(start) !== this.dusks(end);
  }
  static night(minutes: number): boolean {
    const hour = (8 + Math.floor(minutes / 60)) % 24, { falls, lifts } = FictionalTime.night;
    return hour >= falls || hour < lifts;
  }
  // How many nightfalls since the first morning.
  private static dusks(minutes: number): number {
    return Math.floor((minutes / 60 + 8 - FictionalTime.night.falls) / 24);
  }
  // Each act on the screen by its command: the place's people and things, its ways, the company's own.
  private static acts(screen: Screen): Map<string, Act> {
    const all = [...screen.people, ...screen.things, ...screen.exits].flatMap(r => r.acts);
    return new Map(this.leaves([...all, ...screen.camp, ...screen.unplaced]).map(a => [a.command!, a]));
  }
  private static leaves(acts: Act[]): Act[] {
    return acts.flatMap(a => a.children?.length ? this.leaves(a.children) : a.command ? [a] : []);
  }
}

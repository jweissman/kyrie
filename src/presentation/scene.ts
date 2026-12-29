import { ChoiceKind } from './choice-kind';
import { ChoiceList, type Choice, type Section } from './choice-list';
import type { Screen, TargetRow } from './screen-types';
import { TalkFocus } from './talk-focus';
import { Words } from './words';

// One subject on the page: someone or something here, with what can be done with it said beside it.
export interface SceneSubject {
  id: string; kind: 'creature' | 'person' | 'animal' | 'companion' | 'thing'; name: string; note?: string;
  // What they are called under their likeness, where they are named by the place they stand in (Words.there).
  called?: string;
  about?: string;
  // How a fight with it would go, as the company reckons it, when it is one that might be fought.
  danger?: string; choices: Choice[];
  // A painting of someone who could be them: small and large copies, where the face sits, and its credit.
  portrait?: TargetRow['portrait'];
  // Whether they would be painted and no painting left is theirs (see TargetRow).
  faceless?: true;
  // Their emblem, where there is no likeness (see TargetRow).
  emblem?: string;
  // What can be seen of them now ("Nest is driving geese along the green"), and whether they are dead or down.
  says?: string[]; state?: TargetRow['state'];
  // Someone who would join the company: what they would bring (see CharacterSheets.recruit).
  recruit?: TargetRow['recruit'];
  // Someone the company has a stake in, met before the rest (see Stakes): only while there is something to say to them
  // or do with them now (see SceneModel.live).
  stake?: boolean;
  // Whether anything can be said to them or done with them now that is not only asking again what was answered.
  live?: boolean;
  // Someone with something written to be asked of them.
  asked?: boolean;
  // Someone met before with words of their own for what has changed since (see Anew).
  anew?: boolean;
  // Someone with something for the company now: thanks that pay, a payment, a thing to hand over (see Owed). The
  // page badges their likeness, apart from danger (the owner's own play, 7 November).
  owed?: boolean;
}
// What the page is drawn from in play: who and what is here (danger first), who is with you, the ways about the place
// and the ways out across the country, and what you can do yourself. Every choice is one the engine offered, attached
// to what it is done to, and known by its command, never by its words.
export interface Scene {
  subjects: SceneSubject[]; near: Choice[]; far: Choice[]; you: Choice[];
  // Things here with nothing to be done with them now (a notebook read): not offered, but still there to look at.
  still?: SceneSubject[];
}

export class SceneModel {
  // Worked out once for each screen, which no reader changes (ScreenModel.build): the leaf, its glance, its likenesses
  // and the menu each drew the one scene again, four times a turn (perf2, 29 November). Never changed by a reader.
  private static readonly built = new WeakMap<Screen, Scene>();
  static build(screen: Screen): Scene {
    let scene = this.built.get(screen);
    if (!scene) { scene = this.drawn(screen); this.built.set(screen, scene); }
    return scene;
  }
  private static drawn(screen: Screen): Scene {
    const sections = ChoiceList.explore(screen), astray = this.astray(sections);
    const ways = sections.find(s => s.tone === 'way')?.choices ?? [];
    const all = [...ways, ...astray];
    const companions = new Set(screen.people.filter(p => p.companion).map(p => p.id));
    const every = sections.filter(s => ['creature', 'person', 'thing'].includes(s.tone))
      .map(s => this.subject(s, companions, screen));
    const subjects = every.filter(s => s.choices.length || ['creature', 'person', 'animal', 'companion'].includes(s.kind));
    return { subjects: subjects.sort((a, b) => this.rank(a) - this.rank(b)),
      still: every.filter(s => !subjects.includes(s)),
      near: all.filter(c => !this.far(c)), far: all.filter(c => this.far(c)),
      you: sections.filter(s => s.tone === 'company').flatMap(s => s.choices.filter(c => !c.offTrail)) };
  }
  // A danger where the company stands: one it would reckon a fight with, not with it, and not dead or down (the page's
  // Threat card, and the glance's first business).
  static threat(this: void, s: SceneSubject): boolean { return !!s.danger && s.kind !== 'companion' && !s.state; }
  // One of the place's own acts, by its command (a module's: pellam__ride_swing), not one done anywhere (waiting).
  static own(this: void, c: Choice): boolean { return !!c.own; }
  // A wait of the company's (a while, an hour, for the light), and a bed had of someone, by the kind of act each is
  // (Choice.does), for every client (OR-5200: the page had read the kind's spelling).
  static waiting(this: void, does?: string): boolean { return ChoiceKind.waits.has(does ?? ''); }
  static waits(this: void, c: Choice): boolean { return SceneModel.waiting(c.does); }
  static lodges(this: void, c: Choice): boolean { return TalkFocus.lodging.has(c.does ?? ''); }
  // Danger first (a creature, or a band the company would reckon a fight with), then whoever the company has a stake
  // in, then people, animals and things, and whoever is with the company last.
  static readonly ranks: Record<SceneSubject['kind'], number> = { creature: 0, person: 2, animal: 3, thing: 4, companion: 5 };
  private static rank(x: SceneSubject): number {
    return x.danger && x.kind !== 'companion' ? 0 : x.stake && x.kind === 'person' ? 1 : this.ranks[x.kind];
  }
  private static subject(s: Section, companions: Set<string>, screen: Screen): SceneSubject {
    const row = [...screen.people, ...screen.things].find(t => t.id === s.id);
    const kind = companions.has(s.id) ? 'companion' : row?.kind === 'animal' ? 'animal'
      : s.tone as 'creature' | 'person' | 'thing';
    const [name, ...role] = s.title.split(', ');
    // Dead or down is said apart, in its colour, and not again in the note ("dead dead": the cold evaluation).
    const said = row?.state ? s.note?.replace(/(?:^| · )(?:dead|down)$/, '') : s.note;
    const note = [role.join(', '), said].filter(Boolean).join(' · '), live = !!row?.anew
      || s.choices.some(c => SceneModel.live(c));
    const called = Words.there(name!, screen.place.name);
    return { id: s.id, kind, name: name!, ...called !== name ? { called } : {},
      ...note ? { note } : {}, ...s.about ? { about: s.about } : {},
      ...row?.reckoning ? { danger: ChoiceList.chances[row.reckoning.danger] } : {},
      ...row?.portrait ? { portrait: row.portrait } : row?.faceless ? { faceless: true as const } : {},
      ...row?.emblem ? { emblem: row.emblem } : {},
      ...row?.says?.length ? { says: row.says } : {},
      ...row?.state ? { state: row.state } : {}, ...row?.recruit ? { recruit: row.recruit } : {},
      ...row?.stake && live ? { stake: true } : {}, ...row?.asked ? { asked: true } : {}, ...live ? { live } : {},
      ...row?.owed && live ? { owed: true } : {}, ...row?.anew ? { anew: true } : {},
      choices: s.choices.map(c => this.bare(c, name!)).map(c => row?.kind === 'animal' ? this.led(c) : c) };
  }
  // Something there is to say or do now (the owner, 7 November: a person ringed in gold after all they had to say was
  // said, and companions whose likenesses opened conversations with nothing in them): a choice not shut, and not only
  // asking again what was answered; a group of them, if any it holds is.
  static live(c: Choice): boolean {
    if (c.children?.length) { return c.children.some(k => SceneModel.live(k)); }
    return !c.disabled && !c.again;
  }
  // An animal is led and let go, not asked.
  private static led(c: Choice): Choice {
    const said = c.does === 'lead' ? 'Lead along' : c.does === 'part_ways' ? 'Let go'
      : c.does === 'send_off' ? 'Leave be' : undefined;
    return said ? { ...c, label: said } : c;
  }
  // Said beside its subject, a choice need not name it again: "Ask Wat about Father" under Wat is "Ask about Father";
  // "Take a coil of rope" under the rope is "Take". What is told someone, or asked of them, still says whom: "Tell
  // the dead can rest" and "Tell to leave and never come back" (play 8) were no one's words.
  static bare(c: Choice, name: string): Choice {
    const cut = this.unnamed(c.label, name).trim();
    const dangling =
      /\b(of|a|an|the|some|with|to|for|from|on|in|at|over|under|into|about|past|off|wad|handful|bundle)$/i;
    // "Make much of Fly" is "Make much of"; "Gather a wad of sphagnum moss" keeps what it gathers.
    const label = dangling.test(cut) && !/^Make much of$/.test(cut) ? this.unasked(c.label, name) : cut;
    // What it was called before, kept as what it is called standing alone (MT-18: the engine's rows and serve's had
    // said "Ask about home" with no one asked, where the world says "Ask Carlin about home").
    return { ...c, label: label || c.label, ...label && label !== c.label && !c.alone ? { alone: c.label } : {},
      ...c.children ? { children: c.children.map(k => this.bare(k, name)) } : {} };
  }
  // The name after the first word left out ("Ask Wat about Father"), but where the word tells or asks something of
  // them. The name is compared as text: a pattern made of each name had been compiled again for every row of a page
  // (three a row; 4 to 5 ms of a new life's first ways, OR-5350).
  private static unasked(label: string, name: string): string {
    const first = /^\w+ /.exec(label)?.[0], after = first && label.startsWith(name, first.length)
      ? label.slice(first.length + name.length) : undefined;
    if (!first || after === undefined) { return label; }
    const whole = /\w$/.test(name) !== /^\w/.test(after);
    if (whole && this.tells.test(label) || /^,? (to|that) /.test(after)) { return label; }
    return whole && !/^['’]s/.test(after) ? `${first}${after.replace(/^,? ?/, '')}` : label;
  }
  // And the name the label ends with, whole or without its article, in either case.
  private static unnamed(label: string, name: string): string {
    const asked = this.unasked(label, name), low = asked.toLowerCase();
    const said = [name, name.replace(/^(a|an|the|some) /i, '')].find(n => low.endsWith(n.toLowerCase())
      && /\s/.test(asked[asked.length - n.length - 1] ?? ''));
    return said === undefined ? asked : asked.slice(0, asked.length - said.length - 1);
  }
  static readonly telling = ['Tell', 'Warn', 'Remind', 'Assure', 'Promise', 'Convince', 'Persuade', 'Urge', 'Beg',
    'Order', 'Bid', 'Let', 'Help'];
  private static readonly tells = new RegExp(`^(${SceneModel.telling.join('|')}) `);
  // Ways that take more than a few minutes, or set out across wild country, are the ways out; the rest, and any way
  // about the settlement or site the company is in however long (the gauge shaft, the Hall lane), are about here.
  private static far(c: Choice): boolean { return !c.local && ((c.minutes ?? 0) > 10 || !!c.offTrail); }
  private static astray(sections: Section[]): Choice[] {
    return sections.filter(s => s.tone === 'company').flatMap(s => s.choices.filter(c => !!c.offTrail));
  }
  // Every choice on the page, in the order it is drawn, with the open ones' choices after them: what the keys move
  // through, and what automation chooses among.
  static order(scene: Scene, open: Set<string>): Choice[] {
    return [...scene.subjects.flatMap(s => s.choices), ...scene.near, ...scene.far, ...scene.you]
      .flatMap(c => this.unfold(c, open));
  }
  private static unfold(c: Choice, open: Set<string>): Choice[] {
    return [c, ...open.has(c.id) && c.children ? c.children.flatMap(k => this.unfold(k, open)) : []];
  }
}

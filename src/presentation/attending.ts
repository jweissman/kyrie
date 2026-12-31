import { Services } from '../record';
import type { Choice } from './choice-list';
import type { Scene, SceneSubject } from './scene';
import type { Screen } from './screen-types';

// What the player's attention is on: the place as a whole, one person being spoken with, or one thing being looked
// at. The engine says what can be done; this says which of it belongs to the present attention, and in what order.
export type Attention = { kind: 'place' } | { kind: 'person'; id: string } | { kind: 'thing'; id: string };
export interface Talk { subject: SceneSubject; replies: Choice[]; leave: Choice }
export interface Examined { subject: SceneSubject; groups: { title: string; choices: Choice[] }[]; back: Choice }

export class Attending {
  // Said on the row of a talk with one who has asked something of the company, and waits (Choice.awaited).
  static readonly waits = 'waits for your answer';
  // Each choice by the kind of act it is (Choice.does), never by its command's words (the architecture review's P0).
  static talking(c: Choice): boolean { return c.does === 'talk_to'; }
  static leaving(c: Choice): boolean { return c.does === 'take_leave'; }
  static ware(this: void, c: Choice): boolean { return Services.wares.has(c.does ?? ''); }
  // The place: someone who can be spoken with is one choice, to speak with them (what can be put to them is put in
  // the conversation); something with things to do with it is one choice, to look at it. Beasts, animals and the
  // ways are as they are.
  static place(scene: Scene): Scene {
    return { ...scene, subjects: scene.subjects.map(s => this.opener(s)) };
  }
  private static opener(s: SceneSubject): SceneSubject {
    // A danger is met where it stands: fighting it, talking it round and warning it off are all said at once, not
    // behind a conversation that may never be opened. Talking to it is offered only where something is written to be
    // asked of it: grave-robbers talked to had drawn back and said nothing, and nothing could be put to them (the cold
    // evaluation's 14; play 13).
    if (s.danger && s.kind !== 'companion') {
      return s.asked ? s : { ...s, choices: s.choices.filter(c => !this.talking(c)) };
    }
    if (['person', 'companion'].includes(s.kind) && s.choices.length) {
      const talk = this.all(s.choices).find(c => this.talking(c));
      // What is done about them, not said to them, stands beside talking to them (Behind the Wainscot's F3).
      const deeds = s.choices.filter(c => this.deed(c));
      const rest = this.replies(s.choices.filter(c => !deeds.includes(c)));
      // Someone with nothing to be said to them but goodbye is there, not someone to talk to (the owner, 9 November:
      // a likeness clicked, a conversation opened, and only "Take your leave" in it). What is done about them stays,
      // and a blow is done, not said: goblins talked round and talked to had held "Attack the goblins" alone, in a
      // talk drawn as that blow (OR-698, cold plays 1 and 4). But one with words of their own for what has changed
      // since is talked to for those (Anew). Nor is one of whom everything has been asked already: "Talk to Wat"
      // stood among the four still, and opened on "Wat turns to you." over the leave alone (the owner, 28 December: "No
      // diving into conversations that have only 'take your leave'"; DR-526). Asking again is theirs while their talk
      // is open; an order to one of the company stands on their sheet (TalkFocus.orders). A deed they are asked in so
      // many words is said in their talk too (OR-8659): while it is to be done, the talk that holds it and what was
      // asked is not only its leave, and stands as it did.
      const bidden = deeds.some(c => c.spoken && !c.disabled) && rest.some(c => this.asked(c));
      if (!rest.some(c => this.fresh(c)) && !bidden && !(s.anew && talk)) {
        return { ...s, choices: [...deeds, ...rest.filter(c => !this.asked(c))] };
      }
      const waits = this.all(rest).some(c => c.awaited) ? { note: this.waits } : {};
      return { ...s, choices: [{ id: `${s.id}#talk`, label: `Talk to ${this.called(s)}`, tone: 'person', opens: 'talk', ...waits,
        ...talk?.command ? { command: talk.command, does: 'talk_to' } : {}, children: rest.length ? rest : [] }, ...deeds] };
    }
    if (s.kind === 'thing' && s.choices.length) {
      // Said as an act, as a person's is ("Talk to …"): a row is never a bare name in lower case (OR-7266: "the marks
      // on the kerb-stones" among the four).
      return { ...s, choices: [{ id: `${s.id}#look`, label: `Look at ${s.name}`, tone: 'thing', opens: 'look',
        children: s.choices, ...this.riddles(s) ? { focus: s.about } : {} }] };
    }
    return s;
  }
  // A thing that puts one question, its acts the answers to it: two or more that ask the same thing first (Grave), as a
  // casket's words do. It is read whole and answered under what it says, as a riddle's door is (Choice.focus, CL-34):
  // its answers had stood loose among the scene's rows, their riddle held back by the scene's budget (OR-11892).
  private static riddles(s: SceneSubject): boolean {
    const asked = this.all(s.choices).flatMap(c => c.grave && !c.disabled ? [c.grave] : []);
    return !!s.about && new Set(asked).size < asked.length;
  }
  // An occasion the company is engaged in (a hand of cards), not a threat: its own moves, each its own row, never
  // behind a look at it that a client must open first (OR-6160: at Morwen Ashlock's table the four had been "the cards
  // on the window table", the way out and the character, and the Spectrum's table drew none of the hand's moves). A
  // riddle's opener that reads its question out whole (focus) stays the step it is.
  static moves(s: SceneSubject, opener: Choice, screen: Pick<Screen, 'warned' | 'engaged'>): Choice[] {
    if (screen.warned || screen.engaged?.id !== s.id || opener.focus || opener.command) { return []; }
    return this.all(opener.children ?? []).filter(c => c.command && !c.children?.length && !c.disabled);
  }
  // One's own family by what they are to you ("Talk to your mother", not "Talk to Jassin Galanodel": M17-93).
  private static called(s: SceneSubject): string {
    const kin = s.note?.split(' · ')[0];
    return s.stake && kin?.startsWith('your ') ? kin : s.name;
  }
  // A conversation: what can be said to them, and taking leave.
  static talk(scene: Scene, id: string): Talk | undefined {
    const subject = scene.subjects.find(s => s.id === id);
    if (!subject) { return undefined; }
    const leave = this.all(subject.choices).find(c => this.leaving(c));
    // What is done about them stands beside talking to them at the place, never among what is said to them (the owner's
    // play, 15 December, OR-8659: "Give Wenna a hand up" pressed, then offered again in her talk); what they are asked
    // in so many words (Speaker: pleading with the gatekeeper) is said to them, and is in their talk too.
    return { subject, replies: this.replies(subject.choices.filter(c => !this.unspoken(c))),
      leave: { id: `${id}#leave`, label: 'Take your leave', tone: 'person',
        ...leave?.command ? { command: leave.command, does: 'take_leave' } : {} } };
  }
  private static deed(c: Choice): boolean { return !!c.deed && !c.children; }
  // Whether it is something to say to them that has not been said: no blow, no order, no question asked once more; a
  // group of them, if any it holds is. What is shut says why, and is theirs to be told.
  private static fresh(c: Choice): boolean {
    if (c.children?.length) { return c.children.some(k => this.fresh(k)); }
    return c.does !== 'attack' && !Services.orders.has(c.does ?? '') && !c.again;
  }
  // A question asked once more, or a group of nothing else.
  private static asked(c: Choice): boolean {
    return c.children?.length ? c.children.every(k => this.asked(k)) : !!c.again;
  }
  // A deed no one speaks: beside talking to them, never in their talk, nor in the mark of their likeness (OR-8659).
  static unspoken(c: Choice): boolean { return this.deed(c) && !c.spoken; }
  // What a page of its own, or a talk, has to offer: of somebody, all but such deeds.
  static within(s: SceneSubject): Choice[] {
    return s.kind === 'person' ? s.choices.filter(c => !this.unspoken(c)) : s.choices;
  }
  private static replies(choices: Choice[]): Choice[] {
    return choices.filter(c => !this.talking(c) && !this.leaving(c));
  }
  // A thing looked at: what can be done with it, by kind of doing. What it is for comes first (reading what is cut
  // on it, setting it, opening it: anything its author gave it is that), then what can be taken from it, then the
  // trying anything might be given (looking closer, listening, prodding), and going through it anyway, last.
  static readonly kinds: [string, Set<string>][] = [
    ['Take', new Set(['take_item', 'take_out', 'gather', 'collect', 'salvage_coin', 'forage', 'put_in'])],
    ['Look', new Set(['look_closely', 'listen', 'examine'])],
    ['Handle', new Set(['push', 'prod', 'pry', 'burn'])],
    ['Go through it anyway', new Set(['risk', 'attack', 'destroy_source'])]];
  // A thing looked at stays looked at when nothing is left to do with it (a notebook, read), until it is left.
  static thing(scene: Scene, id: string): Examined | undefined {
    const subject = [...scene.subjects, ...scene.still ?? []].find(s => s.id === id);
    if (!subject) { return undefined; }
    // A group of acts on one part of it (examining the lock: looking, listening) is its acts, each in its kind.
    const choices = subject.choices.flatMap(c => c.children && !c.command && !c.children.some(k => k.children)
      && c.children.every(k => Attending.kinds.some(([t, of]) => t === 'Look' && of.has(k.does ?? ''))) ? c.children : [c]);
    // What is in it is taken from it here, by name: "Take a dowsing rod" from the casket's own page.
    const inside = scene.subjects.filter(x => x.note?.split(' · ').includes(`in ${subject.name}`))
      .flatMap(x => x.choices.filter(c => this.kindOf(c) === 'Take').map(c => ({ ...c, label: `Take ${x.name}` })));
    const titles = ['Work it', ...this.kinds.map(([t]) => t)];
    return { subject, back: { id: `${id}#back`, label: 'Back', tone: 'thing' },
      groups: titles.map(title => ({ title, choices: [...title === 'Take' ? inside : [],
        ...choices.filter(c => this.kindOf(c) === title)] })).filter(g => g.choices.length) };
  }
  private static kindOf(c: Choice): string {
    const does = c.does ?? this.all(c.children ?? []).find(k => k.does)?.does ?? '';
    return this.kinds.find(([, of]) => of.has(does))?.[0] ?? 'Work it';
  }
  static all(choices: Choice[]): Choice[] {
    return choices.flatMap(c => [c, ...this.all(c.children ?? [])]);
  }
  // What the act a choice's command does is, and what it binds (an opener's own command is its first act's): never
  // read back from the command's spelling (OR-9547).
  static doing(c: Choice, command?: string): { does?: string; binds?: Record<string, string>; to?: string } {
    const act = c.command === command ? c : this.all(c.children ?? []).find(x => x.command === command);
    return { ...act?.does ? { does: act.does } : {}, ...act?.binds ? { binds: act.binds } : {},
      ...act?.to ? { to: act.to } : {} };
  }
}

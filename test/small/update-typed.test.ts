import { describe, expect, it } from 'bun:test';
import { ScreenEconomy } from '../../src/presentation/screen-economy';
import { Sentences } from '../../src/presentation/sentences';
import { Narration, type Tidied } from '../../src/presentation/narration';
import { LineMoments } from '../../src/presentation/line-moments';
import { CombatPresenter } from '../../src/presentation/combat-presenter';
import { CombatTelling } from '../../src/ui/combat-telling';
import { RuleWords } from '../../src/narrative/rule-words';
import type { BattleState, CombatEvent } from '../../src/model';
import type { Module } from 'kyr-lang';

// An engine update (experience, a level, a count got, harm told apart from a blow, a level's way known by heart) is
// known by what its line was made as, never by its words (OR-5203): set where each line is made (LineMoments from the
// event, CombatPresenter.update; CombatTelling's parted, sentence by sentence as it made them; RuleWords.noting, a rule
// whose words are the note it teaches), and parted by those (ScreenEconomy.parted), never by Sentences.split over its
// words. The oracle: the readings by words these replaced, kept here alone, give the same verdicts over thousands of
// generated lines and fights' exchanges.
const updates = [/\b(gains?|each gain) \d+ experience\b/, /\breaches level \d+\b/, /^[A-Z][\w’' -]* gains \d+ [^.]+\.$/,
  /[−-]\d+ coin\b/, /\+\d+ coin\b/, /\bcoin \(\d+ now\)/, /^You know this level now\b/];
const worded = (l: { text: string; kind: string }): boolean => updates.some(r => r.test(l.text))
  || l.kind === 'fight' && /\btakes? \d+ [a-z]+ damage\b/.test(l.text);
// The deleted parting: a line's sentences read again, each by its words.
const parted = (line: { text: string; kind: string }): { text: string; update?: true }[] => {
  if (!worded(line)) { return [{ text: line.text }]; }
  const sentences = Sentences.split(line.text), told = sentences.filter(t => !worded({ ...line, text: t }));
  if (!told.length || told.length === sentences.length) { return [{ text: line.text, update: true }]; }
  return [{ text: told.join(' ') }, { text: sentences.filter(t => !told.includes(t)).join(' '), update: true }];
};
const state = { combatants: [{ id: 'w', name: 'Wenna', team: 'fighters' }, { id: 'h', name: 'Hild', team: 'fighters' },
  { id: 'r', name: 'the rat', team: 'goblins' }, { id: 'b', name: 'Rat 2', team: 'goblins' }], turn: 0, actor: '',
outcome: null } as unknown as BattleState;
class Draws {
  private seed = 11;
  int(n: number): number { this.seed = (this.seed * 1103515245 + 12345) % 2147483648; return this.seed % n; }
  pick<T>(xs: readonly T[]): T { return xs[this.int(xs.length)]!; }
}
const who = ['w', 'h', 'r', 'b'] as const;
// Kinds of harm named in one word (the words read only those: see harm below); a gain's details as the engine gives
// them.
const kinds = ['slashing', 'fire', 'cold', 'piercing', 'physical', 'bleed', 'necrotic'];
const details = ['experience', 'experience: the fever, seen through', 'level 3', 'arrows', 'Torch', 'the deeds of the held',
  'Davy\'s red coat', 'spell slots', 'experience: found an iron idol'];
// gains: the details drawn (a fight's exchange: see the divergence below).
function event(d: Draws, gains: readonly string[] = details): CombatEvent {
  const actor = d.pick(who), target = d.pick(who);
  switch (d.int(5)) {
    case 0: return { type: 'gain', turn: 1, actor, target, detail: d.pick(gains),
      ...d.int(5) ? { amount: d.int(4) * d.pick([1, 1, 50]) } : {} } as CombatEvent;
    case 1: return { type: 'damage', turn: 1, actor, target, amount: d.int(12), rolled: 1 + d.int(12), hp: d.int(9),
      damageType: d.pick(kinds), ...d.int(6) ? {} : { modifiers: { resistance: 1 } } } as CombatEvent;
    case 2: return { type: 'death', turn: 1, actor } as CombatEvent;
    case 3: return { type: 'attack', turn: 1, actor, target, success: !!d.int(2), die: 1 + d.int(20), need: 10, rolled: 12,
      toHit: 2, armorClass: 12, weapon: 'axe', critical: false } as CombatEvent;
    default: return { type: 'status', turn: 1, actor, target, detail: d.pick(['blessed', 'poisoned']), amount: 3,
      clock: 'owner-turn' } as CombatEvent;
  }
}
// What a fight's exchange gains, drawn: experience and levels (a count of things gained mid-exchange the words missed,
// below).
const inFight = ['experience', 'experience: the fever, seen through', 'level 3', 'experience: found an iron idol'];
// A line as the act's telling makes it (ActionFeedbackView.line) and tidies it (Narration.tidied: harm).
const made = (e: CombatEvent, kind: string): Tidied & { kind: string } => {
  const [l] = Narration.tidied([{ text: CombatPresenter.format(e, state, false), kind, ...LineMoments.moment(e, state),
    ...Narration.gain(e, state) }], false);
  return l as Tidied & { kind: string };
};
const said = (ls: { text: string; update?: true }[]) => ls.map(l => [l.text, !!l.update]);
describe('an engine update, known by what its line was made as', () => {
  it('is the words\' verdict on every line made of an event, over 10,000 events', () => {
    const d = new Draws();
    for (let i = 0; i < 10000; i++) {
      const e = event(d), kind = d.pick(['fight', 'event']), line = made(e, kind);
      if (!line.text) { continue; }
      expect(said(ScreenEconomy.parted(line))).toEqual(said(parted(line)));
    }
  });
  it('parts a fight\'s exchange by the sentences it was made of as the words parted it, over 3,000 exchanges', () => {
    const d = new Draws();
    let partedSome = 0;
    for (let i = 0; i < 3000; i++) {
      const actor = d.pick(who), target = d.pick(who);
      const events = [{ type: 'action', turn: 1, command: { actor, ability: d.pick(['melee', 'cleave', 'wait']), target } },
        ...Array.from({ length: 1 + d.int(6) }, () => event(d, inFight))] as CombatEvent[];
      for (const t of CombatTelling.exchanges(events, state)) {
        const line = { text: t.text, kind: 'fight', ...t.parted ? { parted: { made: t.text, ...t.parted } } : {} };
        const out = ScreenEconomy.parted(line);
        if (out.length > 1) { partedSome++; }
        expect(said(out)).toEqual(said(parted(line)));
      }
    }
    expect(partedSome).toBeGreaterThan(100);
  });
  // Where they differ the words were wrong: harm of no kind named is harm too ("takes 4  damage", two spaces, which
  // the words never read as harm); a count of things gained told in the middle of an exchange is the log's as it is
  // alone (the words read "X gains N things." only as a whole line); and a line that only says the words, made as no
  // update, is said.
  it('knows harm of no kind named, a count gained among an exchange, and no update by its words alone', () => {
    const events = [{ type: 'action', turn: 1, command: { actor: 'w', ability: 'wait', target: 'w' } },
      { type: 'gain', turn: 1, actor: 'w', target: 'w', detail: 'arrows', amount: 2 }] as CombatEvent[];
    const [t] = CombatTelling.exchanges(events, state);
    const line = { text: t!.text, kind: 'fight', parted: { made: t!.text, ...t!.parted! } };
    expect(said(ScreenEconomy.parted(line))).toEqual([['Wenna waits.', false], ['Wenna gains 2 arrows.', true]]);
    expect(said(parted(line))).toEqual([[t!.text, false]]);
    const blow = { type: 'damage', turn: 1, actor: 'r', target: 'w', amount: 4, rolled: 4, hp: 3, damageType: 'true' } as
      unknown as CombatEvent;
    expect(ScreenEconomy.parted(made(blow, 'fight'))[0]!.update).toBe(true);
    expect(worded(made(blow, 'fight'))).toBe(false);
    expect(ScreenEconomy.parted({ text: 'Wenna gains 300 experience, she says.', kind: 'speech' })[0]!.update)
      .toBeUndefined();
  });
  // A level's way through known (DeepKnown: "You know this level now…"): the words of a rule that are the note it
  // teaches, and that does nothing else, are a note taken, by its declaration; another rule's words that teach are
  // said.
  it('knows a note said as it is noted by its rule\'s declaration', () => {
    const known = 'You know this level now. Until it changes, you can cross it without stopping.';
    const module = { entities: [{ id: 'k', name: known }, { id: 'j', name: 'The deep is old.' }],
      rules: [{ id: 'l1_learned', say: known, teaches: 'k', effects: [], when: {} },
        { id: 'told', say: 'Old letters run along the lintel.', teaches: 'j', effects: [], when: {} }] } as unknown as Module;
    const [, lines] = RuleWords.parted(module, [{ id: 'l1_learned@3', text: known },
      { id: 'told@3', text: 'Old letters run along the lintel.' }], [known, 'Old letters run along the lintel.']);
    expect(lines.map(l => !!l.update)).toEqual([true, false]);
  });
});

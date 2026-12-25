import { describe, expect, it } from 'bun:test';
import { Creation } from '../../web/engine/creation';
import { EngineCreation } from '../../web/engine/engine-creation';
import { OpeningPages } from '../../src/creation/opening-pages';
import type { Setting } from '../../src/creation/protocol';
import making from '../../data/origins/making.json';

// How a choice of creation is taken is the engine's to say, for every client (OR-1975; the owner, 28 November: "they
// should be long touch, if only so that a single touch to inspect isn't conflated with long-press to commit ... these
// are consequential decisions; you should commit to them, and again at least be able to read about them"). In the
// engine's own state of the making (CreationState, what the page and the terminal draw), each step that settles who the
// life is says it is held, with the words of the row that takes it, as the first spells and the name are since OR-2228;
// how one presents is taken at a press, and asked first; setting out is held long. The sky says where its signs stand
// (OR-1976), and the making says what each step took, to be gone back to before setting out. The title holds only what
// cannot be undone.
const names = { human: { she: ['Wenna'], he: ['Odo'], they: ['Wren'] }, elf: { she: ['Ithil'], he: ['Lorin'],
  they: ['Aerin'] } };
const setting: Setting = { title: 'Marshfen', generated: true, pitch: { heading: '', text: '' }, names,
  party: [Creation.protagonist('human', 'press', names)] };
const made = () => { const e = new EngineCreation(); e.begun(setting, { campaign: 'generated', seed: 'press' }); return e; };

describe('the press each choice of creation is taken by', () => {
  it('is a hold, said in the engine\'s state, on every consequential step, and a press elsewhere', () => {
    const e = made();
    for (const [step, value] of [['presenting', 'she'], ['you', 'elf'], ['sign', 'sign_fox'], ['calling', 'mage']] as const) {
      e.choose(step, value);
    }
    e.choose('specialty', 'abjurer');
    const steps = e.state().steps;
    const held = steps.filter(s => s.press?.kind === 'hold').map(s => s.id);
    // The name held too since OR-2228 (the first spells are no step of the making since DR-383), and how
    // one presents, the one step a press takes, asked first: the making teaches its grammar in turn. The perk last of
    // all since DR-383, after the name.
    expect(held).toEqual(['you', 'sign', 'calling', 'specialty', 'before', 'name', 'perk']);
    expect(steps.filter(s => !s.press).map(s => s.id)).toEqual(['presenting']);
    expect(steps[0]!.how).toBe('Press one to choose it.');
    const you = steps.find(s => s.id === 'you')!;
    expect(you.press).toEqual({ kind: 'hold', ms: 650, take: 'Be born of this people' });
    expect(you.how).toBe('From here a choice is held: press one to read of it; hold it, or press it again, to take it. Back undoes the choice.');
    // Setting out, held long (Presses.long).
    expect(e.state().made.press).toEqual({ kind: 'hold', ms: 4000, take: 'Make this life' });
  });
  it('waits, at the standing one is born to, for the engine to say what is asked next: a commoner, no calling', () => {
    const e = new EngineCreation(), { callings, standings, cards } = making;
    e.begun({ ...setting, offers: { callings, standings, cards } }, { campaign: 'generated', seed: 'press' });
    expect(e.state().steps.find(s => s.id === 'standing')!.leads).toBe(true);
    expect(e.state().steps.map(s => s.id)).toContain('calling');
    e.choose('standing', 'commoner');
    expect(e.state().steps.map(s => s.id)).not.toContain('calling');
  });
  it('says where the sky\'s signs stand, a month apart from overhead, and the one overhead as the page comes', () => {
    const sign = made().state().steps.find(s => s.id === 'sign')!;
    const sky = sign.hints!.sky!;
    expect(sky.signs.map(s => s.id)).toEqual(sign.cards.map(c => c.id));
    expect(sky.signs.map(s => s.at)).toEqual(sign.cards.map((_, i) => i * 30));
    expect(sky.zenith).toBe(sign.drawn!);
    expect(sign.hints!.instrument).toBe('stars');
  });
  it('says what each step took before setting out, and a step gone back to from there comes back to it', () => {
    const e = made();
    for (const [step, value] of [['presenting', 'she'], ['you', 'elf'], ['sign', 'sign_fox'], ['calling', 'warrior']] as const) {
      e.choose(step, value);
    }
    for (let i = 0; i < 6 && e.state().at !== 'go'; i++) { e.choose('onward', ''); }
    const review = e.state().review;
    expect(review.slice(0, 4)).toEqual([{ step: 'presenting', head: 'Presents', name: 'A woman' },
      { step: 'you', head: 'Ancestry', name: 'Elf' }, { step: 'sign', head: 'Born under', name: 'The Fox' },
      // The calling with its figure, where the sheet has one (OR-2512).
      { step: 'calling', head: 'Calling', name: 'Warrior', figure: { sheet: 'callings', at: 2, of: 7 } }]);
    expect(review.at(-2)).toEqual({ step: 'name', head: 'Name', name: e.state().member.name! });
    // And the perk a life not asked is given, said there to be changed (OR-153).
    expect(review.at(-1)).toMatchObject({ step: 'perk', head: 'Perk' });
    e.choose('to', 'sign');
    expect([e.state().at, e.state().on]).toEqual(['sign', 'go']);
    e.choose('sign', 'sign_swan');
    expect(e.state().at).toBe('go');
    expect(e.state().review.find(r => r.step === 'sign')!.name).toBe('The Swan');
  });
  it('holds on the title only a new life at once over a game kept here, which it replaces', () => {
    const kept = OpeningPages.begin({ kept: 'a1' }), none = OpeningPages.begin({});
    expect(kept.rows.filter(r => r.press).map(r => [r.id, r.press!.kind])).toEqual([['set-out-now', 'hold']]);
    expect(kept.rows.find(r => r.id === 'set-out-now')!.say).toMatch(/Hold it to set out\.$/);
    expect(none.rows.filter(r => r.press)).toEqual([]);
    expect(OpeningPages.title().rows.filter(r => r.press)).toEqual([]);
  });
});

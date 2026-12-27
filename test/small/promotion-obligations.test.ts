import { describe, expect, it } from 'bun:test';
import { Promotion, type Candidate, type Situation } from '../../src/presentation/promotion';
import { FourWhys } from '../../src/presentation/four-why';
import { Keeper } from '../../src/presentation/keeper';
import type { Scene, SceneSubject } from '../../src/presentation/scene';
import type { Why } from '../../src/presentation/glance-types';

// The four are filled by obligation before any score (the architecture review the owner adopted, 3 December; OR-7260):
// whom the place is about, then what will not wait, then the aim's next step, then the best of what is marked, then
// anything else; a duty the four cannot hold is said as a conflict, never buried; and the engine says why each row is
// led or not (FourWhys). Each obligation proved on the fewest candidates that show it, at the pure seam
// (Promotion.pick, the one every client's four come from: Glance, Offers); the shop itself is
// test/small/trader-in-shop.
const at: Situation = { threat: false, warned: false, dark: false, settled: true, open: false };
let n = 0;
const cand = (choice: string, kind: Candidate['kind'], whys: Why[], more: Partial<Candidate> = {}): Candidate =>
  ({ choice, label: choice, kind, whys, order: n++, marks: [], ...more });
const four = (cands: Candidate[], s = at) => Promotion.pick(cands, s).map(p => p.choice);
// Four of the place's own, each worth a look (marked), and two needs (unmarked).
const busy = () => [cand('notice', 'act', ['own'], { subject: 'notice' }), cand('dog', 'act', ['sign'], { subject: 'dog' }),
  cand('bench', 'act', ['unlooked'], { subject: 'bench' }), cand('door', 'way', ['unvisited'], { exit: 'door' }),
  cand('meal', 'eat', ['hungry']), cand('bed', 'camp', ['night'])];

describe('the four, by obligation', () => {
  it('tends one badly hurt by the company\'s own cure before another\'s for coin, whichever the scene has first (OR-11120)', () => {
    const priest = cand('priest', 'talk', ['hurt'], { subject: 'priest' }), cure = cand('mend:hob', 'tend', ['hurt']);
    expect(four([priest, cure])).toEqual(['mend:hob', 'priest']);
  });
  // In kite's market-place a notice, three oranges, an arm-wrestle, a dog, a kite and a conker had led a life
  // for twelve pages before the one who had work for it: the next aim is theirs to give (OR-11710).
  it('comes to whoever has something to tell before the place\'s pastimes, where nothing here is for any aim', () => {
    const notice = cand('notice', 'act', ['own'], { subject: 'notice' }), dog = cand('dog', 'act', ['life'], { subject: 'dog' });
    const agent = cand('agent', 'talk', ['asked'], { subject: 'agent' }), way = cand('way', 'way', ['held'], { exit: 'way' });
    expect(four([notice, dog, agent])[0]).toBe('agent');
    expect(four([notice, dog, agent, way]).indexOf('agent')).toBeGreaterThan(0);
  });
  // The boy whose hero had been given his name back stood seven presses from the landing (returner-v3-1).
  it('keeps a place for whoever has something new, after the aim\'s step and among no more than four (OR-12411)', () => {
    const wat = cand('wat', 'talk', ['anew'], { subject: 'wat' }), aim = cand('road', 'way', ['toward'], { exit: 'road' });
    expect(four([...busy(), aim, wat]).slice(0, 2)).toEqual(['road', 'wat']);
    expect(four([...busy(), aim, wat])).toHaveLength(4);
    // Though two others here have the places a talk may have, each marked.
    const talks = ['ada', 'nan'].map(who => cand(who, 'talk', ['spoils'], { subject: who }));
    const led = Promotion.pick([...talks, ...busy(), aim, wat], at);
    expect(led.map(p => p.choice)).toContain('wat');
    expect(led.find(p => p.choice === 'wat')!.aspects).toEqual([]);
    // Said with no mark, it gives way to an act the page draws one on, and to an aim held (DR-054), first among the
    // rest; with a mark of its own it is one of the marked.
    const receipt = cand('receipt', 'act', ['own', 'asked'], { subject: 'receipt' });
    const lit = [...talks, receipt, aim], bare = cand('nan', 'talk', ['anew'], { subject: 'nan' });
    expect(four([...lit, wat])).toEqual(expect.not.arrayContaining(['wat']));
    expect(four([...lit, wat])).toContain('receipt');
    expect(four([...talks, aim, cand('weir', 'way', ['held'], { exit: 'weir' }), wat])).not.toContain('wat');
    expect(four([talks[0]!, aim, cand('door', 'way', ['unvisited'], { exit: 'door' }), bare])).toContain('nan');
    // None is owed them for a question that was always there to ask.
    expect(four([...talks, ...busy(), aim, cand('wat', 'talk', ['asked'], { subject: 'wat' })])).not.toContain('wat');
  });
  it('keeps a sale inside a talk by its offer even when the commands suggest the opposite (OR-7530)', () => {
    const sale = 'barter(ring)', take = 'sell_story(chest)';
    const trader = cand('aldred', 'talk', ['spoils'], { sale, leaves: { spoils: sale } });
    const chest = cand('chest', 'act', ['spoils'], { leaves: { spoils: take } });
    expect(Promotion.inside(trader, trader.whys)).toMatchObject([{ command: sale, borne: true }]);
    expect(Promotion.inside(chest, chest.whys)[0]?.borne).toBeUndefined();
    expect(Promotion.inside(chest, chest.whys)[0]?.command).toBe(take);
  });
  it('take no place the cap left free while a marked act is held out by it (the lead\'s ruling, 3 December)', () => {
    const keeper = cand('aldred#talk', 'talk', ['keeper'], { subject: 'aldred' });
    // Three of the place's own take the three places besides talk; the untaken door, marked, is held out by them.
    const led = Promotion.pick([...busy(), keeper], at);
    expect(led.map(p => p.choice).toSorted()).toEqual(['bench', 'dog', 'notice']);
    const why = FourWhys.of([...busy(), keeper], at, led);
    expect(why.conflict?.map(c => [c.choice, c.said])).toEqual([['aldred#talk', 'a marked act held: door']]);
    // A free place that leaves the four short of full is theirs, though a marked way is held out (a shop's two ways
    // led, the third held by the two-ways rule: three rows, the keeper among them).
    const shop = [cand('lane', 'way', ['unvisited'], { exit: 'lane' }), cand('yard', 'way', ['unvisited'], { exit: 'yard' }),
      cand('field', 'way', ['unvisited'], { exit: 'field' }), keeper];
    const three = four(shop);
    expect(three).toContain('aldred#talk');
    expect(three).toHaveLength(3);
    // With nothing marked held out, the place left free is theirs.
    const quiet = [cand('notice', 'act', ['own'], { subject: 'notice' }), cand('meal', 'eat', ['hungry']), keeper];
    expect(four(quiet)).toContain('aldred#talk');
  });
  it('hold whom the place is about though the four were full before them, in place of a need', () => {
    const full = [cand('rat/shoo', 'act', ['danger'], { subject: 'rat' }), cand('step', 'act', ['advance'], { subject: 'box' }),
      cand('meal', 'eat', ['hungry']), cand('brother#talk', 'talk', ['kin'], { subject: 'brother' })];
    const s = { ...at, threat: true };
    expect(four(full, s).toSorted()).toEqual(['brother#talk', 'meal', 'rat/shoo', 'step']);
    const led = four([...full, cand('aldred#talk', 'talk', ['keeper'], { subject: 'aldred' })], s);
    expect(led.toSorted()).toEqual(['aldred#talk', 'brother#talk', 'rat/shoo', 'step']);
  });
  it('hold what will not wait, a danger, and the aim\'s step, before the place\'s own', () => {
    const danger = cand('rat/shoo', 'act', ['danger'], { subject: 'rat' });
    const step = cand('ask/key', 'act', ['advance'], { subject: 'clerk' });
    const led = four([...busy(), danger, step], { ...at, threat: true });
    expect(led).toEqual(expect.arrayContaining(['rat/shoo', 'ask/key']));
  });
  it('hold the aim\'s step though three urgent acts took the three places besides talk', () => {
    const s = { ...at, threat: true }, urgent = [cand('a/shoo', 'act', ['danger'], { subject: 'a' }),
      cand('b/shoo', 'act', ['danger'], { subject: 'b' }), cand('back', 'way', ['retreat'], { exit: 'back' })];
    const named = cand('ledger', 'act', ['named'], { subject: 'ledger' }), life = cand('wat#talk', 'talk', ['life'], { subject: 'wat' });
    const led = four([...urgent, named, life], s);
    expect(led.toSorted()).toEqual(['a/shoo', 'b/shoo', 'back', 'ledger']);
  });
  it('hold a hurt seen to while someone of the company lies senseless, as urgent, over what is marked', () => {
    const tend = cand('tend', 'tend', ['hurt']);
    const marked = [cand('a', 'act', ['sign'], { subject: 'a' }), cand('b', 'act', ['unlooked'], { subject: 'b' }),
      cand('c', 'act', ['own'], { subject: 'c' }), cand('d', 'act', ['wonder'], { subject: 'd' })];
    expect(four([...marked, tend], { ...at, down: true })).toContain('tend');
  });
  it('hold the best marked act over a need with no mark (the owner, 1 December)', () => {
    const needs = [cand('meal', 'eat', ['hungry']), cand('bed', 'camp', ['night']), cand('dry', 'rest', ['exposed'])];
    const life = cand('wat#talk', 'talk', ['life'], { subject: 'wat' });
    expect(four([...needs, life, cand('stone', 'act', ['sign'], { subject: 'stone' })])).toContain('stone');
  });
  it('report the duties four places cannot hold, and never give up one owed more for one owed less', () => {
    const s = { ...at, threat: true };
    const cands = [cand('a/shoo', 'act', ['danger'], { subject: 'a' }), cand('b/shoo', 'act', ['danger'], { subject: 'b' }),
      cand('c/shoo', 'act', ['danger'], { subject: 'c' }), cand('step', 'act', ['advance'], { subject: 'clerk' }),
      cand('keeper#talk', 'talk', ['keeper'], { subject: 'keeper' }), cand('stone', 'act', ['sign'], { subject: 'stone' })];
    const led = Promotion.pick(cands, s);
    // Every place held by a marked act (three dangers, the aim's step): whom the place is about takes none of them.
    expect(led.map(p => p.choice).toSorted()).toEqual(['a/shoo', 'b/shoo', 'c/shoo', 'step']);
    const why = FourWhys.of(cands, s, led);
    expect(why.conflict?.map(c => [c.choice, c.duty])).toEqual([['keeper#talk', 'keeper'], ['stone', 'opportunity']]);
    expect(FourWhys.lines(why).filter(l => l.startsWith('!'))[0]).toBe('! keeper#talk [keeper] owed a place and not '
      + 'led: the four held step (purpose), a/shoo (urgent), b/shoo (urgent), c/shoo (urgent)');
  });
  it('give whom the place is about a way\'s place, never a marked act\'s (the lead\'s ruling, 3 December)', () => {
    const marked = [cand('notice', 'act', ['own'], { subject: 'notice' }),
      cand('moll#talk', 'talk', ['asked'], { subject: 'moll' })];
    const ways = [cand('lane', 'way', ['deeper'], { exit: 'lane' }), cand('yard', 'way', ['deeper'], { exit: 'yard' })];
    const keeper = cand('aldred#talk', 'talk', ['keeper'], { subject: 'aldred' });
    expect(four([...marked, ...ways]).toSorted()).toEqual(['lane', 'moll#talk', 'notice', 'yard']);
    const led = four([...marked, ...ways, keeper]);
    expect(led).toEqual(expect.arrayContaining(['notice', 'moll#talk', 'aldred#talk']));
    expect(led.filter(c => c === 'lane' || c === 'yard')).toHaveLength(1);
    // Four marked acts and no way: the keeper is not led, and is said unmet.
    const full = [...marked, cand('bench', 'act', ['unlooked'], { subject: 'bench' }),
      cand('dog', 'act', ['sign'], { subject: 'dog' })];
    const s = four([...full, keeper]);
    expect(s).not.toContain('aldred#talk');
    expect(FourWhys.of([...full, keeper], at, Promotion.pick([...full, keeper], at)).conflict?.map(c => c.duty))
      .toEqual(['keeper']);
  });
  it('give whom the place is about the place of a second one here who would come along (OR-12852)', () => {
    const hire = (who: string) => cand(`${who}#talk`, 'talk', ['companion', 'sways'], { subject: who });
    const keeper = cand('levan#talk', 'talk', ['keeper'], { subject: 'levan' });
    const way = cand('landing', 'way', ['toward'], { exit: 'landing' });
    // Two of them lead with room to spare, a third held out by the two talks: the keeper has the place left.
    expect(four([hire('averne'), hire('miles'), hire('joyce'), way, keeper])).toContain('levan#talk');
    // With the four full it is the second's place that is theirs, never the first's nor the way's.
    const led = four([hire('averne'), hire('miles'), way, cand('door', 'way', ['deeper'], { exit: 'door' }), keeper]);
    expect(led.toSorted()).toEqual(['averne#talk', 'door', 'landing', 'levan#talk']);
    // And where nobody keeps it, both.
    expect(four([hire('averne'), hire('miles'), way])).toEqual(expect.arrayContaining(['averne#talk', 'miles#talk']));
  });
  // Whoever warns the company off waits so long and no longer (Patience): a look, or an act of the place's own, that
  // would spend the last of it is not led, though it is offered (OR-8125: at the Rim Gauge the one row led had been the
  // channel head, set back before the Guild's bailiffs, and a commoner led there was cut down). What answers them is.
  it('lead no look and no act of the place that spends the last patience of who warns the company off', () => {
    const spends = [{ kind: 'warned' as const, said: 'the bailiffs will not wait for it' }];
    const head = cand('head', 'act', ['own'], { subject: 'head', marks: spends }), s = { ...at, warned: true };
    const answer = cand('bailiffs#talk', 'talk', ['danger'], { subject: 'bailiffs' });
    expect(four([head, answer], s)).toEqual(['bailiffs#talk']);
    const fight = [{ kind: 'fight' as const, said: 'the bailiffs will not wait, and it means a fight', ask: true as const }];
    for (const why of ['own', 'asked', 'spoils'] as const) {
      expect(four([{ ...head, whys: [why], marks: fight }, answer], s)).toEqual(['bailiffs#talk']);
    }
    expect(four([{ ...head, marks: [] }, answer], s)).toContain('head');
    expect(four([head, answer])).toContain('head');
  });
  it('say of every row why it is led or not, and the led rows above it', () => {
    const cands = [...busy().filter(c => c.choice !== 'door'),
      cand('aldred#talk', 'talk', ['keeper'], { subject: 'aldred' }),
      cand('spent#talk', 'talk', ['asked'], { subject: 'moll', spent: true }), cand('wait', 'wait', [])];
    const led = Promotion.pick(cands, at), why = FourWhys.of(cands, at, led);
    const row = (id: string) => why.rows.find(r => r.choice === id)!;
    expect(row('aldred#talk')).toMatchObject({ led: true, duty: 'keeper', said: 'led: keeper' });
    expect(row('spent#talk')).toMatchObject({ led: false, said: 'spent: nothing new to give for now' });
    expect(row('wait')).toMatchObject({ led: false, duty: 'relevance', said: 'no reason to lead it here' });
    const out = why.rows.filter(r => !r.led && r.why);
    expect(out.length).toBeGreaterThan(0);
    for (const r of out) { expect(r.over?.length).toBeGreaterThan(0); }
    expect(why.conflict).toBeUndefined();
  });
});

// Whom a place is about, read from what is had of them there (Choice.does), never from words or an author's priority.
const person = (id: string, does: string[]): SceneSubject => ({ id, kind: 'person', name: id,
  choices: [{ id: `${id}#talk`, label: `Talk to ${id}`, tone: 'person', opens: 'talk', does: 'talk_to',
    children: does.map((d, i) => ({ id: `${id}/${i}`, label: d, tone: 'person', command: `${d}(${id})`, does: d })) }] });
const scene = (...subjects: SceneSubject[]): Scene => ({ subjects, near: [], far: [], you: [] });
const shop = { place: { id: 'shop', name: 'the shop', kind: 'room' } }, green = { place: { id: 'green', name: 'the green',
  kind: 'room' }, quarters: [{ id: 'q', name: 'the green', heart: 'green', places: ['green', 'shop'], here: true }] };
describe('whom a place is about', () => {
  it('is the one who serves there: a seller, a host, a keeper of rites', () => {
    expect(Keeper.of(scene(person('aldred', ['buy_item']), person('wat', [])), shop)).toBe('aldred');
    expect(Keeper.of(scene(person('eogan', ['take_healing'])), shop)).toBe('eogan');
  });
  it('is no one under the open sky, on the heart of a quarter, nor where no one serves', () => {
    expect(Keeper.of(scene(person('pedlar', ['buy_item'])), { place: { ...shop.place, open: true } })).toBeUndefined();
    expect(Keeper.of(scene(person('tinker', ['buy_item'])), green)).toBeUndefined();
    expect(Keeper.of(scene(person('tinker', ['buy_item'])), { ...green, place: shop.place })).toBe('tinker');
    expect(Keeper.of(scene(person('wat', []), person('moll', [])), shop)).toBeUndefined();
  });
  it('of several who serve, the one who keeps the house (a bed, care, rites); else no one, never a guess', () => {
    expect(Keeper.of(scene(person('pedlar', ['buy_item']), person('host', ['buy_item', 'take_lodging'])), shop))
      .toBe('host');
    expect(Keeper.of(scene(person('a', ['buy_item']), person('b', ['buy_item'])), shop)).toBeUndefined();
  });
});

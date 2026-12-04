import { describe, expect, it } from 'bun:test';
import { Promotion, type Candidate, type Situation } from '../src/presentation/promotion';
import type { Why } from '../src/presentation/glance-types';

// The glance's ranking, on candidates made up for it (OWN-18, OWN-19): urgent before the aim, the aim before need,
// need before the place, three at most and never padded, one for each subject, and what is never led with never is.
class Made {
  static n = 0;
  static c(choice: string, whys: Why[], extra: Partial<Candidate> = {}): Candidate {
    return { choice, label: choice, kind: 'act', whys, order: Made.n++, marks: [], subject: choice, ...extra };
  }
  static readonly calm: Situation = { threat: false, warned: false, dark: false, settled: true, open: false };
  static ids(cands: Candidate[], s: Situation = Made.calm): string[] {
    return Promotion.pick(cands, s).map(p => p.choice);
  }
}

describe('the glance ranks', () => {
  // The aim's step first (the owner, 18 November: "If a golden option exists, it should be first"), then what will not
  // wait, then need, then the place.
  // An unmarked need gives its place to a marked act of the place (the owner, 1 December: marked acts preferred for
  // the four as a general matter): the swing, worth a look, before the bread.
  it('the aim, then urgent, then the place marked before an unmarked need, three at most', () => {
    const cands = [Made.c('dog', ['sign']), Made.c('bread', ['hungry'], { kind: 'eat' }), Made.c('brother', ['kin']),
      Made.c('answer', ['answer']), Made.c('swing', ['own'])];
    const picked = Promotion.pick(cands, Made.calm);
    expect(picked.map(p => p.choice)).toEqual(['brother', 'answer', 'swing']);
    expect(picked.map(p => [p.why, p.tier])).toEqual([['kin', 1], ['answer', 0], ['own', 3]]);
    expect(picked[0]!.facets).toEqual(['here', 'aimed']);
    expect(picked[1]!.facets).toContain('urgent');
  });
  it('takes one choice for each subject, and pads nothing', () => {
    const cands = [Made.c('wat#talk', ['kin'], { subject: 'wat' }), Made.c('wat/coat', ['own'], { subject: 'wat' }),
      Made.c('gate', ['named'], { kind: 'way', subject: undefined })];
    expect(Made.ids(cands)).toEqual(['gate', 'wat#talk']);
    expect(Made.ids([Made.c('one', ['life'])])).toEqual(['one']);
    expect(Made.ids([Made.c('known', [], { known: true })])).toEqual([]);
  });
  // Someone down, no way on or further in is led, only the way back (round 8, N: the gold had gone on into the
  // embalmers' room with the bard senseless).
  it('leads no way on while someone of the company is down', () => {
    const cands = [Made.c('deeper', ['toward'], { kind: 'way', subject: undefined }),
      Made.c('back', ['retreat'], { kind: 'way', subject: undefined }), Made.c('rest', ['hurt'], { kind: 'rest' })];
    expect(Made.ids(cands, { ...Made.calm, down: true })).toEqual(['back', 'rest']);
    expect(Made.ids(cands)).toContain('deeper');
  });
  it('lets a danger take its gentlest act, the attack, and the way back', () => {
    const s = { ...Made.calm, threat: true };
    const fight = { kind: 'fight' as const, said: 'a hard fight', ask: false };
    const cands = [Made.c('hounds/attack', ['danger'], { subject: 'hounds', kind: 'attack', marks: [fight] }),
      Made.c('hounds/smoke', ['danger', 'about'], { subject: 'hounds' }),
      Made.c('exit:fells', ['retreat'], { kind: 'way', subject: undefined }), Made.c('kist', ['sign'])];
    const picked = Promotion.pick(cands, s);
    expect(picked.map(p => p.choice)).toEqual(['hounds/smoke', 'hounds/attack', 'exit:fells']);
    expect(picked[0]!.facets).toEqual(['here', 'aimed', 'urgent']);
    expect(picked[1]!.marks).toEqual([fight]);
  });
  // Mission 20's honest play: a lone warrior led to attack the hobs' raiding party, "beyond you", fell.
  it('leads with the way back before an attack the company reckons deadly', () => {
    const s = { ...Made.calm, threat: true };
    const deadly = { kind: 'fight' as const, said: 'beyond you', ask: true, danger: 'deadly' as const };
    const cands = [Made.c('raiders/attack', ['danger'], { subject: 'raiders', kind: 'attack', marks: [deadly] }),
      Made.c('exit:pit', ['retreat'], { kind: 'way', subject: undefined })];
    expect(Made.ids(cands, s)).toEqual(['exit:pit', 'raiders/attack']);
  });
  it('never leads with a wait, a step but toward the aim, study, a bare search, a camp or rest unneeded, the barred', () => {
    const never = [Made.c('wait', ['life'], { kind: 'wait' }), Made.c('north', ['unvisited'], { kind: 'step' }),
      Made.c('prepare', ['own'], { kind: 'study' }), Made.c('search', ['own'], { kind: 'search' }),
      Made.c('camp', ['own'], { kind: 'camp' }), Made.c('rest', ['life'], { kind: 'rest' }),
      Made.c('shut', ['named'], { barred: true })];
    expect(Made.ids(never)).toEqual([]);
    // But first light in the dark, a search for a sign, a camp for the night (the marked search before the unmarked
    // camp, the owner's ruling of 1 December).
    expect(Made.ids([Made.c('dawn', ['dark'], { kind: 'wait' }), Made.c('search', ['sign'], { kind: 'search' }),
      Made.c('camp', ['exposed'], { kind: 'camp' })], { ...Made.calm, dark: true })).toEqual(['dawn', 'search', 'camp']);
    // And a step across the open country toward the aim, from the edge of the known into the wild (REV-08).
    expect(Made.ids([Made.c('east', ['toward', 'unvisited'], { kind: 'step' }), Made.c('west', ['held'], { kind: 'step' })],
      { ...Made.calm, settled: false })).toEqual(['east']);
  });
  it('leads with one of the place\'s own, not its risk unless there is nothing else, and two ways at most', () => {
    const own = [Made.c('skittles', ['own'], { own: true, risk: true }), Made.c('swing', ['own'], { own: true }),
      Made.c('boat', ['own'], { own: true })];
    expect(Made.ids(own)).toEqual(['swing']);
    expect(Made.ids([Made.c('skittles', ['own'], { own: true, risk: true })])).toEqual(['skittles']);
    const ways = ['a', 'b', 'c'].map(id => Made.c(`exit:${id}`, ['named'], { kind: 'way' }));
    expect(Made.ids(ways)).toEqual(['exit:a', 'exit:b']);
  });
  // And never beside an act: beside Bran's line to read, "To the taproom of the Stone Horn" had led from the third turn
  // on for no reason a player could see (cold plays 2 and 3, CL-25).
  it('leads with a way not yet taken only in a settlement, and only beside nothing but ways and talks', () => {
    const lane = Made.c('exit:lane', ['unvisited'], { kind: 'way', minutes: 2 });
    expect(Made.ids([lane])).toEqual(['exit:lane']);
    expect(Made.ids([Made.c('dog', ['sign']), lane])).toEqual(['dog']);
    expect(Made.ids([Made.c('dog', ['sign']), Made.c('cat', ['sign']), lane])).toEqual(['dog', 'cat']);
    // Outside a settlement, or with a danger here, it is not led as new; where nothing else is led, it is the way on,
    // plainly, with nothing said of it (round 7: a scene with nothing more to do had shown nothing at all).
    for (const s of [{ ...Made.calm, settled: false }, { ...Made.calm, threat: true }]) {
      expect(Promotion.pick([lane], s).map(p => [p.choice, p.why, p.aspects])).toEqual([['exit:lane', 'way', []]]);
    }
  });
  // What the company's last act opened (a padlock picked: the corn-store) is led first, ahead of the two ways led with
  // already (round 7: the corn-store, just opened, had been only under Go…).
  it('leads first with what the last act opened, past the two ways', () => {
    const ways = [Made.c('exit:shop', ['named'], { kind: 'way' }), Made.c('exit:store', ['unvisited'], { kind: 'way' }),
      Made.c('exit:corn', ['opened', 'unvisited'], { kind: 'way' })];
    // Second to the aim's way, which is first (the owner's rule of 18 November).
    expect(Made.ids(ways).slice(0, 2)).toEqual(['exit:shop', 'exit:corn']);
  });
  it('breaks ties by the authored order, and is the same every time', () => {
    const cands = [Made.c('first', ['asked']), Made.c('second', ['asked']), Made.c('third', ['asked']),
      Made.c('fourth', ['asked'])];
    const once = Promotion.pick(cands, Made.calm);
    expect(once.map(p => p.choice)).toEqual(['first', 'second', 'third']);
    expect(Promotion.pick([...cands].reverse(), Made.calm)).toEqual(once);
  });
  it('rows the ways the aim names first, then those named now, then those not taken, nearest first', () => {
    const ways = [Made.c('exit:old', [], { kind: 'way', visited: true }),
      Made.c('exit:far', [], { kind: 'way', visited: false, minutes: 9 }),
      Made.c('exit:near', [], { kind: 'way', visited: false, minutes: 2 }),
      Made.c('exit:told', [], { kind: 'way', visited: true, pointed: true }),
      Made.c('exit:aim', ['held'], { kind: 'way', visited: true })];
    expect(Promotion.ways(ways, [], Made.calm)).toEqual(['exit:aim', 'exit:told', 'exit:near']);
    const steps = ['n', 'e', 's'].map(id => Made.c(id, [], { kind: 'step' }));
    expect(Promotion.ways([...ways, ...steps], [], { ...Made.calm, open: true })).toEqual(['n', 'e', 's']);
  });
});

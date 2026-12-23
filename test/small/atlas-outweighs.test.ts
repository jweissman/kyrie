import { describe, expect, it } from 'bun:test';
import { Promotion, type Candidate, type Situation } from '../../src/presentation/promotion';
import type { Why } from '../../src/presentation/glance-types';

// What the Atlas marks outweighs what it does not (the owner, 19 November, AT-11: "if there's a matching opportunity
// beneath a lens, it should outweigh at least non-atlas-indicated items in the heuristic for promotion"). Below the
// urgent, the aim and the company's needs, which keep their order, no unmarked act is led with while a marked one is
// left beneath its lens: the place's gate and two of its people, its life and no opportunity, had taken the three
// places ahead of the place's own notice and a well not looked at, both worth a look: they rank so still, though a
// look bears no mark for being one (weighs: DR-369).
const calm: Situation = { threat: false, warned: false, dark: false, settled: true, open: false };
let n = 0;
const made = (choice: string, whys: Why[], extra: Partial<Candidate> = {}): Candidate =>
  ({ choice, label: choice, kind: 'act', whys, order: n++, marks: [], subject: choice, ...extra });

describe('the four, by what the Atlas marks', () => {
  it('lead with a marked act before an unmarked one, the life of the place or a way in', () => {
    const cands = [made('baker', ['life']), made('smith', ['life']), made('gate', ['entry'], { kind: 'way' }),
      made('notice', ['own']), made('well', ['unlooked'])];
    const picked = Promotion.pick(cands, calm);
    const marked = picked.filter(p => p.weighs), bare = picked.filter(p => !p.weighs);
    expect(marked.map(p => p.choice).sort()).toEqual(['notice', 'well']);
    // Every marked act was led with before any bare one.
    expect(picked.findIndex(p => !p.weighs)).toBeGreaterThanOrEqual(marked.length);
    expect(bare.map(p => p.choice)).not.toContain('baker');
  });
  // A need is what is here to be done as well (the owner, 1 December: marked acts preferred for the four as a general
  // matter): an unmarked one gives its place to a marked act when the four are full, as the mage's "Tend Gesk" had led
  // unmarked for twenty turns while the Hall's ways deeper were left out.
  it('give an unmarked need\'s place to a marked act when the four are full', () => {
    const cands = [made('steward#talk', ['talking'], { kind: 'talk', subject: 'steward' }),
      made('library', ['toward'], { kind: 'way' }), made('weir', ['held'], { kind: 'way' }),
      made('tend', ['hurt'], { kind: 'tend' }), made('notice', ['own'])];
    const picked = Promotion.pick(cands, calm).map(p => p.choice);
    expect(picked).toContain('notice');
    expect(picked).not.toContain('tend');
  });
  it('keep the urgent and the aim ahead of any mark, and a need where there is room', () => {
    const cands = [made('lane', ['unvisited'], { kind: 'way' }), made('bread', ['hungry'], { kind: 'eat' }),
      made('brother', ['kin']), made('answer', ['answer'])];
    expect(Promotion.pick(cands, calm).map(p => p.choice).slice(0, 3).sort()).toEqual(['answer', 'bread', 'brother']);
  });
  // A way led with for another reason bears whoever is perceived along it (the owner, 19 November: a way in Explore
  // with a companion there, and no companion on its row), though a companion is no reason of its own to lead
  // (but for a plain act's place: below).
  it('mark a way led with for another reason with whoever might join along it', () => {
    const picked = Promotion.pick([made('door', ['unlooked', 'companion'], { kind: 'way' })], calm);
    expect(picked.map(p => [p.choice, p.why])).toEqual([['door', 'unlooked']]);
    expect(picked[0]!.aspects).toContain('companionship');
  });
  // As the page is seen (OR-10746): the taproom's fiddle, the place's own and plain, had led sixteen turns while the
  // notice to learn from stood under its lens, for with it withdrawn the cards came in, plain for plain.
  it('give a plain act\'s place, the place\'s own, to one with a mark drawn on it, whatever other plain acts wait', () => {
    const picked = Promotion.pick([made('pens', ['named'], { kind: 'way' }),
      made('carlin', ['companion'], { kind: 'talk' }),
      made('kynes', ['owed'], { kind: 'talk' }), made('fiddle', ['own']), made('cards', ['own']),
      made('notice', ['asked'])], calm);
    expect(picked.map(p => p.choice).toSorted()).toEqual(['carlin', 'kynes', 'notice', 'pens']);
  });
  // Someone perceived along a way leads no place with going to look, nor fills a place left; but the way is marked, and
  // takes a plain act's place.
  it('give a plain act\'s place, last, to a way someone who might join is perceived along, and no other', () => {
    const way = made('landing', ['companion'], { kind: 'way' }), pens = made('pens', ['named'], { kind: 'way' });
    const wat = made('wat', ['asked'], { kind: 'talk' });
    const four = (...cs: Candidate[]) => Promotion.pick([way, pens, wat, ...cs], calm).map(p => p.choice).toSorted();
    const fiddle = made('fiddle', ['own']), notice = made('notice', ['asked']);
    expect(four(fiddle, notice)).toEqual(['landing', 'notice', 'pens', 'wat']);
    expect(four(notice)).toEqual(['notice', 'pens', 'wat']);
    // Somewhere not yet been is as good a reason to go, however far (a journey about the town).
    const ned = made('ned', ['asked'], { kind: 'talk' });
    expect(four(ned, made('churchyard', ['unvisited'], { kind: 'travel', to: 'churchyard' })))
      .toEqual(['churchyard', 'ned', 'pens', 'wat']);
    // The talk under way is no plain act's place.
    expect(four(made('mair', ['talking'], { kind: 'talk' }), notice)).toEqual(['mair', 'notice', 'pens', 'wat']);
  });
  // With room left no mark is kept out by a plain act: at the wanderer's road the cart and "Help him, for a share of
  // the load" had gone for the way on to the town, someone who might join perceived there.
  it('leave a plain act where the four are not full', () => {
    const road = [made('town', ['unvisited', 'companion'], { kind: 'way', to: 'town' }), made('cart', ['own']),
      made('carter', ['life'], { kind: 'talk' })];
    expect(Promotion.pick(road, calm).map(p => p.choice).toSorted()).toEqual(['cart', 'carter']);
  });
  // Never at the cost of the four (kite's road, where a first try had led with "Help him" and lost the wagoner's
  // talk and his cart to the one-a-person and one-own rules): a marked act takes an unmarked one's place only where
  // nothing else is lost by it.
  it('take no row from the four for a mark', () => {
    const road = [made('green', ['toward'], { kind: 'way' }), made('carter#talk', ['life'], { kind: 'talk',
      subject: 'carter' }), made('cart#look', ['own'], { subject: 'cart' }), made('carter/help', ['own'],
      { subject: 'carter' })];
    const picked = Promotion.pick(road, calm).map(p => p.choice);
    expect(picked).toHaveLength(3);
    expect(picked).toEqual(expect.arrayContaining(['green', 'carter#talk', 'cart#look']));
  });
});

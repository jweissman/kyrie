import { describe, expect, it } from 'bun:test';
import { VirtueCompany, type Told } from '../scripts/balance/virtue-company';
import { Virtues } from '../scripts/balance/virtues';
import { Canon } from '../src/canon/canon';
import { Content } from '../src/content';
import { Effects } from '../src/effects';

// Five virtues, two to a character (the closing experiment of 29 December: asks/2026-12-29-virtues-experiment.md;
// DR-592, OR-13630 to OR-13632): the same people on the same seeds, and only what one of them bears changed. What is
// held here is how they fight; how often they win, over hundreds of fights, is the script's to tell
// (scripts/balance/virtue-company.ts; doc/design/2026-12-29-virtues-in-combat.md).
const read = (classId: string, bears: string[], deaf = false): Told => VirtueCompany.read(
  { company: [classId, 'cleric', 'mage'], level: 1, bears: [bears] }, { fights: 16, deaf });
const share = (t: Told, kind: string) => t.acts[kind] ?? 0;
const readings = new Map(['warrior', 'cleric'].map(id => [id, { plain: read(id, []), swords: read(id, ['sword', 'sword']),
  trees: read(id, ['tree', 'tree']), sheltering: read(id, ['tree', 'sun']), hunting: read(id, ['sword', 'eye']),
  veiled: read(id, ['tree', 'moon']) }]));

describe('what virtues give', () => {
  const holds = (...borne: string[]) => Virtues.gifts(borne).map(g => g.of.join('+'));
  it('is read from what is written: one, one twice, and two together by one form', () => {
    expect(holds('tree')).toEqual(['tree']);
    expect(holds('tree', 'tree')).toEqual(['tree', 'tree+tree']);
    expect(holds('sun', 'tree')).toEqual(['tree', 'sun', 'tree+sun']);
    expect(holds('eye', 'moon')).toEqual(['eye', 'moon']);
  });
  it('is refused past two, or of no virtue there is', () => {
    expect(() => Virtues.gifts(['sun', 'sun', 'sun'])).toThrow(/of 2 at most/);
    expect(() => Virtues.gifts(['cheese'])).toThrow(/No virtue/);
  });
  it('names only conditions and abilities there are, and each virtue has something of its own', () => {
    const { virtues, gifts, roles } = Virtues.written;
    for (const v of Object.keys(virtues)) { expect(gifts.some(g => g.of.join() === v)).toBe(true); }
    expect(Object.values(roles).filter(v => !virtues[v])).toEqual([]);
    Virtues.within(() => {
      for (const { holds: id, abilities = [] } of gifts) {
        expect(() => Effects.status(id)).not.toThrow();
        expect(abilities.filter(a => !Content.ability(a))).toEqual([]);
      }
    });
  });
  it('is in no catalog and in no fight but the laboratory\'s', () => {
    const { conditions, abilities } = Virtues.written;
    expect(Object.keys(conditions).filter(id => Canon.conditions[id] ?? Content.statuses[id])).toEqual([]);
    expect(abilities.filter(a => Content.ability(a.id))).toEqual([]);
  });
  it('is by default the virtue of one\'s role in a company', () => {
    const own = (classId: string) => Virtues.own(new Content('role').character(classId, classId, 'fighters'));
    expect(['warrior', 'cleric', 'mage'].map(own)).toEqual(['tree', 'sun', 'sword']);
  });
});
describe('the same character, and a warrior and a cleric alike, fights otherwise by what is borne', () => {
  const each = (check: (r: NonNullable<ReturnType<typeof readings.get>>) => boolean) =>
    { expect([...readings].filter(([, r]) => !check(r)).map(([id]) => id)).toEqual([]); };
  it('by Sword and Sword, does more harm and is done sooner', () => {
    each(({ plain, swords }) => swords.own > plain.own && swords.rounds < plain.rounds);
  });
  it('by Tree and Tree, stands before others for a great part of the fight, and takes their blows', () => {
    each(({ plain, trees }) => share(trees, 'shields') > share(plain, 'shields') + 0.15
      && trees.between > plain.between + 1);
  });
  it('by Tree and Sun, mends and stands between in one act, and stands between less than two Trees do', () => {
    each(({ plain, trees, sheltering }) => !!sheltering.did.virtue_shelter && sheltering.between > plain.between
      && sheltering.between < trees.between);
  });
  it('by Sword and Eye, leaves the mage for whoever mends, and strikes at the gap a read foe leaves', () => {
    each(({ plain, hunting }) => hunting.at.mage! < plain.at.mage! && !!hunting.did.virtue_find_the_gap);
  });
  it('by Tree and Moon, puts foes out of their stride and stands between as well', () => {
    each(({ plain, veiled }) => share(veiled, 'hinders') > share(plain, 'hinders') + 0.1
      && veiled.between > plain.between);
  });
});
describe('what a virtue inclines its bearer to', () => {
  it('is a part of it: two Trees that incline to nothing stand between the less', () => {
    const deaf = read('warrior', ['tree', 'tree'], true), { trees } = readings.get('warrior')!;
    expect(share(deaf, 'shields')).toBeLessThan(share(trees, 'shields'));
    expect(deaf.between).toBeLessThan(trees.between);
  });
});
describe('three ways of fighting, each of which another answers', () => {
  // The harm the first of two twins does in the first three rounds, and after; and what the other mends.
  const early = (bears: string[], against: string[]) => Virtues.within(() => {
    let soon = 0, late = 0;
    for (let seed = 0; seed < 24; seed++) {
      let round = 0;
      for (const e of VirtueCompany.fought({ company: ['warrior'], level: 9, bears: [bears], against: [against] }, seed)
        .battle.record) {
        if (e.type === 'initiative') { round++; }
        else if (e.type === 'damage' && e.actor === 'us0' && e.target === 'them0') {
          if (round <= 3) { soon += e.amount; } else { late += e.amount; }
        }
      }
    }
    return soon / (soon + late);
  });
  it('burst does its harm before a veil has risen', () => {
    expect(early(['sword', 'sword'], ['eye', 'moon'])).toBeGreaterThan(early([], ['eye', 'moon']) + 0.1);
  });
  it('reading spoils the mending of one who lives by it', () => {
    const mends = (bears: string[]) => VirtueCompany.read({ company: ['warrior'], level: 5, bears: [bears],
      against: [['tree', 'sun']] }, { fights: 16 }).theirs;
    expect(mends(['eye', 'moon'])).toBeLessThan(mends(['sword', 'sword']) / 2);
  });
});

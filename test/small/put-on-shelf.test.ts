import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// A find set on a shelf is said so on its row, by the one schema (OR-8203: "Put a battleaxe in the shelf over the
// bed"): put_in is called "Put … on …" while its box is a surface (`Called … when surface(box)`), as its Result already
// tells it (OR-7861), and its row said whole so; a chest's stays "Put in …". What lies on the shelf is seen on it. One
// schema, so the golden walk's groundings asked again are as they were (test/reads-census: a second schema, put_on,
// had asked thirty more).
const loft = `
  Place loft "the loft" is room at 0, 0 indoors.
  Company party "You" of 1 at loft.
  Thing shelf "the shelf over the bed" at loft { State bare "A shelf runs over the bed.". }
  Thing chest "the chest at the foot of the bed" at loft { State shut_c "A chest stands at the foot of the bed.". }
  Initially Assert receptacle(shelf). Initially Assert surface(shelf). Initially Assert receptacle(chest).
  Goal false.`;
const life = () => Tiny.start(loft, { horizon: ['belongings', 'probing'],
  party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', weapon: 'battleaxe' }] });

describe('a find put on a shelf', () => {
  it('is said "Put … on" the shelf and "Put … in" the chest, by one schema', async () => {
    const t = await life(), put = t.journey.choices().filter(c => /^put_(in|on)\(/.test(c.command));
    const on = put.filter(c => c.command.endsWith(',t__shelf)')), into = put.filter(c => c.command.endsWith(',t__chest)'));
    expect(on.length).toBeGreaterThan(0);
    expect(into.length).toBeGreaterThan(0);
    expect(put.every(c => c.command.startsWith('put_in('))).toBe(true);
    expect(on.every(c => / on the shelf over the bed$/.test(c.label))).toBe(true);
    // A chest's are its rule's, as before: "Put in a battleaxe", under the chest.
    expect(into.every(c => /^Put in /.test(c.label))).toBe(true);
  });
  it('is set on the shelf, and told so', async () => {
    const t = await life();
    const axe = t.journey.choices().find(c => /^put_in\([^,]*battleaxe,t__shelf\)$/.test(c.command))!;
    await t.perform(axe.command);
    expect(t.world.test({ kind: 'call', name: 'inside', args: [/^put_in\(([^,]+),/.exec(axe.command)![1]!, 't__shelf'] }))
      .toBe(true);
    expect(t.leaf.exchange?.lines.map(l => l.text)).toEqual(['You set a battleaxe on the shelf over the bed.']);
    // And it is seen lying on the shelf, not in it.
    expect(t.leaf.presence).toContain('On the shelf over the bed: a battleaxe.');
  });
});

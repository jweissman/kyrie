import { describe, expect, it } from 'bun:test';
import { SecondPerson } from 'kyr-lang';
import { MenuTree } from '../src/frame/menu-tree';
import { Acting } from '../src/narrative/acting';
import { Hand } from '../src/presentation/hand';
import { Tiny } from './support/tiny';
import { Wounded } from './support/wounded';

// Whoever acts for the company is named, in the row and in what is told, while the one who plays lies senseless
// (OR-12803): a warrior at 0 of 12 had been told "You ask Colin Brook to come with you", and he "gets up against you";
// and "Tend yourself: bind the wounds" (now "Let Odile bind your wounds") was the minstrel's to do.
const cistern = `
  Place stair "the foot of the stair" is room.
  Place gallery "the gallery" is room.
  Passage on "the way on" is path between stair and gallery.
  Company party "Your company" of 3 at stair.
  Person colin "Colin Brook" at stair { Pronouns he. Peaceable. Role "a wright". }
  Initially Assert acceptsEscort(colin, party).
  Goal false.`;
const party = [{ name: 'Sabine', raceId: 'human' as const, classId: 'warrior' as const },
  { name: 'Aelric', raceId: 'human' as const, classId: 'bard' as const },
  { name: 'Odile', raceId: 'human' as const, classId: 'cleric' as const }];
const begun = async (down: string[]) => {
  const t = await Tiny.start(cistern, { party, horizon: ['care', 'people'] });
  Wounded.company(t.campaign, c => (down.includes(c.name) ? 0 : c.base.maxHp));
  return t.look();
};
const rows = (t: Tiny) => (MenuTree.question({ screen: t.screen, leaf: t.leaf }, { kind: 'place' }).place?.rows ?? [])
  .map(r => r.label);

describe('the acts of a company whose own player is down', () => {
  it('are led by the name of whoever does them, in every row but a way or a wait', async () => {
    const t = await begun(['Sabine']), said = rows(t);
    expect(said).toContain('Aelric: talk to Colin Brook');
    expect(said).toContain('To the gallery');
    expect(said.filter(r => /^(Tend yourself|Talk|Ask|Search)/.test(r))).toEqual([]);
    // Up again, nobody is named.
    expect(rows(await begun([]))).toContain('Talk to Colin Brook');
  });
  it('are tended by whoever would make the check, who need not be the first', async () => {
    const said = rows(await begun(['Sabine'])).find(r => r.includes('wounds'));
    expect(said).toBe('Let Odile bind your wounds');
    expect(rows(await begun(['Aelric'])).find(r => r.includes('wounds'))).toMatch(/^Bind Aelric's wounds/);
  });
  it('are told of them, and what is done to the player is done to "you"', async () => {
    const t = await begun(['Sabine']);
    await t.perform('bind_wounds(t__member_party_1)');
    expect(t.leaf.exchange?.said).toBe('Odile binds your wounds.');
    await t.perform('lead(t__colin)');
    const act = t.campaign.history.at(-1)!, by = Acting.did(t.campaign, act);
    expect(Hand.told(t.campaign.operator(act.action), 'Ask Colin Brook to come with you', by)).toBe('Aelric asks Colin Brook to come with you.');
    const told = t.leaf.exchange!.lines.map(l => l.text).join(' ');
    expect(told).toMatch(/Colin Brook/);
    expect(told.replace(/[‘'][^’]*[.,!?]’/g, '')).not.toMatch(/\byou\b/i);
  });
  it('say an author\'s "you" of whoever stands for the company, and leave what is spoken as it was', () => {
    const said = (t: string) => SecondPerson.other(t, 'Aelric');
    expect(said('Colin gets up against you, on one leg. ‘Don’t stop for me, if you can walk,’ says Colin.'))
      .toBe('Colin gets up against Aelric, on one leg. ‘Don’t stop for me, if you can walk,’ says Colin.');
    expect(said('You get a shoulder under Colin and lift.')).toBe('Aelric gets a shoulder under Colin and lifts.');
    expect(said('Ann lets you speak first, and looks at your boots when you come in.'))
      .toBe('Ann lets Aelric speak first, and looks at Aelric’s boots when Aelric comes in.');
  });
});

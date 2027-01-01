import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';

// What someone does is not done once they are dead: the Gaffer had come off his fleeces and stretched after his death
// (WM-01, the world forgets). What is told of their death, near them, still is. A shearing yard, its old shearer alive
// or dead by the second hour, and the flies that come to a body.
const yard = (dies: boolean) => `
  Place yard "the shearing yard" is room outdoors.
  Company party "You" of 1 at yard.
  Person gaffer "the Gaffer" at yard { Role "the old shearer". Ancestry human. Peaceable. Pronouns he. }
  Event gaffer_rises near gaffer when watch(clock) >= 3 "The Gaffer comes off his fleeces and stretches.".
  Event gaffer_flies near gaffer when dead(gaffer) and watch(clock) >= 3 "Flies have found the Gaffer.".
  ${dies ? 'Rule gaffer_dies when watch(clock) >= 1 and not dead(gaffer) { Slay gaffer. }' : ''}
  Observe y at yard when true "A shearing yard.".
  Goal false.`;
const told = async (dies: boolean) => {
  const t = await Tiny.start(yard(dies), { horizon: ['conflict', 'care'], unread: true });
  await t.perform('wait_hour');
  return (t.leaf.exchange?.lines ?? []).map(l => l.text);
};

describe('one who is dead', () => {
  it('does nothing more, and what is told of their death still is', async () => {
    expect(await told(false)).toContain('The Gaffer comes off his fleeces and stretches.');
    const dead = await told(true);
    expect(dead).not.toContain('The Gaffer comes off his fleeces and stretches.');
    expect(dead).toContain('Flies have found the Gaffer.');
  });
  // Nor is one who is dead told anything: the hobs had seen the chalice in the company's hands "and gone to tell the
  // Gaffer", the Gaffer lying dead before them (NP-19, OR-743's said vs held). Alive, he sees it himself, and says so.
  it('is not gone to and told of a thing of theirs taken', async () => {
    const den = (dies: boolean) => `
      Place den "the den" is room.
      Company party "You" of 1 at den.
      Person hobs "the hobs" at den { Role "hob sentries". Ancestry goblin. Calling thief. Level 1. Numbers 2. }
      Person gaffer "the Gaffer" at den { Role "chief of the hobs". Ancestry goblin. Calling thief. Level 3. }
      Initially Assert serves(hobs, gaffer).
      Item chalice "a stolen chalice" is jeweled_box at den.
      Initially Assert owns(gaffer, chalice).
      ${dies ? 'Rule gaffer_dies when not dead(gaffer) { Slay gaffer. }' : ''}
      Goal false.`;
    const taken = async (dies: boolean) => {
      const t = await Tiny.start(den(dies), { horizon: ['conflict', 'belongings'], unread: true });
      await t.perform('wait');
      await t.perform('take_item(t__chalice,t__member_party_1)');
      return (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
    };
    expect(await taken(false)).toContain('in your hands');
    const dead = await taken(true);
    expect(dead).toContain('You take a stolen chalice.');
    expect(dead).not.toContain('the Gaffer');
  });
});

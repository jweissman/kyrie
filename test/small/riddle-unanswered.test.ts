import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { MenuTree } from '../../src/frame/menu-tree';
import type { Frame } from '../../src/creation/protocol';
import { Tiny } from '../support/tiny';
import { KyrTemplates } from '../../src/world/kyr-template';

// The blind run at 79405209 (careful reader v3-12, P84 to P86; OR-12064): the old woman asked what mark is on the
// stones, "Say a ram's horn" was blue and "Say a spiral, winding in" gold and blue, and the player, who had never been
// there, pressed the gold and was told "Then you've seen it". No answer to a question put to the player is led by; what
// may be tried toward it (calling it to mind) is.
const woods = KyrTemplates.whole(readFileSync('data/generation/town/woods.kyrt', 'utf8')).split('\n');
const from = woods.findIndex(l => l.startsWith('  Entity {t}_rite_asks')), to = woods.findIndex(l => /^ {2}Riddle /.test(l));
const riddle = woods.slice(from, woods.indexOf('  }', to) + 1).join('\n').replaceAll('{{t}_priest}', 'Mother Ash')
  .replaceAll('{t}_', '').replaceAll('{w}_', 'barrow_').replaceAll('{site}', 'the barrow');
const world = `Place shrine "the shrine" is room. Company party "You" of 1 at shrine.
  Person priest "Mother Ash" at shrine { Role "the shrine-keeper". Ancestry human. Peaceable. Pronouns she. }
  Place wood_stones "the fallen stones" is room.
  Entity wood_stones_known: fact "the stones". Entity barrow_named: fact "the barrow". Entity wood_door: fact "a door".
  Entity wood_mark: fact "a mark". Initially Assert established(wood_stones_known).
  Initially Assert knows(party, wood_stones_known).
  ${riddle}
  Objective door when true until knows(party, wood_door) toward priest "Find what lies under the fallen stones.".`;
const gilded = (t: Tiny) => {
  const { rows, marks } = MenuTree.question({ screen: t.screen, leaf: t.leaf } as unknown as Frame,
    { kind: 'talk', with: 't__priest', page: 0, trading: false }).talk!;
  return Object.fromEntries(rows.map(r => [r.label.split(' · ')[0]!, (marks[r.id] ?? [])
    .some(l => l.witnesses.some(w => w.aspects.includes('undertaking')))]));
};
describe('a question put to the player', () => {
  it('has no answer in the aim\'s gold, and what may be tried toward it is', async () => {
    const t = await Tiny.start(world, { horizon: [], pages: true, follow: 'door', unread: true });
    await t.play('Talk to Mother Ash', 'what lies under the fallen stones');
    // All four on the one page, and what may be tried the one in gold.
    expect(gilded(t)).toEqual({ 'Say a sun, rising': false, 'Say a door, drawn shut': false, 'Say an open hand': false,
      'Think what is told of the makers\' doors': true });
    const led = t.look().glance.acts.flatMap(a => a.inside?.map(i => i.command) ?? []);
    expect(led).toEqual(['t__rite_recall']);
  });
});

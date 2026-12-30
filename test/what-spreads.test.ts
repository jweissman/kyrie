import { describe, expect, it } from 'bun:test';
import { ModuleWriter, Spreading } from 'kyr-lang';
import { SceneTold } from '../src/frame/scene-told';
import { Tiny } from './support/tiny';
import { TinyCrypt } from './support/tiny-crypt';

// What is given off in a place goes along its ways (OR-13580, DR-581): what is in the next room is heard from the one a
// player stands in, in the dark too, and a door shut keeps it in.
class Under {
  // Everything the page draws as it stands.
  static page(t: Tiny): string {
    return SceneTold.of({ screen: t.screen, leaf: t.leaf, subjects: [] }).flatMap(p => p.kind === 'setting'
      ? [...p.lines, ...p.held] : p.kind === 'happened' ? p.lines.map(l => l.text) : []).join(' ');
  }
  static async crypt(foe: string): Promise<Tiny> {
    const t = await TinyCrypt.start({ foe });
    for (const way of ['go(t__lane,t__v_green)', 'go(t__v_shrine_door,t__v_shrine)', 'go(t__v_crypt_stair,t__v_crypt)']) {
      await t.perform(way);
    }
    return t;
  }
  static async act(t: Tiny, schema: string, of: string): Promise<void> {
    await t.perform(t.campaign.offered().find(o => o.schema === schema && o.id.includes(of))!.id);
  }
  // A passage, a den off it with no other way out, and a hall; a door between the passage and the den.
  static rooms(): Promise<Tiny> {
    return Tiny.start(`
      Place hall "the hall" is room underground. Place passage "the passage" is room underground.
      Place den "the den" is room underground.
      Passage arch "the arch" is path between hall and passage.
      Passage doorway "the doorway" is path between passage and den.
      Thing leaf "the oak door" on doorway {
        State open "The oak door is open.". State shut blocking "The oak door is shut.".
        Change shutting "Shut the oak door" from open to shut. Change opening "Open the oak door" from shut to open.
      }
      Initially Assert state(leaf, open).
      Person wolves "the wolves" at den { Role "the wolves that den there". Species wolf. Numbers 2. Level 1. Temperament savage. Lair den. }
      Initially Assert gives(wolves, snd_breathing).
      Company party "You" of 1 at passage.
      Goal false.`, { horizon: ['probing', 'inhabitants', 'conflict', 'canon'], party: [{ name: 'Aud', raceId: 'human', classId: 'warrior' }] });
  }
}

describe('what is in the next room', () => {
  it('is heard from this one before it is met, light or no light, and by which way', async () => {
    const t = await Under.crypt('badger');
    expect(Under.page(t)).toContain('It is pitch dark. Without a light you can see nothing.');
    expect(Under.page(t)).toContain('From the bone-house comes a slow snoring.');
  });
  it('is heard no more once it is gone from there', async () => {
    const t = await Under.crypt('badger');
    t.campaign.commitWorld(t.world.apply([{ kind: 'retract', call: ModuleWriter.call('at', TinyCrypt.foe, 't__v_crypt_bones') }]));
    expect(Under.page(t.look())).not.toContain('snoring');
  });
});
describe('a door shut', () => {
  const breathing = 'You hear breathing in the den. It stops when you stop.';
  it('keeps in what is heard, and an open one lets it out', async () => {
    const t = await Under.rooms();
    expect(Under.page(t)).toContain(breathing);
    await Under.act(t, 'change_thing', 'shutting');
    expect(Under.page(t)).not.toContain(breathing);
    await Under.act(t, 'change_thing', 'opening');
    expect(Under.page(t)).toContain(breathing);
  });
});
// Counted, not timed: places looked out from, by every rule and line of a turn (Spreading.looked).
describe('a still turn', () => {
  it('looks out from nowhere where nothing is loose, and from few places where something is', async () => {
    const waited = async (t: Tiny) => { const was = Spreading.looked; await t.perform('wait'); return Spreading.looked - was; };
    const road = await TinyCrypt.start({ foe: 'kite' });
    expect(await waited(road)).toBe(0);
    // What the kite is heard at, asked of its next rooms.
    const crypt = await waited(await Under.crypt('kite'));
    expect(crypt).toBeGreaterThan(0);
    expect(crypt).toBeLessThanOrEqual(4);
  });
});

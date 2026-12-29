import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ModuleWriter, Spreading } from 'kyr-lang';
import { SceneTold } from '../../src/frame/scene-told';
import { KyrTemplates } from '../../src/world/kyr-template';
import { Tiny } from '../support/tiny';
import { TinyCrypt } from '../support/tiny-crypt';

// What is let loose in a place goes along its ways, and a player can plan by it (OR-13580, DR-581): what is in the next
// room is heard from the one they stand in, a door shut is felt, and what lives in a place can be smoked out of it.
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
  // The hassocks lit in the crypt, the company up in the church, the trapdoor shut on it or left open, and time gone.
  static async smoked(foe: string, shut: boolean, watches = 1): Promise<Tiny> {
    const t = await this.crypt(foe);
    await this.act(t, 'light_item', 'torch'); await this.act(t, 'burn', 'hassocks');
    await t.perform('go(t__v_crypt_stair,t__v_shrine)');
    if (shut) { await this.act(t, 'change_thing', 'lid_shut'); }
    for (let n = 0; n < watches; n++) { await t.perform('wait'); }
    return t;
  }
  static async act(t: Tiny, schema: string, of: string): Promise<void> {
    await t.perform(t.campaign.offered().find(o => o.schema === schema && o.id.includes(of))!.id);
  }
  static smoke(t: Tiny, of: string, place: string): number {
    return t.world.number(ModuleWriter.call('strongAt', `t__${of}`, 'smoke', `t__${place}`));
  }
  // A passage, a den off it with no other way out, and a hall; a door between the passage and the den.
  static rooms(door: 'open' | 'shut', more = ''): Promise<Tiny> {
    return Tiny.start(`
      Place hall "the hall" is room underground. Place passage "the passage" is room underground.
      Place den "the den" is room underground.
      Passage arch "the arch" is path between hall and passage.
      Passage doorway "the doorway" is path between passage and den.
      Thing leaf "the oak door" on doorway {
        State open "The oak door is open.". State shut blocking "The oak door is shut.".
        Change shutting "Shut the oak door" from open to shut. Change opening "Open the oak door" from shut to open.
      }
      Initially Assert state(leaf, ${door}).
      Person wolves "the wolves" at den { Role "the wolves that den there". Species wolf. Numbers 2. Level 1. Temperament savage. Lair den. }
      Initially Assert gives(wolves, snd_breathing). Initially Assert drawable(wolves).
      ${more}
      Company party "You" of 1 at passage.
      Goal false.`, { horizon: ['elements', 'conflict', 'canon'], party: [{ name: 'Aud', raceId: 'human', classId: 'warrior' }] });
  }
  static loud(t: Tiny): Promise<unknown> {
    t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: ModuleWriter.call('exposedTo', 't__passage', 'sonic') }]));
    return t.perform('wait');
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
  it('keeps in what is heard, and is felt at once', async () => {
    const t = await Under.rooms('open');
    expect(Under.page(t)).toContain(breathing);
    await Under.act(t, 'change_thing', 'shutting');
    expect(t.screen.observed.map(o => o.text)).not.toContain(breathing);
  });
  it('keeps back whoever would come to a great noise, who comes by it open', async () => {
    const came = async (door: 'open' | 'shut') => { const t = await Under.rooms(door); await Under.loud(t); return t.where('wolves'); };
    expect([await came('open'), await came('shut')]).toEqual(['t__passage', 't__den']);
  });
  it('keeps smoke out of the church, whose keeper is put out on the green by it until it clears', async () => {
    const [open, shut] = [await Under.smoked('badger', false), await Under.smoked('badger', true)];
    const church = (t: Tiny) => [Under.smoke(t, 'v_crypt_hassocks', 'v_shrine'), t.where('v_priest')];
    expect([church(open), church(shut)]).toEqual([[2, 't__v_green'], [0, 't__v_shrine']]);
    expect(Under.page(open)).toContain('Aiden goes out, coughing. ‘That trapdoor shuts, you know.’');
    for (let n = 0; n < 6; n++) { await open.perform('wait'); }
    expect(church(open)).toEqual([0, 't__v_shrine']);
  });
});
describe('smoke', () => {
  it('drives out of the bone-house what breathes there, for good, and whoever keeps the church hears the quiet', async () => {
    const t = await Under.smoked('badger', true);
    expect([t.where('v_crypt_foe'), Under.page(t).includes('Aiden listens at the trapdoor to the quiet.')]).toEqual([undefined, true]);
  });
  it('is nothing to what does not breathe', async () => {
    expect((await Under.smoked('cat', true)).where('v_crypt_foe')).toBe('t__v_crypt_bones');
  });
  it('is spent in an hour, and leaves ash', async () => {
    const t = await Under.smoked('badger', true, 7);
    expect([Under.smoke(t, 'v_crypt_hassocks', 'v_crypt'), t.world.one('state', 't__v_crypt_hassocks')]).toEqual([0, 't__ash']);
  });
  // The deep's own barricade (data/generation/deep/rooms.kyrt), burnt in a passage before a den with one way out.
  it('brings what has no other way out to whoever waits for it, and a shut door keeps it in', async () => {
    const barricade = KyrTemplates.group(KyrTemplates.parse(readFileSync('data/generation/deep/rooms.kyrt', 'utf8')), 'barricade',
      { id: 'planks', room: 'passage', label: '"a barricade"', called: 'The barricade', the: 'the barricade',
        seen: '"A barricade stands across half the passage."' }, 'spec').join('\n');
    const burnt = async (door: 'open' | 'shut') => {
      const t = await Under.rooms(door, barricade);
      await Under.act(t, 'light_item', 'torch'); await Under.act(t, 'burn', 'planks');
      expect(Under.page(t)).toContain('The barricade goes up, more smoke than flame.');
      await t.perform('wait');
      return [t.where('wolves'), t.world.test(ModuleWriter.call('awaits', 'party', 't__wolves'))];
    };
    expect([await burnt('open'), await burnt('shut')]).toEqual([['t__passage', true], ['t__den', false]]);
  });
});
// Counted, not timed: places looked out from, by every rule and line of a turn (Spreading.looked).
describe('a still turn', () => {
  it('looks out from nowhere where nothing is loose, and from few places where something is', async () => {
    const waited = async (t: Tiny) => { const was = Spreading.looked; await t.perform('wait'); return Spreading.looked - was; };
    const road = await TinyCrypt.start({ foe: 'cat' });
    expect(await waited(road)).toBe(0);
    const crypt = await waited(await Under.crypt('cat'));
    // The cat's own mew, asked of its next rooms; then the hour's smoke as well.
    expect(crypt).toBeLessThanOrEqual(4);
    expect(await waited(await Under.smoked('cat', true))).toBeLessThanOrEqual(40);
  });
});

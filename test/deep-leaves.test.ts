import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { DeepCarried } from '../src/world/deep/deep-carried';
import { DeepPurposes } from '../src/world/deep/deep-purposes';
import { DeepSites } from '../src/world/deep/deep-sites';
import { DeepTime } from '../src/world/deep/deep-time';
import { KyrTemplates } from '../src/world/kyr-template';
import { ModuleSource } from '../src/world/kyr-values';
import type { Region, Site } from '../src/world/region-writer';
import { Tiny } from './support/tiny';

// What a band of the deep leaves where it was, beaten without a killing (OR-10695; inhabitants.kyr, sheds): faced down,
// its things and not its purse; yielding, all it has and its arms; talked round, nothing of its own. Left as
// things lying in the room, told in a line, and taken by the act that takes any pile.
const carried = { id: 'gang', beyond: 'beyond', purpose: DeepPurposes.of('bone')!, key: 'leaves:3', kind: 'humanoid', depth: 1 };
const kyr = (temper: string, rest = '') => `
  Place hall "the hall" is room.
  Place den "the den" is room.
  Place beyond "beyond" is room.
  Passage arch "the arch" is doorway between hall and den taking 1 minute.
  Company party "You" of 1 at den.
  Person gang "the gang" at den { Role "two cutpurses". Ancestry human. Calling warrior. Level 1. Numbers 2.
    Temperament ${temper}. }
  Initially Assert quitsWarned(gang).
${DeepCarried.lines(carried).join('\n')}
${rest}`;
const start = (seed: string, rest?: string, level = 4) => Tiny.start(kyr('territorial', rest), { seed,
  horizon: ['inhabitants', 'belongings', 'probing'], party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', level }] });
const at = (t: Tiny, where: string) => t.world.related('at').filter(r => r.args[1] === `t__${where}`
  && r.args[0]!.startsWith('t__gang_c')).map(r => r.args[0]!).sort();
const purse = 't__gang_coins', told = 'let fall lies here';
const passed = (t: Tiny) => t.world.related('tolerates').some(r => r.args[0] === 't__gang');
// The first seed on which an act comes off.
const made = async (act: string) => {
  for (let n = 0; n < 20; n++) {
    const t = await start(`l${n}`), all = at(t, 'beyond');
    await t.perform(act);
    if (passed(t)) { return { t, all }; }
  }
  throw new Error(`${act} never came off`);
};
// Newcomers who would rather bargain, as the deep's are written (data/generation/deep/time.kyrt), come to yield.
const yielding = async (also = '') => {
  const t = await start('l0', KyrTemplates.group(DeepTime.template, 'bargain',
    { id: 'gang', label: 'the gang', beyond: 'beyond', weapon: 'a spear' }, 'deep leaves').join('\n') + also);
  await t.perform('wait');
  expect(t.world.test({ kind: 'call', name: 'yielded', args: ['t__gang', 'party'] })).toBe(true);
  return t;
};
const arms = (t: Tiny) => t.world.related('at').filter(r => r.args[1] === 't__den'
  && /^t__gang_person(_2)?__/.test(r.args[0]!));

describe('what a band of the deep leaves where it was', () => {
  it('is its things and not its purse where it is faced down, told, taken as a pile, and it goes', async () => {
    const { t, all } = await made('face_down(t__gang)');
    expect(all).toContain(purse);
    expect(all.length).toBeGreaterThan(1);
    expect(at(t, 'den')).toEqual(all.filter(x => x !== purse));
    expect(at(t, 'beyond')).toEqual([purse]);
    expect(JSON.stringify(t.leaf)).toContain(told);
    expect(t.session.campaign.available().some(c => /^take_(pile|item)\(/.test(c.id))).toBe(true);
    await t.perform('go(t__arch,t__hall)');
    expect(t.world.test({ kind: 'call', name: 'quit', args: ['t__gang'] })).toBe(true);
    expect(at(t, 'den')).toEqual(all.filter(x => x !== purse));
  }, 60000);
  it('is its things and not its purse where it is put to flight, and all it has where it is killed', async () => {
    const ends = new Set<string>(), holds = (t: Tiny, what: string) => t.world.test({ kind: 'call', name: what, args: ['t__gang'] });
    // Not l1, where the dice fell her since toughness is no armour (OR-11016): one draw in twelve.
    for (const n of [0, 2, 3, 4]) {
      const t = await start(`l${n}`, '', 8), all = at(t, 'beyond');
      await t.perform('attack(t__gang)');
      const end = holds(t, 'dead') ? 'dead' : holds(t, 'routed') ? 'routed' : 'neither';
      expect([end, JSON.stringify(t.leaf).includes(told)]).toEqual([end, end === 'routed']);
      ends.add(end);
      expect([end, at(t, 'den')]).toEqual([end, end === 'dead' ? all : end === 'routed' ? all.filter(x => x !== purse) : []]);
    }
    expect([...ends].sort()).toEqual(['dead', 'routed']);
  }, 60000);
  it('is nothing of its own where it is talked round', async () => {
    const { t, all } = await made('talk_round(t__gang)');
    expect([at(t, 'den'), at(t, 'beyond')]).toEqual([[], all]);
    expect(arms(t)).toEqual([]);
    expect(JSON.stringify(t.leaf)).not.toContain(told);
  }, 60000);
  it('is all it has, its arms and its purse, where it yields', async () => {
    const t = await yielding();
    expect(at(t, 'beyond')).toEqual([]);
    expect(at(t, 'den')).toContain(purse);
    expect(arms(t).length).toBeGreaterThan(0);
  }, 60000);
  it('leaves a recoverable battleaxe for each yielding gnoll guard', async () => {
    const bargain = KyrTemplates.group(DeepTime.template, 'bargain',
      { id: 'gang', label: 'the gang', beyond: 'beyond', weapon: 'a battleaxe' }, 'deep leaves').join('\n');
    const source = kyr('territorial', bargain).replace('Ancestry human. Calling warrior.', 'Species gnoll_guard.');
    const t = await Tiny.start(source, { seed: 'l0', horizon: ['inhabitants', 'belongings', 'probing'],
      party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', level: 4 }] });
    await t.perform('wait');
    expect(JSON.stringify(t.leaf)).toContain('lays down a battleaxe');
    const axes = arms(t).map(r => r.args[0]!).filter(id => t.world.one('itemKind', id) === 'battleaxe');
    expect(new Set(axes).size).toBe(2);
    const pile = t.session.campaign.available().find(c => c.id.startsWith('take_pile('))!;
    await t.perform(pile.id);
    for (const id of axes) { expect(t.world.one('ownedItem', id)).toBe('t__member_party_1'); }
  });
  // P137 to P141: let by, and told on the next page that "they do not wait to warn" (OR-11591).
  it('and it says why it lets the company by, and is not told after as one that falls on whoever comes', async () => {
    const said = { seen: 'gang_seen', room: 'den', gone: 'gang', id: 'gang', routed: '-', picked: '-',
      settled: 'They do not wait to warn.' };
    const t = await yielding(`\n${KyrTemplates.group(DeepTime.template, 'succession', said, 'deep leaves').join('\n')}
  Initially Assert dugIn(gang).`);
    expect(JSON.stringify(t.leaf)).toContain('eyes what you carry and lays down a spear');
    await t.perform('go(t__arch,t__hall)');
    await t.perform('go(t__arch,t__den)');
    expect(JSON.stringify(t.leaf)).not.toContain('They do not wait to warn');
  }, 60000);
  it('stays where it is as a band that has yielded goes when asked, handing over no coin', async () => {
    const t = await yielding(), left = at(t, 'den'), gold = () => t.world.number(ModuleWriter.call('quantity', 'party', 'gold'));
    const had = gold();
    await t.perform('t__gang_tells');
    expect(t.world.related('at').find(r => r.args[0] === 't__gang')?.args[1]).toBe('t__beyond');
    expect([at(t, 'den'), gold()]).toEqual([left, had]);
    expect(arms(t).length).toBeGreaterThan(0);
  }, 60000);
  it('is said of all that any band of a deep site has with it, its coin its purse but a hoard\'s', () => {
    const site: Site = { id: 'w', kind: 'deep', name: 'the old place', hours: 0 }, wrong: string[] = [];
    const values = Object.fromEntries(['w', 'name', 'old', 'oldup', 'land', 'kingdom', 'kingdomup', 'kingdomkind',
      'fallen', 'fate', 'town', 'townname', 'keeper', 'priest', 'merchant', 'holy', 'where', 'keeperat'].map(k => [k, 't']));
    let had = 0;
    for (const art of DeepPurposes.order) {
      for (let n = 0; n < 20; n++) {
        const region = { name: `home${n}`, key: `home${n}`, sites: [] } as unknown as Region;
        const text = ModuleSource.text(DeepSites.lines(region, site, { purpose: DeepPurposes.of(art)!, rivals: false,
          values: { ...values, x: '1', y: '8' } })).join('\n');
        for (const [, id, what] of text.matchAll(/^ *(?:Item|Thing) (\w+)_(carried\d+|stone\d+|coins) "[^"]*" /gm)) {
          if (!text.includes(`deepSaid(${id}, `)) { continue; }
          had++;
          const own = text.includes(`deepPurse(${id}, ${id}_${what})`), hoard = id!.endsWith('_warden');
          if (!text.includes(`deepCarried(${id}, ${id}_${what})`) || own !== (what === 'coins' && !hoard)) {
            wrong.push(`${art} ${n}: ${id}_${what}`);
          }
        }
      }
    }
    expect(wrong).toEqual([]);
    expect(had).toBeGreaterThan(300);
  }, 30000);
});

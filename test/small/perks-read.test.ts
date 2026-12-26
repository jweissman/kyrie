import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { Metamagic } from '../../src/rules/metamagic';
import { PerkForms } from '../../src/canon/perk-forms';
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { Environment } from '../../src/campaign/environment';
import type { CreatureStore } from '../../src/creature-store';
import { Tiny } from '../support/tiny';

// The perks a rule goes by (OR-11094, DR-394): the engine writes who of the company holds which (core.kyr's holdsPerk),
// and each opens an act, or changes what one comes to, that is not so without it.
const held = async (kyr: string, perks: string[], horizon: string[], more: { seed?: string; beside?: number } = {}) => {
  const t = await Tiny.start(kyr, { horizon, seed: more.seed ?? 's0', party: ['Averil', 'Tam'].slice(0, 1 + (more.beside ?? 0))
    .map(name => ({ name, raceId: 'human', classId: 'commoner' })) });
  const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
  const lease = store.acquire([t.campaign.readout.partyIds[0]!]);
  lease.creatures[0]!.traits = [...lease.creatures[0]!.traits ?? [], ...perks];
  lease.commit(lease.creatures); lease.release();
  t.campaign.refreshProjection(); CampaignTick.settle(t.campaign);
  return t.look();
};
const offered = (t: Tiny) => t.campaign.offered().map(o => o.id);
const acts = (t: Tiny) => offered(t).map(id => id.split('(')[0]!);
const rows = (t: Tiny) => new Map([...t.glance.offer!.primary, ...t.glance.offer!.rest ?? []]
  .map(o => [o.command, o.label]));
const tolerated = (t: Tiny) => t.world.test({ kind: 'call', name: 'tolerates', args: ['t__sons', 'party'] });
const told = (t: Tiny) => (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');

const pass = `
  Place yard "the yard" is room outdoors.
  Company party "You" of 1 at yard. Initially Set quantity(party, gold) to 60.
  Person sons "the footpads" at yard { Role "footpad". Ancestry human. Calling warrior. Level 1. Numbers 3. Temperament territorial. }
  Goal false.`;
const words = ['talk_round', 'face_down', 'pass_off', 'pay_way', 'dare'];
const at = (t: Tiny) => acts(t).filter(a => words.includes(a)).sort();
const inn = `
  Place inn "the inn" is room indoors.
  Company party "You" of 1 at inn. Initially Set quantity(party, gold) to 5.
  Person keeper "Branwen" at inn { Profession innkeeper. Peaceable. Offers lodging "a bed in the loft" for 4 coin. Sells lamp_oil for 3 coin from 6. }
  Goal false.`;

describe('the perks the rules read', () => {
  it('are each declared as the rules name them, and each without an effect of its own is one of them', () => {
    const dir = new URL('../../data/rules/', import.meta.url).pathname;
    const text = readdirSync(dir).filter(f => f.endsWith('.kyr')).map(f => readFileSync(dir + f, 'utf8')).join('\n');
    const named = [...text.matchAll(/Entity (\w+): perk "([^"]+)"/g)].map(m => [m[1]!, m[2]!]);
    const declared = new Map(PerkForms.declared().map(p => [p.id, p]));
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter(([id, name]) => declared.get(id!)?.name !== name)).toEqual([]);
    const read = new Set(named.map(([id]) => id!).filter(id => (text.match(new RegExp(`\\b${id}\\b`, 'g')) ?? []).length > 1));
    // The caster's feats are read at the choice of a spell in battle.
    for (const id of Metamagic.feats) {
      expect(declared.get(id)?.effects).toEqual([]);
      read.add(id);
    }
    expect([...declared.values()].filter(p => !p.effects.length && !read.has(p.id)).map(p => p.id)).toEqual([]);
  });
  it('are written of the company alone', async () => {
    const t = await held(pass, ['dares_a_bout'], ['inhabitants']);
    // Besides what each of them is at heart (Roles.perk; test/small/roles-read), drawn with them.
    const taken = t.world.related('holdsPerk').map(r => r.args).filter(([, perk]) => !perk!.startsWith('born_'));
    expect(taken).toEqual([[expect.stringContaining('party_1'), 'dares_a_bout']]);
  });
  it('Purse First: a band is paid in place of being asked, where there is the coin', async () => {
    expect(at(await held(pass, [], ['inhabitants']))).toEqual(['face_down', 'pass_off', 'talk_round']);
    const t = await held(pass, ['purse_first'], ['inhabitants']);
    expect(at(t)).toEqual(['face_down', 'pass_off', 'pay_way']);
    expect(rows(t).get('pay_way(t__sons)')).toContain('30 coin');
    await t.perform('pay_way(t__sons)');
    expect(tolerated(t)).toBe(true);
    expect(at(await held(pass.replace('to 60', 'to 20'), ['purse_first'], ['inhabitants']))).toContain('talk_round');
  });
  it('Challenge: a band is dared to a bout in place of the lie, and it ends at the first fall', async () => {
    const t = await held(pass, ['dares_a_bout'], ['inhabitants']);
    expect(at(t)).toEqual(['dare', 'face_down', 'talk_round']);
    await t.perform('dare(t__sons)');
    expect(told(t)).toContain('they take the dare');
    // Averil, no fighter, is felled by the first blow: beaten, on their feet, and let be.
    expect(told(t)).toContain('You are beaten, and yield.');
    const you = t.campaign.readout.partyIds[0];
    expect(t.campaign.readout.creatures.find(c => c.id === you)!.state.hp).toBeGreaterThan(0);
    expect(t.world.related('yields')).toEqual([]);
    expect(at(t)).toEqual([]);
    // In place of the warning for one whose lies are believed.
    expect(at(await held(pass, ['dares_a_bout', 'believed'], ['inhabitants']))).toEqual(['dare', 'pass_off', 'talk_round']);
    expect(at(await held(pass, ['dares_a_bout', 'believed', 'the_laws_voice'], ['inhabitants'])))
      .toEqual(['dare', 'face_down', 'pass_off']);
  });
  it('Word Carries: the word of a band talked round stands, where another\'s is till this hour tomorrow', async () => {
    const paid = async (perks: string[]) => (await held(pass, ['purse_first', ...perks], ['inhabitants'])).perform('pay_way(t__sons)');
    const until = (t: Tiny) => t.world.number({ kind: 'call', name: 'admittedUntil', args: ['t__sons', 'party'] });
    expect(until(await paid([]))).toBeGreaterThan(100);
    expect(until(await paid(['word_carries']))).toBe(0);
  });
  it('Asks Again: a band or a trader that has refused is asked once more, and not a third time', async () => {
    let t = await held(pass, ['asks_again'], ['inhabitants'], { seed: 's1' });
    for (let i = 2; i < 12 && tolerated(await t.perform('talk_round(t__sons)')); i++) {
      t = await held(pass, ['asks_again'], ['inhabitants'], { seed: `s${i}` });
    }
    expect(told(t)).toContain('You have not done asking.');
    expect(at(t)).toContain('talk_round');
    await t.perform('talk_round(t__sons)');
    expect(at(t)).not.toContain('talk_round');
  });
  it('Good for It: a bed is had on a word, in place of working for one, and settled there after', async () => {
    expect(acts(await held(inn, [], ['services']))).toContain('work_keep');
    const t = await held(inn, ['good_for_it'], ['services']), here = acts(t);
    expect(here).toContain('take_lodging_on_word');
    expect(here).not.toContain('work_keep');
    await t.perform(offered(t).find(id => id.startsWith('take_lodging_on_word('))!);
    expect(t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] })).toBe(5);
    expect(acts(t)).not.toContain('take_lodging_on_word');
    await t.perform(offered(t).find(id => id.startsWith('settle_bed('))!);
    expect(t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] })).toBe(1);
    expect(acts(t)).toContain('take_lodging_on_word');
  });
  it('Smooth It Over: who will not deal with the company does again, once', async () => {
    const shut = inn.replace('Goal false.', 'Initially Assert refusesService(keeper, party). Goal false.');
    expect(acts(await held(shut, [], ['services']))).not.toContain('smooth_over');
    const t = await held(shut, ['smooth_it_over'], ['services']);
    expect(acts(t)).not.toContain('take_lodging');
    await t.perform(offered(t).find(id => id.startsWith('smooth_over('))!);
    expect(acts(t)).toContain('take_lodging');
    expect(acts(t)).not.toContain('smooth_over');
  });
  it('Good Company: whoever is willing comes for nothing', async () => {
    const hired = inn.replace('Goal false.', `Person lad "Tib" at inn { Role "a porter". Ancestry human. Calling warrior. Level 1. Peaceable. }
      Initially Assert willing(lad, party). Initially Set hire(lad) to 12. Goal false.`);
    expect(acts(await held(hired, [], ['services']))).not.toContain('recruit');
    const t = await held(hired, ['good_company'], ['services']);
    await t.perform(offered(t).find(id => id.startsWith('wait'))!);
    expect(acts(t)).toContain('recruit');
  });
  it('Iron Gut: a night without sleep does not tell on them, and does on whoever is with them', async () => {
    const road = `Place moor "the moor" is wilderness. Company party "You" of 2 at moor.
      Initially Assert sleeps(party). Goal false.`;
    const awake = async (beside: number, watches: number, hungry = false) => {
      const t = await held(beside ? road : road.replace('of 2', 'of 1'), ['iron_gut'], ['needs'], { beside });
      const w = t.world.apply([{ kind: 'set', call: { kind: 'call', name: 'watch', args: ['clock'] },
        value: { kind: 'number', value: watches } }, ...['weary', ...hungry ? ['hungry'] : []]
        .map(name => ({ kind: 'assert' as const, call: { kind: 'call' as const, name, args: ['party'] } }))]);
      return Environment.weary(w, 'party', t.campaign.readout.partyIds).weary?.length ?? 0;
    };
    expect(await awake(1, 120)).toBe(1);
    expect(await awake(1, 260)).toBe(2);
    expect(await awake(1, 120, true)).toBe(2);
  });
  it('Spoken To First: a keeper comes over and says what the matter is, unasked', async () => {
    const town = inn.replace('Goal false.', `Entity keeper_word: fact "'Trade is poor,' says {?g}.".
      Initially Assert firstWord(keeper, keeper_word). Goal false.`);
    const t = await held(town, ['spoken_to_first'], ['services', 'bonds']);
    await t.perform(offered(t).find(id => id.startsWith('wait'))!);
    expect(t.world.test({ kind: 'call', name: 'toldMatter', args: ['t__keeper', 'party'] })).toBe(true);
    expect((await held(town, [], ['services', 'bonds'])).world
      .test({ kind: 'call', name: 'toldMatter', args: ['t__keeper', 'party'] })).toBe(false);
  });
});

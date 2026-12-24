import { describe, expect, it } from 'bun:test';
import { Journey } from '../src/session/journey';
import { ProvincePlay } from './support/province-play';
import type { CreatureGenerationContext } from '../src/content';

// Calling-keyed voices, wherever a module is installed
// (doc/imbar/calling-portability.md (archived: docs-prune-2026-12-28)). A module's rules name its
// own installation's `<module>__calling_cleric`; the party's `hasCalling` facts had named only the LAST installed
// module's, so `hasCalling(?m, calling_x)` fired in a one-module campaign and never in a drawn world. A member is now
// of their calling under every module's name for it (CreatureFacts.callings, a463c3f9; M19-100), and the voices the
// author had rewritten to `brings` read the calling again. Since Mission 21 a calling is canonical (calling_cleric, the
// same entity in every installation, as manners and pronouns are): no module has a copy of its own, and a member is of
// their calling once (world/construction.md §2: the copies had been T24-11's growth).
const six: CreatureGenerationContext[] = [
  { name: 'Dori', raceId: 'dwarf', classId: 'cleric', backgroundId: 'medic' },
  { name: 'Elen', raceId: 'elf', classId: 'ranger', backgroundId: 'hunter' },
  { name: 'Bran', raceId: 'human', classId: 'warrior', backgroundId: 'laborer' },
  { name: 'Nell', raceId: 'human', classId: 'thief', backgroundId: 'burglar' },
  { name: 'Tamsin', raceId: 'human', classId: 'bard', backgroundId: 'fabulist' },
  { name: 'Ivo', raceId: 'human', classId: 'mage', backgroundId: 'scholar' },
] as CreatureGenerationContext[];
// The company's first is the one who plays: "you" (OR-10936); the others by name.
const told = (j: Journey) => j.taken.map(x => `${x.page} ${x.told}`).join('\n');
const longman = 'data/campaigns/the-long-man.campaign.json', pellam = 'data/campaigns/the-liberty-of-the-ice.campaign.json';
const visit = async (j: Journey, place: string) => { j.put('party', place); await j.play('=+1'); };

describe('calling voices: the Long Man', () => {
  it('(a) fires in the shipped standalone campaign, by name', async () => {
    const j = await Journey.start(longman, 'port-a');
    await visit(j, 'longman__nave');
    expect(told(j)).toMatch(/Dori lays a hand flat on the font/);
    await visit(j, 'longman__crest');
    expect(told(j)).toMatch(/You go down on one knee by a stump/);
  }, 240000);

  it('(b) fires in a campaign whose company has other callings (two companies of three, six callings between them)', async () => {
    const first = await Journey.start(longman, 'port-b1', { party: [six[0]!, six[3]!, six[5]!] });
    for (const [place, voice] of [['nave', 'heardFont'], ['cellar', 'heardDoor'], ['sluice', 'heardWheel']] as const) {
      await visit(first, `longman__${place}`);
      expect([place, first.holds(`longman__${voice}`, 'party')]).toEqual([place, true]);
    }
    expect(told(first)).toMatch(/Nell runs a thumb round the hinge/);
    expect(told(first)).toMatch(/Ivo stands with a palm held an inch/);
    const second = await Journey.start(longman, 'port-b2', { party: [six[1]!, six[2]!, six[4]!] });
    for (const [place, voice] of [['crest', 'heardCrest'], ['taproom', 'heardOx']] as const) {
      await visit(second, `longman__${place}`);
      expect([place, second.holds(`longman__${voice}`, 'party')]).toEqual([place, true]);
    }
    expect(told(second)).toMatch(/Tamsin sits a while with an ear turned to the room/);
    // And with no cleric, nobody lays a hand on the font.
    await visit(second, 'longman__nave');
    expect(second.holds('longman__heardFont', 'party')).toBe(false);
  }, 240000);

  it('(c) fires in a drawn world, where the province is installed as plongman', async () => {
    const { s, rid } = await ProvincePlay.enter('kite', 'longman', { party: six });
    const j = Journey.of(s);
    await visit(j, `${rid}__nave`);
    expect(told(j)).toMatch(/You lay a hand flat on the font/);
    await visit(j, `${rid}__taproom`);
    expect(told(j)).toMatch(/Tamsin sits a while with an ear turned to the room/);
  }, 600000);
});

describe('calling voices: the Liberty of the Ice', () => {
  it('(a) fires in the shipped standalone campaign (a bard at the Lamb)', async () => {
    const j = await Journey.start(pellam, 'port-a');
    await visit(j, 'pellam__lamb');
    expect(told(j)).toMatch(/You sit with an ear turned to the room/);
  }, 240000);

  it('(b) fires for other callings (a mage at the Glove, a thief at the rope-walk), and not for a calling that is not there', async () => {
    const mage = await Journey.start(pellam, 'port-b1', { party: [six[5]!] });
    await visit(mage, 'pellam__freezeland');
    expect(told(mage)).toMatch(/You walk once round the foot of the mast/);
    await visit(mage, 'pellam__saffery_shop');
    expect(mage.holds('pellam__heardHatch', 'party')).toBe(false);
    const thief = await Journey.start(pellam, 'port-b2', { party: [six[3]!] });
    await visit(thief, 'pellam__saffery_shop');
    expect(told(thief)).toMatch(/You walk the length of the rope-walk/);
  }, 240000);

  it('(c) fires in a drawn world (a province, installed as ppellam)', async () => {
    const { s, rid } = await ProvincePlay.enter('rime', 'pellam', { region: { terrain: 'frost' }, party: six });
    const j = Journey.of(s);
    await visit(j, `${rid}__freezeland`);
    // (a bard brings lore too, so in a company with both it is the bard who is first to speak the mage's line)
    expect(told(j)).toMatch(/(Ivo|Tamsin) walks once round the foot of the mast/);
    await visit(j, `${rid}__lamb`);
    expect(told(j)).toMatch(/Tamsin sits with an ear turned to the room/);
  }, 600000);
});

// The mechanism, for every adventure whose rules ask `hasCalling`: standalone and in a drawn world alike, each member
// is of their calling under its one name, which every module's rules read, and no module has a copy of its own.
const standalone: [string, string][] = [
  ['the-liberty-of-the-ice', 'pellam'], ['the-grand-tour', 'sennet'], ['what-tessary-owes', 'tessary'], ['hollins', 'hollins'],
  ['half-the-hive', 'hume'], ['quittance', 'quittance'], ['a-winter-in-carth', 'gaunt'], ['the-patient-star', 'season'],
  ['low-water', 'lowwater'], ['the-house-that-grows', 'hhg'], ['parliament-of-books', 'calamy'], ['let-one-remember', 'corrow'],
  ['the-lull', 'lull'], ['hessel', 'hessel'], ['the-dorothea', 'dorothea'], ['thrume', 'thrume'], ['the-long-man', 'longman'],
  ['skeel', 'skeel'], ['the-quiet-in-the-sky', 'larum'], ['the-book-of-faces', 'ombra'],
];
describe('hasCalling, by mechanism', () => {
  for (const [file, id] of standalone) {
    it(`${file}: in its shipped campaign every member is of their calling once, under calling_*, not ${id}__calling_*`,
      async () => {
        const j = await Journey.start(`data/campaigns/${file}.campaign.json`, 'port-m');
        const facts = j.campaign.world.related('hasCalling'), members = new Set(facts.map(f => f.args[0]!));
        expect(members.size).toBeGreaterThan(0);
        expect(facts.filter(f => !/^calling_/.test(f.args[1]!))).toEqual([]);
        expect(facts.length).toBe(members.size);
        expect(j.campaign.module.entities.filter(e => e.type === 'callingkind' && e.id.startsWith(`${id}__`))).toEqual([]);
      }, 240000);
  }
  for (const [province, label] of [['longman', 'the Long Man'], ['pellam', 'the Liberty of the Ice'], ['skeel', 'Fair Weather']] as const) {
    it(`${label}: in a drawn world every member of the company is of their one calling, the province's too`, async () => {
      const { s, rid } = await ProvincePlay.enter('kite', province, province === 'pellam' ? { region: { terrain: 'frost' }, party: six } : { party: six });
      const facts = s.campaign.world.related('hasCalling').filter(f => /member_party_/.test(f.args[0]!));
      expect(new Set(facts.map(f => f.args[0])).size).toBe(6);
      expect(facts.filter(f => /^calling_/.test(f.args[1]!)).length).toBe(6);
      expect(facts.length).toBe(6);
      expect(s.campaign.module.entities.some(e => e.id === `${rid}__calling_cleric`)).toBe(false);
    }, 600000);
  }
});

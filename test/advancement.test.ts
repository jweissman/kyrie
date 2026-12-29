import { ItemCatalog } from '../src/item-catalog';
import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../src/world/world-assembler';
import { Content } from '../src/content';
import { Advancement } from '../src/rules/advancement';
import { PlaySession } from '../src/session/play-session';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { PlayerView } from '../src/presentation/player-view';
import { CreatureStore } from '../src/creature-store';
import { FieldUse } from '../src/campaign/field-use';
import { CombatProjection } from '../src/combat-projection';
import type { World } from 'kyr-lang';
import { GeneratedWorld } from './support/generated';
import { CombatChecks } from '../src/rules/combat-checks';
import { Checks } from '../src/rules/checks';
import { PartyCapabilities } from '../src/rules/party-capabilities';
import { CharacterSheets } from '../src/presentation/character-sheet';
import { Developments } from '../src/presentation/developments';
import { Played } from './support/played';

describe('advancement', () => {
  it('follows Orsino\'s experience curve and values creatures by kind and level', () => {
    expect([2, 3, 4].map(l => Advancement.threshold(l))).toEqual([1000, 3000, 6200]);
    const content = new Content('worth');
    expect(Advancement.worth(ItemCatalog.canon, content.createCreature(ItemCatalog.canon, 'w', { raceId: 'wolf' }))).toBe(150);
    expect(Advancement.worth(ItemCatalog.canon, content.createCreature(ItemCatalog.canon, 'r', { raceId: 'revenant' }))).toBe(300);
    expect(Advancement.worth(ItemCatalog.canon, content.createCreature(ItemCatalog.canon, 'h',
      { raceId: 'human', classId: 'warrior', level: 2 }))).toBe(60);
  });
  // The SRD's experience award (its DMG table, OR-8123): 300 a level of challenge for a company of the first three
  // levels, twice as much each two levels more, the company's own challenge 300 a level of theirs; shared among those
  // who stood. Half of Orsino's reward each had given about a tenth of it, and no second level came in a first hour.
  it('reckons a won fight by the SRD\'s table, from each creature\'s challenge and the company\'s level', () => {
    expect([[1, 1], [0.5, 2], [3, 3], [4, 1], [5, 3], [6, 2], [8, 1]].map(([c, l]) => Advancement.encounter(c!, l!)))
      .toEqual([300, 150, 900, 1350, 1800, 2700, 5400]);
    expect([[4, 4], [6, 4], [2, 4], [1, 12]].map(([c, l]) => Advancement.encounter(c!, l!)))
      .toEqual([1200, 2400, 600, 0]);
  });
  it('shares a won fight\'s award among those who stood', () => {
    const content = new Content('share');
    const hounds = ['h1', 'h2'].map(id => content.createCreature(ItemCatalog.canon, id, { raceId: 'bone_hound', level: 2 }));
    const company = ['a', 'b', 'c', 'd'].map(id => content.createCreature(ItemCatalog.canon, id, { raceId: 'human', classId: 'warrior' }));
    company[2]!.state.hp = 0;
    const store = new CreatureStore(ItemCatalog.canon, [...hounds, ...company]),
      world = { module: { measures: [] } } as unknown as World;
    const won = 2 * Advancement.encounter(Advancement.challenge(ItemCatalog.canon, hounds[0]!), 1);
    expect(won).toBeGreaterThan(0);
    FieldUse.award(store, ['a', 'b', 'c'], world, { opponent: 'hounds', members: ['h1', 'h2'], events: [] });
    FieldUse.award(store, ['d'], world, { opponent: 'hounds', members: ['h1', 'h2'], events: [] });
    // Humans, each a Fast Learner: a tenth more of the same share (FieldUse.learned).
    const half = Math.round(Math.floor(won / 2) * 1.1);
    expect(['a', 'b', 'c', 'd'].map(id => store.get(id).state.experience)).toEqual([half, half, 0, Math.round(won * 1.1)]);
  });
  it('a level rolls the hit die, adds Constitution, and moves a caster\'s slot table on, the same way every time', () => {
    const make = () => new Content('train').createCreature(ItemCatalog.canon, 'dori', { raceId: 'dwarf', classId: 'cleric', traits: ['vitalist'],
      spells: ['cure', 'bless', 'anoint', 'owls_wisdom', 'cure_moderate', 'cure_serious'], wisdom: 14 });
    const dori = make(), hp = dori.base.maxHp;
    dori.state.experience = 3000;
    const events = Advancement.train(dori, 'seed');
    expect(events.map(e => 'detail' in e && e.detail)).toEqual(['Pastoral care', 'level 2', 'level 3']);
    expect(dori.base.level).toBe(3);
    expect(dori.base.maxHp).toBeGreaterThan(hp + 1);
    // A level is taken at rest: every slot is ready, and the new second-level slot holds a second-level prayer.
    // One of each more for Wisdom 14, by the SRD's bonus spells (OR-1396).
    expect([dori.base.maxSlots, dori.state.slots]).toEqual([[3, 2], [3, 2]]);
    expect(dori.state.prepared).toEqual([['cure', 'bless', 'anoint'], ['owls_wisdom', 'cure_moderate']]);
    const again = make(); again.state.experience = 3000;
    Advancement.train(again, 'seed');
    expect(again.base.maxHp).toBe(dori.base.maxHp);
  });
  it('resolving a module is worth its declared experience, once; a night under a roof brings the level', async () => {
    const s = await PlaySession.start('test/fixtures/march/silkholme.campaign.json', 'advance', NodeBundleSource.shared);
    for (const c of ['go(march__causeway_path,march__causeway)', 'go(march__ridge_track,march__ridge)',
      'take_item(brood__spare_torch,march__member_party_2)', 'go(sink__sink_path,sink__lip)', 'go(sink__shaft,sink__cave)',
      'light_item(brood__spare_torch)']) {
      await Played.leg(s, c);
    }
    const burn = await Played.leg(s, 'change_thing(brood__webs_burn)');
    expect(burn.combat.filter(e => e.type === 'gain' && e.detail.startsWith('experience')).map(e => 'amount' in e && e.amount))
      .toEqual([750, 825, 750]); // the second a human, a Fast Learner: a tenth more
    // Experience changes what members may train; a save taken at once must still be consistent.
    expect(PlaySession.resume(JSON.parse(JSON.stringify(s.checkpoint()))).campaign.state.elapsed)
      .toBe(s.campaign.state.elapsed);
    const xp = () => s.campaign.state.creatures.filter(c => c.id.includes('party')).map(c => c.state.experience);
    await Played.leg(s, 'wait');
    expect(xp()).toEqual([750, 825, 750]);
  }, 120000);
});
describe('experience for a module someone else resolves', () => {
  it('is not the company\'s: a shepherd who burns out the nest while the company sleeps in town earns it nothing', async () => {
    const world = await WorldAssembler.assemble('thorn', NodeBundleSource.shared, { region: { terrain: 'mountain' } });
    const s = await PlaySession.start(world.path, 'thorn', world.source);
    const brood = world.report.placements.find(p => p.scenario === 'brood-hollow')!;
    await GeneratedWorld.hear(s, brood, world.report.placements.indexOf(brood) + 1);
    GeneratedWorld.put(s, 's1_taproom');
    // Garth goes for his fire after a second night of losing ewes; the company sleeps in town until he has.
    for (let night = 0; night < 5 && s.campaign.state.modules?.find(m => m.id === 'brood')?.outcome
      !== 'success'; night++) {
      await Played.leg(s, 'take_lodging(region__s1_innkeeper_lodging,region__s1_innkeeper)');
    }
    expect(s.campaign.state.modules?.find(m => m.id === 'brood')).toMatchObject({ outcome: 'success' });
    expect(s.campaign.state.creatures.filter(c => c.id.includes('party')).map(c => c.state.experience)).toEqual([0, 0, 0]);
  }, 60000);
});

describe('a level gained', () => {
  it('is still to be spent after a watch with something on the clock (a torch burning, a poison working)', () => {
    const elen = new Content('kept').createCreature(ItemCatalog.canon, 'elen', { raceId: 'human', classId: 'warrior' });
    elen.state.experience = 1000;
    Advancement.train(elen, 'seed');
    const back = CombatProjection.creature(CombatProjection.fighter(ItemCatalog.canon, elen, 'fighters'), elen);
    expect(back.state.advances).toEqual(elen.state.advances);
  });
  it('gives a point of any quality, a perk, and a specialist caster a spell of its tradition it can cast', () => {
    const ivo = new Content('levels').createCreature(ItemCatalog.canon, 'ivo', { raceId: 'human', classId: 'mage', traits: ['evoker'] });
    ivo.state.experience = 1000;
    Advancement.train(ivo, 'seed');
    expect([ivo.base.level, ivo.state.advances]).toEqual([2, { qualities: 1, spells: 1, perks: 1 }]);
    // An evoker knows the native cantrips. The universal mark remains available beside first-level spells.
    const offered = Advancement.learnable(ivo);
    expect(offered.length).toBeGreaterThan(0);
    expect(offered.filter(id => Content.ability(id)?.spell?.level !== 1)).toEqual(['arcane_mark']);
    expect(offered.some(id => Content.ability(id)?.spell?.level === 1)).toBeTrue();
    expect(offered.some(id => ivo.base.abilities.includes(id))).toBe(false);
    const before = ivo.base.intelligence;
    Advancement.improve(ivo, 'intelligence');
    Advancement.learn(ivo, offered[0]!);
    expect([ivo.base.intelligence, ivo.state.learnedAbilities, ivo.state.advances]).toEqual([before + 1, [offered[0]!],
      { qualities: 0, spells: 0, perks: 1 }]);
    expect(() => Advancement.improve(ivo, 'strength')).toThrow();
    // A warrior takes the point, and no spell.
    const bran = new Content('levels').createCreature(ItemCatalog.canon, 'bran', { raceId: 'human', classId: 'warrior' });
    bran.state.experience = 1000;
    Advancement.train(bran, 'seed');
    expect(bran.state.advances).toEqual({ qualities: 1, spells: 0, perks: 1 });
  });
  it('is spent from the company: after a night at the Oar, the mage raises Intelligence and learns a spell', async () => {
    const companies = (await import('../data/campaigns/companies.json')).default;
    const members = companies.companies.find(c => c.id === 'delvers')!.members;
    const s = await PlaySession.start('test/fixtures/march/serewater-march.campaign.json', 'levels', NodeBundleSource.shared,
      members);
    // As if the company had come back from Censer Hill with a thousand experience each.
    const store = (s.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire(s.campaign.state.partyIds);
    try {
      lease.creatures.forEach(c => { c.state.experience = 1000; });
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    await Played.leg(s, 'go(march__oar_door,march__taproom)');
    await Played.leg(s, 'take_lodging(march__maud_lodging,march__maud)');
    const ids = PlayerView.choices(s.campaign).map(c => c.choice.id);
    expect(ids).toContain('raise_quality(march__member_party_3,intelligence)');
    expect(ids).toContain('raise_quality(march__member_party_1,strength)');
    const lesson = ids.find(id => id.startsWith('learn_spell(march__member_party_3,'))!;
    expect(lesson).toBeDefined();
    expect(ids.some(id => id.startsWith('learn_spell(march__member_party_1,'))).toBe(false);
    const ivo = () => s.campaign.state.creatures.find(c => c.id === s.campaign.state.partyIds[2])!;
    const before = ivo().base.intelligence;
    await Played.leg(s, 'raise_quality(march__member_party_3,intelligence)');
    await Played.leg(s, lesson);
    expect(ivo().base.intelligence).toBe(before + 1);
    expect(ivo().state.learnedAbilities).toContain(lesson.slice(lesson.indexOf(',') + 1, -1));
    const after = PlayerView.choices(s.campaign).map(c => c.choice.id);
    expect(after.some(id => id.startsWith('raise_quality(march__member_party_3,'))).toBe(false);
    expect(after.some(id => id.startsWith('learn_spell('))).toBe(false);
  }, 60000);
});

describe('a feat at the fifth level', () => {
  it('is offered from the calling\'s feats, and one rules another out, as Orsino\'s are', () => {
    const w = new Content('feat').createCreature(ItemCatalog.canon, 'w', { raceId: 'human', classId: 'warrior', level: 4 });
    w.state.experience = Advancement.threshold(5);
    Advancement.train(w, 'feat');
    expect(w.state.advances?.feats).toBe(1);
    expect(Advancement.feats(w).sort()).toEqual(['barbarian', 'battle_cry', 'knight']);
    Advancement.feat(w, 'barbarian');
    expect([w.state.advances?.feats, Advancement.feats(w)]).toEqual([0, []]);
    // A barbarian is no knight: at the tenth level only the battle cry is left to take.
    expect(Advancement.offered(w)).toEqual(['battle_cry']);
    expect(w.base.abilities).toContain('reckless_attack');
    expect(() => new Content('both').createCreature(ItemCatalog.canon, 'k', { raceId: 'human', classId: 'warrior', level: 3,
      traits: ['knight', 'barbarian'] })).toThrow('rules out');
  });
  it('is taken in the field: after a night under a roof, the warrior takes up a feat', async () => {
    const companies = (await import('../data/campaigns/companies.json')).default;
    const members = companies.companies.find(c => c.id === 'delvers')!.members;
    const s = await PlaySession.start('test/fixtures/march/serewater-march.campaign.json', 'feats', NodeBundleSource.shared,
      members);
    const store = (s.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire(s.campaign.state.partyIds);
    try {
      lease.creatures.forEach(c => { c.state.experience = Advancement.threshold(5); });
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    await Played.leg(s, 'go(march__oar_door,march__taproom)');
    await Played.leg(s, 'take_lodging(march__maud_lodging,march__maud)');
    const warrior = s.campaign.state.creatures.find(c => s.campaign.state.partyIds.includes(c.id) && c.classId === 'warrior')!;
    const ref = `march__member_${warrior.id.replace(/^march__/, '')}`;
    const feats = PlayerView.choices(s.campaign).map(c => c.choice.id).filter(id => id.startsWith(`take_feat(${ref},`));
    expect(feats.sort()).toEqual([`take_feat(${ref},barbarian)`, `take_feat(${ref},battle_cry)`, `take_feat(${ref},knight)`]);
    await Played.leg(s, `take_feat(${ref},knight)`);
    expect(s.campaign.state.creatures.find(c => c.id === warrior.id)!.traits).toContain('knight');
    expect(PlayerView.choices(s.campaign).some(c => c.choice.id.startsWith(`take_feat(${ref},`))).toBe(false);
  }, 60000);
});

describe('a skill taken up with a level', () => {
  it('carries learned Concentration and Skill Focus into combat without teaching the class grants', () => {
    const catalog = ItemCatalog.canon;
    const mage = new Content('study').createCreature(catalog, 'ivo', { raceId: 'human', classId: 'mage' });
    mage.state.experience = Advancement.threshold(2);
    Advancement.train(mage, 'study');
    const roll = () => CombatChecks.made(CombatProjection.fighter(catalog, mage, 'fighters'), 'concentration',
      { die: 10, turn: 1, difficulty: 15 });
    expect(roll().trained).toBe(0);
    expect(roll().racial).toBe(2); // Arcane study applies even before training.
    Advancement.school(catalog, mage, 'concentration');
    expect(roll().trained).toBe(2);
    mage.traits = [...mage.traits ?? [], 'skill_focus_concentration'];
    expect(roll().racial).toBe(5);
    expect(roll().rolled).toBe(10 + Checks.total(catalog, mage, 'concentration'));
    const fighter = CombatProjection.fighter(catalog, mage, 'fighters');
    expect(fighter.skills).toContain('lore');
    expect(CombatProjection.creature(fighter, mage).state.skills).toEqual(['concentration']);
  });
  it('reads a skill granted by a condition only while the fighter holds it', () => {
    const actor = new Content('mist').character('commoner', 'walker', 'fighters');
    const trained = () => CombatChecks.bonus(actor, 'stealth').trained;
    expect(trained()).toBe(0);
    actor.statuses.push({ id: 'misted', remaining: 1 });
    expect(trained()).toBe(2);
    actor.statuses.pop();
    expect(trained()).toBe(0);
  });
  it('is one of the skills the calling teaches, and makes the member trained in it', () => {
    const w = new Content('skill').createCreature(ItemCatalog.canon, 'w', { raceId: 'human', classId: 'warrior' });
    expect(Advancement.teachable(ItemCatalog.canon, w)).toEqual([]);
    w.state.experience = Advancement.threshold(2);
    Advancement.train(w, 'skill');
    // A warrior already brings brawn and intimidation; of what the calling teaches, nothing it has.
    expect(Advancement.teachable(ItemCatalog.canon, w)).toEqual(['climbing', 'mending', 'woodcraft', 'digging', 'insight', 'persuasion']);
    const before = Checks.total(ItemCatalog.canon, w, 'persuasion');
    Advancement.school(ItemCatalog.canon, w, 'persuasion');
    expect([w.state.skills, w.state.advances?.qualities, PartyCapabilities.brings(ItemCatalog.canon, 'persuasion', w)])
      .toEqual([['persuasion'], 0, true]);
    // Trained: two more on every check that rests on it, so talking a band round is likelier.
    expect(Checks.total(ItemCatalog.canon, w, 'persuasion')).toBe(before + 2);
    // One development: the point or the skill, not both.
    expect(Advancement.teachable(ItemCatalog.canon, w)).toEqual([]);
    expect(() => Advancement.improve(w, 'strength')).toThrow();
  });
  it('is offered from the company after a night under a roof, as a quality is', async () => {
    const companies = (await import('../data/campaigns/companies.json')).default;
    const members = companies.companies.find(c => c.id === 'delvers')!.members;
    const s = await PlaySession.start('test/fixtures/march/serewater-march.campaign.json', 'skills', NodeBundleSource.shared,
      members);
    const store = (s.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire(s.campaign.state.partyIds);
    try {
      lease.creatures.forEach(c => { c.state.experience = 1000; });
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    await Played.leg(s, 'go(march__oar_door,march__taproom)');
    await Played.leg(s, 'take_lodging(march__maud_lodging,march__maud)');
    const ids = PlayerView.choices(s.campaign).map(c => c.choice.id);
    const lesson = 'learn_skill(march__member_party_3,concentration)';
    expect(ids).toContain(lesson);
    await Played.leg(s, lesson);
    const mage = s.campaign.state.creatures.find(c => c.id === s.campaign.state.partyIds[2])!;
    expect(CombatProjection.fighter(ItemCatalog.canon, mage, 'fighters').skills).toContain('concentration');
    const skill = ids.find(id => id.startsWith('learn_skill(march__member_party_1,'))!;
    expect(skill).toBeDefined();
    await Played.leg(s, skill);
    const first = s.campaign.state.creatures.find(c => c.id === s.campaign.state.partyIds[0])!;
    expect(first.state.skills).toEqual([skill.slice(skill.indexOf(',') + 1, -1)]);
    const after = PlayerView.choices(s.campaign).map(c => c.choice.id);
    expect(after.some(id => id.startsWith('learn_skill(march__member_party_1,')
      || id.startsWith('raise_quality(march__member_party_1,'))).toBe(false);
  }, 60000);
});

// A development is shown only where it could be taken, or with why not: the M16 play was shown "Reading the dead"
// among a cleric's skills in a world where nothing reads the dead, and could not take it, with no reason given.
describe('a development on the sheet', () => {
  it('offers only the skills the world has a use for, and says why one cannot be taken now', () => {
    const hild = new Content('dev').createCreature(ItemCatalog.canon, 'hild', { raceId: 'human', classId: 'cleric' });
    hild.state.experience = Advancement.threshold(2);
    Advancement.train(hild, 'dev');
    expect(Advancement.teachable(ItemCatalog.canon, hild)).toContain('reading_the_dead');
    const d = Developments.development(ItemCatalog.canon, hild, { ref: 'r', offered: new Set(['raise_quality(r,strength)']),
      named: new Set(['lore', 'persuasion', 'woodcraft']), why: 'Not while Hild sleeps' })!;
    expect(d.options.filter(o => o.kind === 'skill').map(o => o.id)).toEqual(['lore', 'persuasion', 'woodcraft']);
    expect(d.options.find(o => o.id === 'strength')).toMatchObject({ command: 'raise_quality(r,strength)' });
    expect(d.options.find(o => o.id === 'strength')!.why).toBeUndefined();
    expect(d.options.find(o => o.id === 'lore')!.why).toBe('Not while Hild sleeps');
  });
});

// A specialist's sheet says what it is sworn or schooled to, and so what its first spells are of: the Bushweald play
// met a cleric of the death domain, praying curses and drains, under nothing but the calling's "Prayers that heal".
describe('a specialist\'s character sheet', () => {
  it('names its domain or school, and what its first spells are of', () => {
    const aldith = new Content('sworn').createCreature(ItemCatalog.canon, 'aldith', { raceId: 'human', classId: 'cleric',
      traits: ['deathspeaker'] });
    expect(CharacterSheets.sheet(ItemCatalog.canon, aldith).specialty).toEqual({ name: 'Deathspeaker',
      about: 'You are a herald of death and the afterlife.', of: 'death', prayers: true });
    const ivo = new Content('sworn').createCreature(ItemCatalog.canon, 'ivo', { raceId: 'human', classId: 'mage', traits: ['evoker'] });
    expect(CharacterSheets.sheet(ItemCatalog.canon, ivo).specialty).toMatchObject({ name: 'Evocation Specialist', of: 'evocation', prayers: false });
    // A warrior is no specialist.
    const bran = new Content('sworn').createCreature(ItemCatalog.canon, 'bran', { raceId: 'human', classId: 'warrior' });
    expect(CharacterSheets.sheet(ItemCatalog.canon, bran).specialty).toBeUndefined();
  });
});

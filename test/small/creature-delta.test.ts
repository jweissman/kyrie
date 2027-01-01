import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Delta } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { CreatureStore } from '../../src/creature-store';
import { CreatureDelta } from '../../src/record/creature-delta';
import { EventDelta } from '../../src/record/event-delta';
import type { Creature } from '../../src/creature';
import type { Campaign } from '../../src/campaign/campaign';
import { ToldContract } from '../support/told-contract';
import { FightChange } from '../../src/fight-change';
import type { Battle } from '../../src/battle';
import type { Command } from '../../src/model';

// A creature's state in the command's delta and under a version of its own (OR-10214; asks/2026-12-18-structure.md,
// family 1): every write to a creature moves its version and no other's, and a command's delta holds what it changed
// of the creatures whose version moved, as values beside the world's (CreatureDelta), its history's text written from
// it as the world's is.
const root = join(import.meta.dir, '../..');
const den = `
  Place lane "the lane" is room outdoors.
  Place den "the den" is room outdoors.
  Passage track "the track" is path between lane and den.
  Company party "You" of 1 at lane.
  Person rats "the rats" at den { Role "rats, fat and bold". Species rat. Numbers 2. Level 1. Lair den. }
  Goal false.`;
const storeOf = (c: Campaign) => (c as unknown as { creatures: CreatureStore }).creatures;
const melee = (b: unknown): Promise<Command> => {
  const legal = (b as Battle).legalCommands();
  return Promise.resolve(legal.find(x => x.ability === 'melee') ?? legal[0]!);
};

describe('a creature\'s version', () => {
  it('moves with every write to that creature, and with no other', async () => {
    const t = await Tiny.start(den, { horizon: ['inhabitants'] }), live = storeOf(t.campaign).live;
    const [a, b] = [live[0]!, live[1]!], store = storeOf(t.campaign).held();
    const va = store.versionOf(a.id), vb = store.versionOf(b.id);
    expect(va).toBeGreaterThan(0);
    // A lease committed unchanged writes nothing.
    let lease = store.acquire([a.id, b.id]);
    lease.commit(lease.creatures); lease.release();
    expect([store.versionOf(a.id), store.versionOf(b.id)]).toEqual([va, vb]);
    // A change to one moves its version alone, to one never given before.
    lease = store.acquire([a.id, b.id]);
    const hurt = (c: Creature) => c.id === a.id ? { ...c, state: { ...c.state, hp: c.state.hp - 1 } } : c;
    lease.commit(lease.creatures.map(hurt));
    lease.release();
    expect(store.versionOf(a.id)).toBeGreaterThan(va);
    expect(store.versionOf(b.id)).toBe(vb);
    expect(store.moved(storeOf(t.campaign))).toEqual([a.id]);
    // A copy keeps its versions; one inserted has its own.
    const copy = store.held();
    expect(copy.versionOf(a.id)).toBe(store.versionOf(a.id));
    expect(copy.moved(store)).toEqual([]);
  });
  it('is moved by the store\'s one write, and every record written comes through it', () => {
    const source = readFileSync(join(root, 'src/creature-store.ts'), 'utf8');
    // The records set, and the versions given, only in write.
    const sets = source.split('\n').filter(l => /\b(?:records|stamps)\.set\(/.test(l));
    expect(sets).toHaveLength(1);
    expect(sets[0]).toContain('++CreatureStore.written');
    // Every record replaced whole (the copy and the order of with, besides the field's own) carries the versions.
    expect(source.split('\n').filter(l => /\brecords = new Map/.test(l))).toHaveLength(3);
    expect(source).toContain('next.stamps = new Map(this.stamps)');
  });
});

describe('a command\'s delta of its creatures', () => {
  it('names each fighter\'s hit points before and after a fight, in its history\'s text too', async () => {
    const t = await Tiny.start(den, { horizon: ['inhabitants'] }), c = t.campaign;
    await t.play('the den');
    const before = new Map(storeOf(c).live.map(x => [x.id, x.state.hp]));
    const done = await t.session.command({ key: 'attack(t__rats)', quiet: true, unsealed: true }, melee);
    const fighters = [...new Set(done.result.combat.flatMap(e => e.type === 'initiative' ? e.order.map(o => o.id) : []))];
    expect(fighters.length).toBeGreaterThan(1);
    const hp = CreatureDelta.hp(done.delta);
    const hurt = fighters.filter(id => storeOf(c).peek(id).state.hp !== before.get(id));
    expect(hurt.length).toBeGreaterThan(0);
    for (const id of fighters) {
      const now = storeOf(c).peek(id).state.hp;
      expect(hp.get(id)).toEqual(now === before.get(id) ? undefined : { before: before.get(id)!, after: now });
    }
    // The last blow told on each fighter left it where the delta has it.
    for (const id of hurt) {
      const last = done.result.combat.filter(e => (e.type === 'damage' || e.type === 'heal') && e.target === id).at(-1);
      expect(last && 'hp' in last ? last.hp : undefined).toBe(hp.get(id)!.after);
    }
    // The fight's record (FightChange, read live in the battle, before the command's delta is made) agrees with it.
    const record = FightChange.of(done.result.combat, fighters.map(id => ({ id, hp: storeOf(c).peek(id).state.hp })));
    for (const [id, x] of hp) { expect([record.get(id)?.before, record.get(id)?.after]).toEqual([x.before, x.after]); }
    expect(done.result.changes).toContain(`+ creatureHp(${hurt[0]}) = ${hp.get(hurt[0]!)!.after}`);
    expect(Delta.lines(done.delta)).toEqual(done.result.changes);
    // Read back from its text, a history restored has the same values.
    expect(EventDelta.of({ changes: [...done.result.changes] })).toEqual(done.delta);
  });
  it('is what the told contract holds a blow\'s line to', async () => {
    const t = await Tiny.start(den, { horizon: ['inhabitants'], unread: true });
    await t.play('the den');
    const done = await t.session.command({ key: 'attack(t__rats)', quiet: true, unsealed: true }, melee);
    expect(ToldContract.wounds(done.result)).toEqual([]);
    // A blow told otherwise than the command left its fighter: a lie, by values.
    const told = structuredClone(done.result), [id, hp] = [...CreatureDelta.hp(done.delta)]
      .find(([, x]) => x.after > 0) ?? [];
    const last = told.combat.flatMap(e => e.type === 'damage' || e.type === 'heal' ? [e] : [])
      .findLast(e => e.target === id);
    expect(last && hp).toBeTruthy();
    if (last && hp) { last.hp = hp.after + 1; }
    expect(ToldContract.wounds(told).map(b => [b.kind, b.change])).toEqual([['lie',
      `a blow told left ${id} at ${hp!.after + 1} hp; the command left them at ${hp!.after}`]]);
  });
  it('holds nothing of a creature a command did not write', async () => {
    const t = await Tiny.start(den, { horizon: ['inhabitants'], unread: true });
    await t.play('the den');
    expect(EventDelta.of(t.campaign.history.at(-1)!).changes.filter(CreatureDelta.is)).toEqual([]);
  });
  it('reads a thing carried, a thing worn, a condition and a slot by value', () => {
    const base = { id: 'w', state: { hp: 9, slots: [2, 1], conditions: [{ id: 'poisoned', remaining: 2 }],
      inventory: [{ id: 'i1', definition: 'dagger', equipped: true }] } } as unknown as Creature;
    const after = { id: 'w', state: { hp: 9, slots: [1, 1], conditions: [{ id: 'blessed', remaining: 3 }],
      inventory: [{ id: 'i1', definition: 'dagger' }, { id: 'i2', definition: 'rope' }] } } as unknown as Creature;
    expect(CreatureDelta.of(base, after).map(x => Delta.line(x))).toEqual([
      '- creatureSlots(w, 1) = 2', '+ creatureSlots(w, 1) = 1',
      '- creatureCondition(w, poisoned)', '+ creatureCondition(w, blessed)',
      '+ creatureCarries(w, i2, rope)', '- creatureWears(w, i1)']);
  });
  // OR-10221: the rest of a creature's state, its experience, mana, coin and uses a day, as measures beside its hit
  // points, so that what reads the body (BodyConsequences: a level earned) reads it from the delta.
  it('reads experience, mana, coin and each use a day by value', () => {
    const body = (state: object) => ({ id: 'w', state: { hp: 9, conditions: [], ...state } }) as unknown as Creature;
    const before = body({ experience: 10, mana: 3, gold: 5, daily: { cast: 1, used: { roar: 2 } } });
    const after = body({ experience: 30, mana: 1, gold: 5, daily: { cast: 1, used: { breath: 1 } } });
    expect(CreatureDelta.of(before, after).map(x => Delta.line(x))).toEqual([
      '- creatureXp(w) = 10', '+ creatureXp(w) = 30', '- creatureMana(w) = 3', '+ creatureMana(w) = 1',
      '- creatureUses(w, roar) = 2', '+ creatureUses(w, roar) = 0',
      '- creatureUses(w, breath) = 0', '+ creatureUses(w, breath) = 1']);
    expect(CreatureDelta.of(after, body({ experience: 30, mana: 1, gold: 12 })).map(x => Delta.line(x))).toEqual([
      '- creatureGold(w) = 5', '+ creatureGold(w) = 12', '- creatureUses(w, cast) = 1', '+ creatureUses(w, cast) = 0',
      '- creatureUses(w, breath) = 1', '+ creatureUses(w, breath) = 0']);
    expect(CreatureDelta.moved(Delta.made(CreatureDelta.of(before, after)), 'creatureXp'))
      .toEqual(new Map([['w', { before: 10, after: 30 }]]));
  });
  it('is named apart from every relation and measure a module declares', () => {
    const names = new RegExp(`\\b(?:${CreatureDelta.names.join('|')})\\b`);
    const found = [...new Bun.Glob('data/**/*.kyr').scanSync(root)]
      .filter(f => names.test(readFileSync(join(root, f), 'utf8')));
    expect(found).toEqual([]);
    expect(CreatureStore.name).toBe('CreatureStore');
  });
});

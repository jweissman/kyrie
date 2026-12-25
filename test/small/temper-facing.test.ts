import { describe, expect, it } from 'bun:test';
import { ModuleWriter, WorldReads, type Change, type Predicate, type World, type WorldRule } from 'kyr-lang';
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { Tiny } from '../support/tiny';

// The rules a temperament meets the company by (data/rules/inhabitants.kyr) bind whom they ask of from those standing
// where a company does (facing(?g)), or next door to it in wait (waylaying(?g)), before asking their temperament:
// asked from the temperaments, each had gone through every one in the country whenever faced() held, all 143 facts
// for temper_warns (OR-9140). Each fires for whom it fired for before, in the same order: here against its condition
// without facing(?g), in a few states of a room held by bands of several temperaments with more of them elsewhere;
// scripts/performance/asks-oracle.ts held the golden walk's record, the lazy placements' and five lives led by the
// page byte for byte.
const world = `
  Place yard "the yard" is room underground.
  Place hall "the hall" is room underground.
  Place den "the den" is room underground.
  Passage arch "the arch" is passage between yard and hall.
  Passage crawl "the crawl" is passage between hall and den.
  Person rats "the rats" at hall { Role "what lives here". Species rat. Numbers 2. Level 1. Temperament savage. }
  Person more_rats "the other rats" at hall { Role "what came after". Species rat. Numbers 2. Level 1. Temperament savage. }
  Person waiter "the one in wait" at hall { Role "what waits". Species rat. Numbers 1. Level 1. Temperament ambush. }
  Person sentry "the sentry" at hall { Role "a sentry". Ancestry human. Calling warrior. Temperament territorial. }
  Person hound "the hound" at hall { Role "a hound". Species dog. Numbers 1. Level 1. Temperament tame. }
  Person far_rats "the far rats" at den { Role "what lives there". Species rat. Numbers 2. Level 1. Temperament savage. }
  Person far_sentry "the far sentry" at den { Role "a sentry". Ancestry human. Calling warrior. Temperament proud. }
  Company party "You" of 1 at yard.
  Goal false.`;
const call = ModuleWriter.call;
// A condition without facing(?g), nor whether any of its temper is there (facesOf), as each rule was asked before.
const who: Record<string, string> = { faced: 'facing', facesOf: 'facing', waylaid: 'waylaying', implored: 'imploring' };
const binds = (p: Predicate) => p.kind === 'call' && (p.name === 'facesOf' || Object.values(who).includes(p.name));
const without = (p: Predicate): Predicate => p.kind !== 'and' ? p
  : binds(p.left) ? without(p.right) : binds(p.right) ? without(p.left)
      : { ...p, left: without(p.left), right: without(p.right) };
const conjuncts = (p: Predicate): Predicate[] => p.kind === 'and' ? [...conjuncts(p.left), ...conjuncts(p.right)] : [p];
const found = (rule: WorldRule, w: World) => (CampaignTick as unknown as {
  found(r: WorldRule, w: World): [Change[], Record<string, string>][] }).found(rule, w).map(([, b]) => b);

describe('a temperament\'s rules asked of whom the company faces (OR-9140)', () => {
  it('bind ?g from those standing with a company before asking a temperament, and fire as before', async () => {
    const t = await Tiny.start(world, { horizon: ['inhabitants', 'canon'],
      party: [{ name: 'Odile', raceId: 'human', classId: 'warrior' }] });
    const rules = (t.world.module.rules ?? []).filter(r => conjuncts(r.when).some(p => p.kind === 'call'
      && who[p.name] !== undefined && (!p.args.length || p.name === 'facesOf')));
    expect(rules.length).toBeGreaterThanOrEqual(9);
    for (const rule of rules) {
      const said = conjuncts(rule.when).map(p => p.kind === 'call' ? `${p.name}(${p.args.join(', ')})` : p.kind);
      expect({ rule: rule.id, first: said.slice(0, 2) }).toEqual({ rule: rule.id,
        first: [said[0]!, `${who[said[0]!.replace(/\(.*\)/, '')]}(?g)`] });
    }
    const party = t.world.related('company')[0]!.args[0]!;
    const placed = (w: World, who: string, where: string) => w.apply([{ kind: 'retract', call: call('at', who,
      w.one('at', who)!) }, { kind: 'assert', call: call('at', who, where) }]);
    const id = (name: string) => t.world.module.entities.find(e => e.id.endsWith(`__${name}`) || e.id === name)!.id;
    const inHall = placed(t.world, party, id('hall')), inDen = placed(t.world, party, id('den'));
    const routed = inHall.apply([{ kind: 'assert', call: call('routed', id('rats')) }]);
    let fired = 0;
    for (const w of [t.world, inHall, inDen, routed]) {
      for (const rule of rules) {
        const now = found(rule, w), was = found({ ...rule, when: without(rule.when) }, w);
        expect({ rule: rule.id, now }).toEqual({ rule: rule.id, now: was });
        fired += now.length;
      }
    }
    expect(fired).toBeGreaterThan(0);
  }, 30000);
});

// A band that begs (temper_yields), asked of who stands where the company does (OR-10286): the condition had asked
// which bargaining bands of the whole country are outmatched, and by any group in it, before it said the company, so
// that each step set every such band against every member of every group.
const band = (id: string, at: string) => `
  Person ${id} "the ${id}" at ${at} { Role "two cutpurses". Ancestry human. Calling thief. Level 1. Numbers 2.
    Temperament territorial. }
  Initially Assert bargains(${id}). Initially Assert plea(${id}, no_fight).`;
const begging = (far: number) => `
  Place yard "the yard" is room.
  Place hall "the hall" is room.
  Place den "the den" is room.
  Passage arch "the arch" is doorway between yard and hall taking 1 minute.
  Passage crawl "the crawl" is doorway between hall and den taking 1 minute.
  Entity no_fight: fact "'No fight,' says one of them. 'You pass.'".
  ${band('gang', 'den')}${Array.from({ length: far }, (_, i) => band(`far_${i}`, 'den')).join('')}
  Person crew "the crew" at den { Role "a crew". Ancestry human. Calling thief. Level 1. Numbers 2. Temperament tame. }
  Initially Assert plea(crew, no_fight).
  Relation comeIn(group). Initially Assert restful(hall). Initially Set quantity(party, rations) to 5.
  Rule gang_comes when watch(clock) >= 4 and not comeIn(gang) { Assert comeIn(gang). Assert at(gang, hall). }
  Rule crew_comes when watch(clock) >= 9 and not comeIn(crew) { Assert comeIn(crew). Assert at(crew, hall). }
  Rule crew_breaks when watch(clock) >= 14 and not yielded(crew, party) { Assert routed(crew). }
  Company party "You" of 1 at yard.
  Goal false.`;
const started = (far: number) => Tiny.start(begging(far), { horizon: ['inhabitants', 'care', 'canon'], seed: 'b1',
  party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', level: 3 }] });
const yields = (w: World) => w.module.rules!.find(r => r.id === 'temper_yields')!;
// Its condition as it was asked before: whom it is of last.
const before = (rule: WorldRule): Predicate => {
  const all = conjuncts(rule.when), named = (p: Predicate, ...names: string[]) => p.kind === 'call' && names.includes(p.name);
  const either = all.find(p => p.kind === 'or')!, rest = all.filter(p => p !== either);
  return [either, ...rest.filter(p => !named(p, 'implored', 'imploring'))].reduce((left, right) => ({ kind: 'and', left, right }));
};
const read = (when: Predicate, w: World) => {
  const { reads, picks } = WorldReads.apart(() => [...w.solve(when, {})]);
  return (reads ?? []).reduce((n, name) => n + (picks?.get(name)?.size ?? 1), 0);
};
describe('a band that begs, asked of who stands where the company does (OR-10286)', () => {
  it('reads no more as the country\'s bargaining bands grow, where it had read each of them', async () => {
    const [few, many] = [(await started(1)).world, (await started(8)).world];
    const of = (w: World) => ({ now: read(yields(w).when, w), was: read(before(yields(w)), w) });
    expect(of(many).now).toBe(of(few).now);
    expect(of(many).was).toBeGreaterThan(of(few).was);
  }, 30000);
  // Every watch of four rests that bands break, and of the way to them, as the game plays them, and as they were with
  // every rule asked afresh in every pass and this one asked as it was before: the world at every watch, what fired,
  // and each command's record. One band comes in where no one stood; the other
  // breaks where it stands, with no one moving.
  it('yields in the same watch, and breaks a rest with the same words, as every rule asked afresh', async () => {
    const played = async (afresh: boolean) => {
      const t = await started(2), out: string[] = [], rule = yields(t.world), when = rule.when;
      CampaignTick.afresh = afresh; if (afresh) { rule.when = before(rule); }
      CampaignTick.witness = (rule, changes) => { out.push(`${rule}: ${changes.join(' ')}`); };
      CampaignTick.ruled = w => { out.push(w.describe().join(' ')); };
      try {
        for (const c of ['go(t__arch,t__hall)', ...Array<string>(4).fill('rest(party,t__hall)')]) {
          await t.perform(c); out.push(JSON.stringify(t.campaign.history.at(-1)));
        }
      } finally {
        rule.when = when;
        CampaignTick.afresh = false; CampaignTick.witness = undefined; CampaignTick.ruled = undefined;
      }
      return { out, yielded: t.world.related('yielded').map(r => r.args[0]),
        told: t.campaign.history.map(h => h.response) };
    };
    const kept = await played(false), fresh = await played(true);
    expect(kept.out).toEqual(fresh.out);
    expect(kept.yielded).toEqual(['t__gang', 't__crew']);
    const plea = 'Your rest is broken. \'No fight,\' says one of them. \'You pass.\'';
    expect(kept.told).toEqual([undefined, 'Your rest is broken. The gang comes where you are.', plea,
      'Your rest is broken. The crew comes where you are.', plea]);
  }, 30000);
});

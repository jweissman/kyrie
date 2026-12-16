import { describe, expect, it } from 'bun:test';
import { ModuleWriter, type Change, type Predicate, type World, type WorldRule } from 'kyr-lang';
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
  Place yard "the yard" is room at 0, 0 underground.
  Place hall "the hall" is room at 1, 0 underground.
  Place den "the den" is room at 2, 0 underground.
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
// A condition without facing(?g), as each rule was asked before.
const who: Record<string, string> = { faced: 'facing', waylaid: 'waylaying' };
const binds = (p: Predicate) => p.kind === 'call' && Object.values(who).includes(p.name);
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
      && who[p.name] !== undefined && !p.args.length));
    expect(rules.length).toBeGreaterThanOrEqual(9);
    for (const rule of rules) {
      const said = conjuncts(rule.when).map(p => p.kind === 'call' ? `${p.name}(${p.args.join(', ')})` : p.kind);
      expect({ rule: rule.id, first: said.slice(0, 2) }).toEqual({ rule: rule.id,
        first: [said[0]!, `${who[said[0]!.replace('()', '')]}(?g)`] });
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

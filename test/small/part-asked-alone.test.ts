import { describe, expect, it } from 'bun:test';
import { ModuleWriter, type Predicate } from 'kyr-lang';
import { Tiny } from '../support/tiny';
import { ProcessAnswers } from '../../src/process/process-answers';

// A part of a condition asked by itself may compare somebody with one that only another part names: a beast that is
// not the company standing before it (Strength's card, data/rules/arcana.kyr). The world refuses to compare nobody,
// and a thief's eighty-second page, at a toll bridge, could not be drawn (OR-11771).
const start = () => Tiny.start(`Place ledge "the ledge" is room outdoors.
  Company party "You" of 1 at ledge.
  Person bats "the bats" at ledge { Role "bats". Species rat. Level 1. Numbers 2. Temperament savage. }
  Relation hushed(place). Relation still(place).
  Rule hush when still(?p) and company(?c) and at(?c, ?p) and at(?b, ?p) and able(?b)
    and (distinct(?b, ?c) and not tolerates(?b, ?c)) { Assert hushed(?p). }
  Objective quiet when not hushed(ledge) "The bats have the ledge.".
  Objective away when not still(ledge) "The ledge is never still.".
  Goal false.`, { horizon: ['inhabitants', 'conflict'] });
const both = (left: Predicate, right: Predicate): Predicate => ({ kind: 'and', left, right });
const call = (name: string, ...args: string[]) => ModuleWriter.call(name, ...args);

describe('a part of a condition asked by itself', () => {
  it('stops no page where an aim held waits on it', async () => {
    const t = (await start()).follow('away');
    expect(t.glance.acts.map(a => a.label)).toContain('Attack the bats');
  }, 20_000);
  it('leaves out a comparison with somebody it does not name, and makes one with somebody it does', async () => {
    const { campaign } = await start(), at = { module: campaign.module, world: campaign.world };
    const answers = (part: Predicate) => !!ProcessAnswers.of(at, { ...call('able', '?b'), rest: [part] }, call('able', 't__bats'));
    const other = (who: string) => call('distinct', '?b', who), unbidden: Predicate = { kind: 'not',
      value: call('tolerates', '?b', '?c') };
    expect(answers(both(other('?c'), unbidden))).toBe(true);
    expect(answers({ kind: 'not', value: other('?c') })).toBe(true);
    expect(answers({ kind: 'or', left: call('tolerates', '?b', 'party'), right: other('?c') })).toBe(true);
    expect(answers(both(call('memberOf', '?m', 'party'), other('?m')))).toBe(true);
    expect(answers(both(other('?m'), call('memberOf', '?m', 'party')))).toBe(true);
    expect(answers(both(other('?g'), call('at', '?g', 'ledge_beyond')))).toBe(false);
    expect(answers(both(call('at', '?b', '?p'), other('party')))).toBe(true);
    expect(answers(both(call('at', '?b', '?p'), other('t__bats')))).toBe(false);
  }, 20_000);
});

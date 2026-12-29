import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ModuleParser, type Change, type Module } from 'kyr-lang';
import { ConsequencePolicy } from '../../src/campaign/consequence-policy';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { StandardRules } from '../../src/campaign/standard-rules';

// Every relation the kernel can change in play has its class before it ships (OR-9518): the cheap rung under the
// continuity census, which found `proficient` (belongings.kyr, written by the engine's projection since OR-9360)
// unclassified only after walking three lives for minutes, its 21 breaches holding the experience gate red. Read
// statically, from the modules StandardRules installs and what writes them:
// - the engine's projection (CreatureFacts.written), which no authored words witness;
// - a kernel act, witnessed only where it says words for that outcome (ConsequencePolicy.authored: act:<id>);
// - a kernel rule, witnessed only where it says words (rule:<id>, or elsewhere:<rule> where it is a place's).
// A write of none of those witnesses is classified only by ConsequencePolicy itself (its kernel table, or a change the
// engine's own consequences tell: asked of ConsequencePolicy.witnessed with none authored, never a list kept here) or
// by its schema's `private`. The relations unclassified on 21 December are a ratchet that only falls (latent:
// OR-9563): each classified comes off it, and a new one fails at once, named with where it is declared and who
// writes it.
const root = join(import.meta.dir, '../..');
interface Kernel { declared: Map<string, string>; kept: Set<string>; writers: Map<string, string[]> }
const write = (k: Kernel, name: string, by: string) => {
  const list = k.writers.get(name) ?? []; list.push(by); k.writers.set(name, list);
};
// An act's writes its words do not witness: a success with no report nor telling, a failure with no otherwise.
const unsaid = (m: Module, file: string, k: Kernel) => {
  for (const a of m.actions) {
    const says = (failed: boolean) => (failed ? a.otherwise : a.report) || a.told?.some(t => !t.failed === !failed);
    const out: Change[] = [...says(false) ? [] : a.success, ...says(true) ? [] : a.failure];
    for (const c of out) { write(k, c.call.name, `act ${a.id} (${file})`); }
  }
  for (const r of (m.rules ?? []).filter(x => !x.say)) {
    for (const c of r.effects) { write(k, c.call.name, `rule ${r.id} (${file})`); }
  }
};
const kernel = (): Kernel => {
  const k: Kernel = { declared: new Map(), kept: new Set(), writers: new Map() };
  for (const name of StandardRules.names) {
    const file = `data/rules/${name}.kyr`, m = ModuleParser.parse(readFileSync(join(root, file), 'utf8'));
    for (const s of [...m.relations, ...m.measures]) {
      if (!k.declared.has(s.name)) { k.declared.set(s.name, file); }
      if (s.private) { k.kept.add(s.name); }
    }
    unsaid(m, file, k);
  }
  for (const name of CreatureFacts.written) { write(k, name, 'the engine\'s projection (CreatureFacts.written)'); }
  return k;
};
const classified = (name: string, k: Kernel) => k.kept.has(name)
  || ConsequencePolicy.witnessed(`+ ${name}(one, other)`, [], 'party') !== undefined;
// Unclassified on 21 December: each a write no words witness, of a relation ConsequencePolicy has no class for
// (OR-9563). 60 then; 45 on 22 December, the fifteen plain bookkeeping classed silent (a held card's dues, a
// haggle's marks, marks taken off once done, the ways a thing can be tried); and on the 29th an element let loose,
// which the gold's walk met.
const latent: readonly string[] = ['admits', 'assails', 'assumesFalse', 'believes', 'calledIn', 'cameHome',
  'cardGiven', 'cardWithheld', 'companion', 'company', 'conviction', 'deceived', 'dismissed', 'doubts', 'earned',
  'following', 'granted', 'heeded', 'hermitSees', 'holds', 'honored', 'hostile',
  'hushed', 'levelDrained', 'levelOf', 'petted', 'reasoned', 'refusesService', 'renounced', 'scorns',
  'seenThrough', 'setIn', 'slain', 'slotted', 'spares', 'swayedBy', 'tierGiven', 'travelling', 'unseen', 'vacant',
  'wearing'];
describe('every relation the kernel changes in play is classified (OR-9518)', () => {
  const k = kernel();
  const open = [...k.writers.keys()].filter(n => k.declared.has(n) && !classified(n, k)).sort();
  it('has its class: in ConsequencePolicy, told by the engine, or private in its schema', () => {
    const fresh = open.filter(n => !latent.includes(n))
      .map(n => `${n} (${k.declared.get(n)}), written by ${k.writers.get(n)!.join(', ')}`);
    expect(fresh, `unclassified: ConsequencePolicy (src/campaign/consequence-policy.ts) gives these no class, `
      + `and no words witness their writes; class each, or declare it private in its schema`).toEqual([]);
  });
  it('holds the latent ratchet falling: each classified since comes off it', () => {
    expect(latent.filter(n => !open.includes(n)), 'classified now: take these off the latent list').toEqual([]);
  });
  it('classes word put about, which only an author\'s rule writes, as silent: it is told when someone has heard it', () => {
    // Found by the gold's walk (the continuity census), once it led by way of a theft set right in the first town.
    expect(['noised', 'ownWords'].map(n => [k.declared.get(n), k.writers.has(n),
      ConsequencePolicy.witnessed(`+ ${n}(one, other)`, [], 'party')?.class]))
      .toEqual([['data/rules/discovery.kyr', false, 'silent'], ['data/rules/discovery.kyr', false, 'silent']]);
  });
  it('reads proficient as the engine writes it, classified by the kernel\'s table', () => {
    expect(k.writers.get('proficient')).toContain('the engine\'s projection (CreatureFacts.written)');
    expect([k.declared.get('proficient'), classified('proficient', k)]).toEqual(['data/rules/belongings.kyr', true]);
  });
});

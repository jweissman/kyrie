import { describe, expect, it } from 'bun:test';
import type { Module } from 'kyr-lang';
import { CountryCache, type CountryStore } from '../../src/campaign/country-cache';
import { JoinedCheck } from '../../src/campaign/joined-check';
import { ModuleBundle } from '../../src/campaign/module-bundle';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { Content } from '../../src/content';
import { PlaySession } from '../../src/session/play-session';

// A country kept checked (CountryCache, OR-7850) is taken up checked: what joins it after (who comes) is checked for
// what it adds, not the whole world again, and refused as the whole check refuses it. One kept without saying so (a
// store written before) is checked whole. The fells kept, and the outlaws' hold and folk joined as who comes (the
// fragment of test/small/joined-check). What joins is set among what was checked (a part's declarations beside its
// host's), and checked for itself there too.
const source = NodeBundleSource.shared, fixture = 'test/fixtures/fells/campaign.json', key = 'country-checked';
class Kept implements CountryStore {
  readonly content = 'country-checked'; readonly files = new Map<string, string>();
  read(k: string) { return Promise.resolve(this.files.get(k)); }
  write(k: string, text: string) { this.files.set(k, text); return Promise.resolve(); }
}
async function taken(checked: boolean) {
  const fells = await PlaySession.start(fixture, 'country-checked', source), store = new Kept();
  const keeping = new CountryCache(store);
  keeping.keep(key, fells.campaign); await keeping.written();
  if (!checked) {
    for (const [k, text] of store.files) {
      store.files.set(k, JSON.stringify({ ...JSON.parse(text) as object, checked: undefined }));
    }
  }
  const c = (await new CountryCache(store).take(key, () => Promise.resolve([])))!.campaign;
  const outlaws = await ModuleBundle.campaign('test/fixtures/fells/outlaws.campaign.json', source,
    Content.vocabulary(), 'country-checked');
  const before = { ...JoinedCheck.counts };
  await c.install(outlaws.modules.find(m => m.id === 'fellHold')!, source, false, false);
  await c.install(outlaws.modules.find(m => m.id === 'fellFolk')!, source);
  return { c, whole: JoinedCheck.counts.whole - before.whole, joined: JoinedCheck.counts.joined - before.joined };
}
const said = (f: () => void) => { try { f(); return 'passed'; } catch (e) { return (e as Error).message; } };
// What the check of a module joined to `base` says, and what the whole check says of it.
function both(base: Module, joined: Module, world: Parameters<typeof JoinedCheck.check>[1]) {
  JoinedCheck.joined(joined, base);
  return { joined: said(() => JoinedCheck.check(joined, world)), whole: said(() => JoinedCheck.whole(joined, world)) };
}
describe('a country kept checked', () => {
  it('is taken up checked: who comes is checked for what it adds, and refused as the whole check refuses', async () => {
    const { c, whole, joined } = await taken(true);
    expect({ whole, joined }).toEqual({ whole: 0, joined: 1 });
    expect(said(() => JoinedCheck.whole(c.module, c.world))).toBe('passed');
    const m = c.module, rule = m.rules!.at(-1)!;
    const unsound = { ...m, rules: [...m.rules!, { ...rule, id: 'country_checked_unsound',
      when: { kind: 'call' as const, name: 'countryCheckedNoSuchRelation', args: ['party'] } }] };
    const refused = both(m, unsound, c.world);
    expect(refused.joined).toContain('countryCheckedNoSuchRelation');
    expect(refused.joined).toBe(refused.whole);
    expect(both(m, { ...m, rules: [...m.rules!, { ...rule, id: 'country_checked_sound' }] }, c.world))
      .toEqual({ joined: 'passed', whole: 'passed' });
  }, 9000);
  it('checks what joined among what was checked as the whole check does, and an entity given again as it is', async () => {
    const { c } = await taken(true), m = c.module, rule = m.rules!.at(-1)!, half = Math.floor(m.rules!.length / 2);
    const among = (r: typeof rule) => [...m.rules!.slice(0, half), r, ...m.rules!.slice(half)];
    const unsound = { ...m, rules: among({ ...rule, id: 'country_checked_among',
      when: { kind: 'call' as const, name: 'countryCheckedAmong', args: ['party'] } }) };
    const refused = both(m, unsound, c.world);
    expect(refused.joined).toContain('countryCheckedAmong');
    expect(refused.joined).toBe(refused.whole);
    const sound = { ...m, rules: among({ ...rule, id: 'country_checked_among_sound' }) };
    expect(both(m, sound, c.world)).toEqual({ joined: 'passed', whole: 'passed' });
    const e = m.entities[0]!, again = { ...m, entities: [{ ...e }, ...m.entities.slice(1)] };
    expect(both(m, again, c.world)).toEqual({ joined: 'passed', whole: 'passed' });
    const before = JoinedCheck.counts.whole;
    const other = { ...m, entities: [{ ...e, type: `${e.type}_other` }, ...m.entities.slice(1)] };
    said(() => { JoinedCheck.joined(other, m); JoinedCheck.check(other, c.world); });
    expect(JoinedCheck.counts.whole).toBe(before + 1);
  }, 9000);
  it('kept without saying it was checked, is checked whole', async () => {
    expect((({ whole, joined }) => ({ whole, joined }))(await taken(false))).toEqual({ whole: 1, joined: 0 });
  }, 9000);
});

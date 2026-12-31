import { describe, expect, it } from 'bun:test';
import { AwaitedStagings } from '../src/campaign/awaited-stagings';
import { Bricks } from '../src/campaign/bricks';
import { NodeBundleSource } from '../src/campaign/node-bundle-source';
import { OverlayBundleSource } from '../src/campaign/overlay-bundle-source';
import { ScenarioValues, type ScenarioValue } from '../src/campaign/scenario-values';
import { StagedSituations } from '../src/campaign/staged-situations';
import { TableDraws } from '../src/campaign/table-draws';
import { WhyDraw } from '../src/cli/why-draw';
import { Tiny } from './support/tiny';

// A situation drawn from a table as it comes in (Stage … of any situation on grave at vault when …; OR-13789, OR-13790,
// DR-628): a value until then, which a tool reads with nothing of it in the world; then all there, and nothing of the
// others. On the kernel, with a table of its own laid over the library's: a ghost who generates its name, a bell that
// carries on a promise somebody has not kept, a lamp and a well that want nothing, and a mill that stands by water.
const party = { party: { type: 'group' }, home: { type: 'place' } };
class Vault {
  static readonly stories: Record<string, { kyr: string; manifest?: object; files?: Record<string, object> }> = {
    ghost: { kyr: 'Person shade "the shade" at home { Role "one of the dead". Peaceable. Pronouns he. } '
      + 'Entity ring: thing "{shade}\'s ring". Entity owned: fact "The ring was {shade}\'s.".',
    manifest: { generation: { type: 'ghost', tables: 'tables.json', templates: 'templates.json' } },
    files: { 'tables.json': { shades: { discriminator: 'of', groups: { all: ['Osric', 'Maud', 'Piers', 'Avice', 'Hew'] } } },
      'templates.json': { ghost: { __no_id: true, name: 'a ghost', creatures: [], actors: { order: [] }, initial: [],
        outcomes: [], casting: '=gen(ghost_casting)' }, ghost_casting: { __no_id: true, shade: '=gen(ghost_shade)' },
      ghost_shade: { __no_id: true, '>name': '=lookup(shades, \'all\')', '>raceId': 'human' } } } },
    bell: { kyr: 'Entity word: fact "a promise". Entity owed: group "whoever is owed". Entity clapper: thing "{owed}\'s bell".',
      manifest: { carries: 'word', imports: ['party', 'home', 'word', 'owed'], roles: { ...party,
        word: { type: 'fact', conditions: ['stillOwed(word)'] }, owed: { type: 'group', conditions: ['doneTo(word, owed)'] } },
      rules: ['core', 'bonds'] } },
    lamp: { kyr: 'Entity glass: thing "a lamp".' }, well: { kyr: 'Entity rope: thing "a rope".' },
    mill: { kyr: 'Entity wheel: thing "a wheel".' }, tomb: { kyr: 'Entity lid: thing "a lid".' },
  };
  static readonly rows: object[] = [...['ghost', 'bell', 'lamp', 'well'].map(brick => ({ brick, on: ['grave'] })),
    { brick: 'mill', on: ['river'] }];
  static source(rows = this.rows): OverlayBundleSource {
    const at = (id: string, file: string) => `data/situations/${id}/${file}`;
    return new OverlayBundleSource(NodeBundleSource.shared, {
      [Bricks.table]: JSON.stringify({ situation: { discriminator: 'stakes', groups: { safety: rows } } }),
      ...Object.fromEntries(Object.entries(this.stories).flatMap(([id, { kyr, manifest, files = {} }]) => [
        [at(id, 'module.json'), JSON.stringify({ version: 1, source: 'situation.kyr', rules: ['core'], order: 'situation',
          stakes: ['safety'], globals: ['party'], imports: ['party', 'home'], at: 'home', roles: party, ...manifest })],
        [at(id, 'situation.kyr'), `Module ${id} "${id}" { Entity party: group "You". Place home "the vault" is room. ${kyr} Goal false. }`],
        ...Object.entries(files).map(([f, value]) => [at(id, f), JSON.stringify(value)])])) });
  }
  static readonly id = 'tdeep';
  static async start({ seed = 'a', on = ' on grave', more = '', base = this.source(), stage = '' } = {}): Promise<Vault> {
    return new Vault(await Tiny.start(`Module t "A church" {
  Place green "the green" is room outdoors. Place vault "the vault" is room.
  Passage stair "the stair" is path between green and vault taking 1 minutes.
  Company party "You" of 1 at green.
  Person nan "Nan Pell" at green { Role "a smith". Ancestry human. Peaceable. Pronouns she. }
  Person ede "Ede Marl" at green { Role "a healer". Ancestry human. Peaceable. Pronouns she. }
  Relation rung(group). Entity word: fact "Nan promised Ede a bell.".
  Initially Assert doneBy(word, nan). Initially Assert doneTo(word, ede). Initially Assert owedFor(word).
  Action ring "Ring for the sexton" at green { Requires not rung(actor). On success { Assert rung(actor). } Result "He comes.". }
  Action hear "Hear what Nan promised" at green { Requires not knows(actor, word). On success { Assert knows(actor, word). } Result "She says.". }
  Action keep "Let Nan off her promise" at green { Requires owedFor(word). On success { Retract owedFor(word). } Result "It is let go.". }
  Stage deep "what waits below" of any situation${on} at vault when rung(party) { } ${more} ${stage}
}`, { horizon: ['bonds'], base, seed }), base); }
  constructor(readonly t: Tiny, readonly base: OverlayBundleSource) {}
  values(): Promise<ScenarioValue[]> {
    const { campaign } = this.t;
    return ScenarioValues.of(campaign, AwaitedStagings.waiting(campaign).find(r => r.id === Vault.id)!, this.base);
  }
  // What of a story is in the world, by the staging's installation.
  get held(): string[] {
    return this.t.world.module.entities.filter(e => e.id.startsWith(`${Vault.id}__`)).map(e => e.id).sort();
  }
  get drawn() { return TableDraws.drawn(this.t.campaign).find(d => d.id === Vault.id); }
  static async of(seed: string, base?: OverlayBundleSource): Promise<string> {
    const v = await this.start({ seed, ...base ? { base } : {} });
    await v.t.play('Ring for the sexton');
    return v.drawn!.of;
  }
}

const seeds = Array.from({ length: 10 }, (_, i) => `s${i}`);

describe('a situation drawn from a table', () => {
  it('is a value first: read twice by one seed it is the same, its people named, and nothing of it is in the world', async () => {
    const [one, other, another] = await Promise.all(['a', 'a', 'b'].map(seed => Vault.start({ seed })));
    const values = await one!.values(), ghost = values.find(v => v.of === 'ghost')!;
    expect(await other!.values()).toEqual(values);
    expect(ghost.brings.people.map(p => p.name)).toHaveLength(1);
    expect(['Osric', 'Maud', 'Piers', 'Avice', 'Hew']).toContain(ghost.brings.people[0]!.name);
    expect(ghost.brings.things[0]!.name).toBe(`${ghost.brings.people[0]!.name}'s ring`);
    expect(ghost.brings.facts[0]!.id).toBe('tdeep__owned');
    expect([one!.held, one!.t.campaign.installed, one!.drawn]).toEqual([[], ['t'], undefined]);
    expect(JSON.stringify(await another!.values())).not.toBe(JSON.stringify(values));
  });
  it('is all there once it is drawn, and nothing of the others; undone with its command, it waits again', async () => {
    const v = await Vault.start(), values = await v.values(), mark = v.t.session.mark();
    await v.t.play('Ring for the sexton');
    const { brings } = values.find(x => x.of === v.drawn!.of)!;
    expect(v.drawn!.of).toBe(values[0]!.of);
    expect(v.held).toEqual(expect.arrayContaining(Object.values(brings).flat().map(b => b.id)));
    expect(v.held.map(id => v.t.world.module.entities.find(e => e.id === id)!).filter(e => e.type === 'thing')
      .map(e => e.id)).toEqual(brings.things.map(b => b.id));
    v.t.session.retract(mark, 'ring');
    expect([v.held, v.drawn, await v.values()]).toEqual([[], undefined, values]);
  });
  it('draws one that carries on a thread the company has met before any other, and none it has not met (DR-650)', async () => {
    for (const seed of seeds.slice(0, 3)) {
      const met = await Vault.start({ seed }), unmet = await Vault.start({ seed }), over = await Vault.start({ seed });
      await met.t.play('Hear what Nan promised', 'Ring for the sexton');
      await unmet.t.play('Ring for the sexton');
      await over.t.play('Hear what Nan promised', 'Let Nan off her promise', 'Ring for the sexton');
      expect([met.drawn!.of, met.drawn!.why.lamp]).toEqual(['bell', 'bell carries on a thread the company has met']);
      expect(met.t.world.module.entities.find(e => e.id === 'tdeep__clapper')!.name).toBe('{t__ede}\'s bell');
      expect(unmet.drawn!.why.bell).toBe('the company has not met the thread it carries on (word)');
      expect(over.drawn!.why.bell).toBe('it needs stillOwed(word), and nothing here is so');
    }
  }, 20000);
  it('draws nothing that stands on another ground', async () => {
    const drawn = await Promise.all(seeds.map(s => Vault.of(s)));
    expect(drawn).not.toContain('mill');
    expect(new Set(drawn).size).toBeGreaterThan(1);
    const v = await Vault.start({ on: ' on river' }), mill = await v.values();
    expect(mill.filter(x => !x.why).map(x => x.of)).toEqual(['mill']);
    expect(mill.find(x => x.of === 'ghost')!.why).toBe('it stands on grave alone');
    // The ground may be the place's own word, with none said by the staging.
    const own = await Vault.start({ on: '', more: 'Initially Assert ground(vault, ground_grave).' });
    expect(await own.values()).toEqual(await (await Vault.start()).values());
  }, 20000);
  it('with a row more in its table, is another only where the new row is drawn', async () => {
    const more = Vault.source([...Vault.rows, { brick: 'tomb', on: ['grave'] }]);
    const had = await Promise.all(seeds.map(s => Vault.of(s)));
    const has = await Promise.all(seeds.map(s => Vault.of(s, more)));
    expect(has.filter((h, i) => h !== had[i] && h !== 'tomb')).toEqual([]);
    expect(has).toContain('tomb');
    expect(has.filter((h, i) => h === had[i]).length).toBeGreaterThan(0);
  }, 20000);
  it('is never one that is in the world already: a second staging draws another, and waits where none is left', async () => {
    const again = 'Stage more "and again" of any situation on grave at vault when rung(party) { } ';
    const v = await Vault.start({ base: Vault.source(Vault.rows.slice(0, 1)), stage: again });
    await v.t.play('Ring for the sexton');
    expect(TableDraws.drawn(v.t.campaign).map(d => [d.id, d.of])).toEqual([[Vault.id, 'ghost']]);
    expect(AwaitedStagings.waiting(v.t.campaign).map(r => r.id)).toEqual(['tmore']);
    const two = await Vault.start({ stage: again });
    await two.t.play('Ring for the sexton');
    expect(new Set(TableDraws.drawn(two.t.campaign).map(d => d.of)).size).toBe(2);
  }, 10000);
  it('has why each row was drawn, or left out, to be read before and after', async () => {
    const v = await Vault.start(), told = async () => (await WhyDraw.report(v.t.campaign, v.base, 'deep')).join('\n');
    const before = await told();
    expect(before).toContain('waits, for any situation on grave');
    expect(before).toContain('bell: left out, the company has not met the thread it carries on (word)');
    expect(before).toContain('mill: left out, it stands on river alone');
    expect(before.match(/would be drawn/g)).toHaveLength(1);
    await v.t.play('Ring for the sexton');
    expect(await told()).toContain('not bell: the company has not met the thread it carries on (word)');
  });
  it('carries on, in the library\'s own table, a role that is a fact, where its manifest says it carries one', async () => {
    const read = async (path: string) => JSON.parse(await NodeBundleSource.shared.read(path)) as unknown;
    type Table = { groups: Record<string, (string | { brick: string })[]> };
    const { situation } = await read(Bricks.table) as { situation: Table };
    const rows = [...new Set(Object.values(situation.groups).flat().map(r => typeof r === 'string' ? r : r.brick))];
    type Told = { carries?: string; roles: Record<string, { type: string }> };
    const carried = (await Promise.all(rows.map(id => StagedSituations.manifest(id, NodeBundleSource.shared))))
      .map(m => m!.manifest as unknown as Told).filter(m => m.carries);
    expect(carried.map(m => m.roles[m.carries!]?.type)).toEqual(carried.map(() => 'fact'));
    expect(carried.length).toBeGreaterThan(0);
  });
  it('is refused at its line where no row of its table could stand there', async () => {
    await expect(Vault.start({ on: ' on sky' })).rejects.toThrow(/:\d+: Stage deep asks for any situation on sky, and none fits/);
  });
});

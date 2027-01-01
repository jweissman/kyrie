import { beforeAll, describe, expect, it } from 'bun:test';
import { ModuleWriter, World, type Change, type Module } from 'kyr-lang';
import { CreatureFacts } from '../../src/campaign/creature-facts';
import { Projection } from '../../src/campaign/projection';
import type { CampaignActor } from '../../src/campaign/definition';
import type { Creature } from '../../src/creature';
import { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { Tiny } from '../support/tiny';

// What was mended, one defect at a time, in how the creatures' facts are written of them, and no quick spec held
// (OR-14211, DR-704): each seen to fail with its mend taken out. One company and three bands in a yard; each spec
// changes their records and reads the facts written afresh.
type Name = 'Ama' | 'Odo' | 'Wen' | 'Kit' | 'vermin' | 'wolf' | 'robber';
type Bodies = Record<Name, Creature>;
const party = [['Ama', 'human', 'warrior'], ['Odo', 'elf', 'mage'], ['Wen', 'human', 'cleric'], ['Kit', 'catfolk', 'thief']]
  .map(([name, raceId, classId]) => ({ name: name!, raceId: raceId!, classId: classId!, level: 3 }));
const yard = `Place yard "the yard" is room. Place hole "the hole" is room. Initially Assert unlit(hole).
  Company party "You" of 4 at yard.
  Person vermin "the rats under the store" at yard { Species rat. Numbers 1. }
  Person wolf "a wolf, one of the dogs" at yard { Species wolf. Numbers 1. }
  Person robber "a robber" at yard { Species human. Numbers 1. Temperament proud. }`;
const ref: Record<Name, string> = { Ama: 't__member_party_1', Odo: 't__member_party_2', Wen: 't__member_party_3',
  Kit: 't__member_party_4', vermin: 't__member_vermin_person', wolf: 't__member_wolf_person',
  robber: 't__member_robber_person' };
const names = Object.keys(ref) as Name[];
const fact = (kind: 'assert' | 'retract', name: string, ...args: string[]): Change =>
  ({ kind, call: ModuleWriter.call(name, ...args) });
let kept: Awaited<ReturnType<typeof Tiny.start>>;
// The yard with its creatures changed (edit) and some facts of the world (world), as it is then written of them.
class Yard {
  readonly creatures: CreatureStore;
  actors: CampaignActor[];
  world: World;
  constructor(edit: (by: Bodies) => void = () => undefined, world: Change[] = [], readonly module?: Module) {
    const { save } = kept.session.checkpoint(), by = structuredClone(save.creatures);
    edit(Object.fromEntries(names.map((n, i) => [n, by[i]!])) as Bodies);
    this.actors = save.definition!.actors;
    this.creatures = new CreatureStore(ItemCatalog.of(save.module.catalog), by);
    this.world = new World(module ?? save.module, save.state.world).apply(world);
  }
  written(): this { this.world = CreatureFacts.project(this.world, this.actors, this.creatures); return this; }
  // What a relation says of someone.
  of(relation: string, who: Name): string[] { return this.world.related(relation, ref[who]).map(r => r.args.at(-1)!); }
  holds(relation: string, ...args: string[]): boolean {
    return this.world.holds(World.key(ModuleWriter.call(relation, ...args)));
  }
}
const written = (edit?: (by: Bodies) => void, world?: Change[]) => new Yard(edit, world).written();
const is = (relation: string, y: Yard): Name[] => names.filter(n => y.holds(relation, ref[n]));
describe('what was mended in the creatures\' facts', () => {
  beforeAll(async () => { kept = await Tiny.start(yard,
    { party, horizon: ['belongings', 'inhabitants', 'care', 'station', 'canon'] }); });
  it('says who is sorely hurt, and who may better themselves, of none for a scratch or while they lie down', () => {
    const y = written(by => {
      by.Ama.state.hp -= 1; by.Odo.state.hp = 1; by.Kit.state.hp = 0;
      for (const n of ['Wen', 'Kit'] as const) { by[n].state.advances = { qualities: 1, spells: 0, feats: 0, perks: 0 }; }
    });
    expect(is('needsCare', y)).toEqual(['Ama', 'Odo', 'Kit']);
    expect(is('sorelyHurt', y)).toEqual(['Odo']);
    expect(is('improvable', y)).toEqual(['Wen']);
  });
  it('speaks of a band by its kind and its name, and of one of a people as someone', () => {
    const y = written();
    expect(['vermin', 'wolf'].map(n => y.world.one('flinch', `t__${n}`)))
      .toEqual(['temper_words_wary_flinch_many', 'temper_words_wary_flinch']);
    expect(y.world.one('warning', 't__robber')).toBe('temper_words_proud_warning_person');
    expect(y.world.one('temperament', 't__wolf')).toBe('temper_wary');
  });
  it('knows the company by the work its people have done, and the skills the world names', () => {
    const y = written(by => {
      by.Kit.backgroundId = 'animal_handler';
      by.Odo.state.advances = { qualities: 1, spells: 0, feats: 0, perks: 0 };
    });
    expect(y.world.related('craft', 'party').map(r => r.args[1])).toEqual(['craft_wild']);
    expect(y.of('skillOpen', 'Odo').sort()).toEqual(['concentration', 'deception', 'insight', 'persuasion']);
  });
  it('teaches a spell by its own name alone, never one of its choices', () => {
    const taught = written(by => { by.Odo.state.experience = 900; }).of('canTrain', 'Odo');
    expect(taught).toContain('resist_fire_arcane');
    expect(taught.filter(id => id.includes('__'))).toEqual([]);
  });
  it('lets them cast what is of their level, as the dead have left it, and no stranger what is aimed at a band', () => {
    const ready = (c: Creature, ...spells: string[]) => {
      c.base.maxSlots = [3, 3, 3]; c.state.slots = [3, 3, 3];
      c.state.prepared = c.state.ready = [spells, spells, spells];
    };
    const whole = written(by => {
      ready(by.Odo, 'spark', 'fireburst', 'fireball');
      by.robber.state.learnedAbilities.push('magic_missile', 'cure'); ready(by.robber, 'magic_missile', 'cure');
    });
    expect(whole.of('canCast', 'Odo')).toContain('fireburst');
    expect(whole.of('canCast', 'Odo')).not.toContain('fireball');
    expect(whole.of('canCast', 'robber')).toEqual(['cure']);
    const drained = written(by => {
      ready(by.Odo, 'spark', 'fireburst');
      by.Odo.state.conditions.push({ id: 'drained', remaining: 1, clock: 'until-removed' });
    }).of('canCast', 'Odo');
    expect(drained).toContain('spark');
    expect(drained).not.toContain('fireburst');
  });
  it('gives nobody the use of a worn thing while it is melded into a beast', () => {
    const worn = (...conditions: string[]) => written(by => {
      const { state, base } = by.Odo;
      (state.inventory ??= []).push({ id: 't__focus', definition: 'warding_focus', equipped: true });
      base.maxSlots = state.slots = [3, 3, 3]; state.prepared = state.ready = [[], [], ['fire_ward']];
      state.conditions.push(...conditions.map(id => ({ id, remaining: 9, clock: 'until-removed' as const })));
    }).of('canCast', 'Odo');
    expect(worn()).toContain('fire_ward');
    expect(worn('wolf_form')).not.toContain('fire_ward');
  });
  it('mends nobody again who is tended, nor by a remedy they have no need of', () => {
    const y = written(by => {
      by.Ama.state.hp = 9; by.Wen.state.hp = 9;
      by.Ama.state.conditions.push({ id: 'tended', remaining: 1, clock: 'until-removed' });
    });
    expect(['cure_minor', 'cure'].map(id => [y.of('treatable', 'Ama').includes(id), y.of('treatable', 'Wen').includes(id)]))
      .toEqual([[false, true], [true, true]]);
    expect(names.filter(n => y.of('relieves', n).includes('bandages'))).toEqual(['Ama', 'Wen']);
    expect(names.filter(n => y.of('relieves', n).includes('torch'))).toEqual(names);
  });
  it('offers in a slot what is of its level and theirs, and nothing once the slot is gone', () => {
    const y = written(by => {
      const { base, state } = by.Odo;
      base.maxSlots = state.slots = [1, 0, 1]; state.prepared = state.ready = [['spark'], [], ['spark']];
    });
    const swapped = (circle: string) => y.world.related('swappable', ref.Odo)
      .filter(r => r.args[1] === circle).map(r => r.args[3]!);
    expect(swapped('circle_1')).toContain('enlarge_person');
    expect(swapped('circle_1')).not.toContain('fireburst');
    expect(swapped('circle_2')).toEqual([]);
    expect(swapped('circle_3')).toContain('fireburst');
    expect(swapped('circle_3')).not.toContain('fireball');
  });
  it('counts a companion no more once they have left, and lives by its own alone who went with the company', () => {
    const y = new Yard(undefined, [fact('assert', 'joinedAs', ref.robber, 't__robber')]);
    y.actors = y.actors.map(a => a.id === 'party' ? { ...a, members: a.members.slice(0, 3) }
      : a.id === 't__robber' ? { ...a, members: [] } : a);
    y.written();
    expect(y.world.related('companion').map(r => r.args[0]!)).toEqual([ref.Odo, ref.Wen]);
    expect(y.holds('dead', 't__robber')).toBe(false);
    expect(y.holds('able', 't__robber')).toBe(false);
    expect(y.holds('able', 't__wolf')).toBe(true);
  });
  it('takes up a save whose bands were told in other words', () => {
    const was = new Yard(undefined, [fact('retract', 'flinch', 't__vermin', 'temper_words_wary_flinch_many')]);
    expect(CreatureFacts.saved(was.world, was.actors, was.creatures)).toBe('stale');
  });
  it('sees by the ground it stands on, there and as soon as it comes there', () => {
    // A mason's eye, a point short of seeing what is hidden anywhere but under the ground.
    const mason = (by: Bodies) => { by.Ama.base.wisdom = 16; by.Ama.traits = [...by.Ama.traits ?? [], 'deepfolk']; };
    const into = [fact('retract', 'at', 'party', 't__yard'), fact('assert', 'at', 'party', 't__hole')];
    const sees = (y: Yard) => y.of('brings', 'Ama').includes('perception');
    expect(sees(written(mason))).toBe(false);
    expect(sees(written(mason, into))).toBe(true);
    const y = new Yard(mason), read = new Projection();
    y.world = read.refresh(y.world, y.actors, y.creatures);
    y.world = read.refresh(y.world.apply(into), y.actors, y.creatures);
    expect(sees(y)).toBe(true);
  });
  it('reads what a module declares again as it grows, and who a remedy joined would help', () => {
    const { module } = kept.session.checkpoint().save;
    const less = { ...module, entities: module.entities.filter(e => e.id !== 'bandages') };
    const y = new Yard(by => { by.robber.state.hp = 1; }, [], less), read = new Projection();
    y.world = read.refresh(y.world.apply(y.of('relieves', 'robber').includes('bandages')
      ? [fact('retract', 'relieves', ref.robber, 'bandages')] : []), y.actors, y.creatures);
    expect(y.of('relieves', 'robber')).not.toContain('bandages');
    const more = { ...less, entities: [...less.entities, ...module.entities.filter(e => e.id === 'bandages')] };
    const joined = read.refresh(y.world.withModule(more), y.actors, y.creatures);
    expect(joined.related('relieves', ref.robber).map(r => r.args[1]!)).toContain('bandages');
    less.entities.push(...module.entities.filter(e => e.id === 'bandages'));
    y.written();
    expect(y.of('relieves', 'robber')).toContain('bandages');
  });
  it('refuses a thing of no kind as their records are taken in, before any fact is written', () => {
    expect(() => new Yard(by => { by.Ama.state.inventory!.push({ id: 't__what', definition: 'no_such_thing' }); }))
      .toThrow('no_such_thing');
  });
  it('takes coin from one purse after another, and never more than there is', async () => {
    const { campaign } = await Tiny.start('Place gate "the gate" is room. Company party "You" of 2 at gate.',
      { horizon: [], party: party.slice(0, 2) });
    const { creatures } = campaign.tickState, ids = ['t__party_1', 't__party_2'], lease = creatures.acquire(ids);
    lease.creatures.forEach((c, i) => { c.state.gold = [2, 3][i]!; });
    lease.commit(lease.creatures); lease.release(); campaign.refreshProjection();
    const purse = ModuleWriter.call('quantity', 'party', 'gold'), coin = () => ids.map(id => creatures.peek(id).state.gold);
    const left = (to: number) => campaign.world.apply([{ kind: 'set', call: purse, value: ModuleWriter.number(to) }]);
    expect(campaign.world.number(purse)).toBe(5);
    campaign.commitPaid(left(1));
    expect(coin()).toEqual([0, 1]);
    expect(() => { campaign.commitPaid(left(-3)); }).toThrow('Insufficient canonical currency');
    expect(coin()).toEqual([0, 1]);
  });
});

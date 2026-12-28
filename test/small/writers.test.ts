import { afterEach, describe, expect, it, spyOn } from 'bun:test';
import { ModuleParser } from 'kyr-lang';
import { Processes, type ProcessWaits } from '../../src/process';
import { Handing } from '../../src/process/handing';
import { ProcessMemo } from '../../src/process/process-memo';
import { Writers } from '../../src/process/writers';
import { Tiny } from '../support/tiny';

// The acts and rules of a module by what they write (OR-12620): what an aim waits for, and what would end it, is asked
// of those that write of it, never of every act and rule of the world; and says the same as if it were asked of all.
const yard = ModuleParser.parse(`Module y "Y" { Kind group. Kind thing. Relation at(group, thing). Relation open(thing).
  Relation rusted(thing). Relation shut(thing). Entity gate: thing "the gate". Entity latch: thing "the latch".
  Action lift(actor: group) "Lift the latch" { Requires not open(gate).
    On success { Assert open(gate). } On failure { Assert rusted(latch). } }
  Action wait(actor: group) "Wait" { Requires true. On success { Assert rusted(gate). } }
  Action close(actor: group) "Shut the gate" { Requires open(gate). On success { Retract open(gate). } }
  Rule weather when open(gate) and not rusted(gate) { Assert rusted(gate). }
  Rule swing when rusted(gate) and open(gate) { Retract open(gate). Assert shut(gate). } }`);
const ids = (of: readonly { id: string }[]) => of.map(o => o.id);
const city = `
  Place city "Wrayford" is settlement.
  Place cross "the market cross" is room within city outdoors.
  Place lane "the lane" is room within city outdoors.
  Passage corner "the corner" is path between cross and lane.
  Person sefton "the captain" at lane { Role "the lord's captain". Ancestry human. Peaceable. }
  Company party "You" of 1 at cross.
  Entity question: fact "She asks whether the city is in rebellion.".
  Kind paper "a deed" is gear. Item deed "the deed" is paper at lane.
  Relation bell(place). Relation come(place).
  Action ring(actor: group, site: place) "Ring the bell" { Requires at(actor, site) and hour(clock) >= 19.
    On success { Assert bell(city). } }
  Kind wand "a yew wand" is gear.
  Topic gives with sefton "Ask the captain for the wand" when not holding(party, wand) once { Says "'Take it.'".
    On discuss { Give wand to party. } }
  Topic hears with sefton "Ask the captain what she means to do" when true once { Says "'To find out,' says she.".
    On discuss { Assert knows(actor, question). } }
  Rule comes when watch(clock) >= 576 and not come(city) { Assert come(city). }
  Objective captain when not come(city) toward sefton "The captain comes on the second day.".
  Objective ask when not knows(party, question) toward sefton "Ask the captain what she means to do.".
  Objective toll when not bell(city) toward cross "Ring the bell at evening.".
  Objective fetch when not carries(party, deed) toward lane "Fetch the deed.".
  Objective have when true until holding(party, wand) toward sefton "Get the wand.".
  Objective beat when able(sefton) "See the captain beaten.".
  Goal false.`;
const start = () => Tiny.start(city, { horizon: ['inhabitants', 'belongings', 'probing', 'conflict'] });
// Everything an aim waits on, and which acts bring it about, as plain values.
const said = (t: Tiny) => Processes.held(t.campaign).map(p => {
  const w: ProcessWaits = p.waitsOn, { supply, ...rest } = Object.fromEntries((['calls', 'facts', 'searched', 'learned',
    'reached', 'barred', 'teachers', 'coin', 'short', 'due', 'opens', 'comes', 'lapses', 'supply', 'fetched'] as const)
    .map(k => [k, w[k]])) as unknown as ProcessWaits;
  return { id: p.id, ...rest, kinds: [...supply.kinds], grown: supply.grown, sold: supply.sold,
    by: [...p.advancesBy], might: [...p.mightBy], standing: p.standing };
});
const spies: { mockRestore: () => void }[] = [];
afterEach(() => { for (const s of spies.splice(0)) { s.mockRestore(); } });

describe('the acts and rules of a module by what they write', () => {
  it('are those that write any of the names asked, done or failed at, in the module\'s order', () => {
    expect(ids(Writers.acts(yard, ['open']))).toEqual(['lift', 'close']);
    expect(ids(Writers.acts(yard, ['open', 'rusted']))).toEqual(['lift', 'wait', 'close']);
    expect(ids(Writers.acts(yard, ['rusted', 'rusted']))).toEqual(['lift', 'wait']);
    expect(ids(Writers.rules(yard, ['shut']))).toEqual(['swing']);
    expect(ids(Writers.rules(yard, ['shut', 'rusted', 'open']))).toEqual(['weather', 'swing']);
    expect([Writers.acts(yard, ['at']), Writers.rules(yard, [])]).toEqual([[], []]);
  });
  // Whoever uses a thing up carries it no more (OR-12500), and whoever has one handed to them holds it.
  it('are those that move a thing, for what is carried and what is held', () => {
    expect([...Handing.behind(['carries'])]).toEqual(['carries', 'usesUp']);
    expect([...Handing.behind(['holding'])].sort()).toEqual(['carries', 'gifts', 'handed', 'holding', 'ownedItem', 'usesUp']);
    expect([...Handing.behind(['open'])]).toEqual(['open']);
  });
  it('are read once for a module', () => {
    const module = { ...yard }, read = spyOn(module.actions, 'map');
    spies.push(read);
    for (const name of ['open', 'rusted', 'shut']) { Writers.acts(module, [name]); }
    expect(read).toHaveBeenCalledTimes(1);
    expect(ProcessMemo.had(module, 'acts by what they write')).toBeDefined();
  });
  it('say of every aim what every act and rule says of it', async () => {
    const by = said(await start());
    spies.push(spyOn(Writers, 'acts').mockImplementation(m => m.actions),
      spyOn(Writers, 'rules').mockImplementation(m => m.rules ?? []));
    // Another module, of which nothing is kept yet.
    const all = said(await start());
    expect(by).toEqual(all);
    expect(by.map(p => p.id)).toEqual(['captain', 'ask', 'toll', 'fetch', 'have', 'beat'].map(id => `t__${id}`));
    expect(by.find(p => p.id === 't__captain')!.opens ?? by.find(p => p.id === 't__captain')!.comes).toBeDefined();
    expect(by.every(p => p.id === 't__captain' || p.by.length > 0)).toBe(true);
  }, 30000);
});

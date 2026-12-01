import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ConsequenceCensus } from '../../src/cli/consequence-census';

// The consequence census (OR-2352): what an act's words claim it changes now, against what it writes, each claim in
// one of five classes. A yard where each is met once: coin handed over in the shared rules' own word (shared); a shed
// door opened by a flag the way in reads (local); an oar handed over by a flag nothing reads (private); a gate that
// swings open in words alone (absent); a lesson resolved by the rules, whose writes the census cannot see (opaque).
// Told things claim nothing: what Ferry says of the river's past, and a door opened in someone's quoted words.
const yard = `Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 1 at yard.
  Place shed "the shed" is room at 1, 0.
  Person sal "Sal" at yard { Role "a teacher". Ancestry human. Peaceable. Pronouns she. }
  Person ferry "Ferry" at yard { Role "a ferryman". Ancestry human. Peaceable. Pronouns he. }
  Relation shedOpen(). Relation oarAsked(group).
  Action pay_sal(actor: group, site: place) "Give Sal a coin for her trouble" {
    Requires at(actor, site) and at(actor, yard). Result "Sal takes the coin.".
    On success { Decrease quantity(actor, gold) by 1. Increase quantity(sal, gold) by 1. }
  }
  Action open_shed(actor: group, site: place) "Open the shed" {
    Requires at(actor, site) and at(actor, yard). Result "The shed door swings open.". On success { Assert shedOpen(). }
  }
  Action go_in(actor: group, site: place) "Go into the shed" {
    Requires at(actor, site) and at(actor, yard) and shedOpen(). On success { Retract at(actor, yard). Assert at(actor, shed). }
  }
  Topic ferry_oar with ferry "Ask Ferry for his spare oar" when true once {
    Says "He hands you the oar.". On discuss { Assert oarAsked(actor). }
  }
  Action push_gate(actor: group, site: place) "Push at the river gate" {
    Requires at(actor, site) and at(actor, yard). Result "The gate swings open onto the water.".
  }
  Topic ferry_river with ferry "Ask Ferry about the river" when true once {
    Says "'In my father's day the gate swung open every tide,' says Ferry, 'and a man was drowned in it.'".
  }
  Goal false.`;
describe('the consequence census', () => {
  it('classes each act\'s claimed change by what it writes, and counts nothing told', async () => {
    const m = (await Tiny.start(yard, { horizon: [] })).campaign.module;
    const lesson = { ...m.actions.find(a => a.id === 't__open_shed')!, id: 't__lesson', name: 'Learn the oar from Ferry',
      report: 'An hour on the water.', success: [], resolve: { kind: 'call' as const, name: 'tutor', args: [] } };
    const rows = ConsequenceCensus.census({ ...m, actions: [...m.actions, lesson] });
    expect(rows.map(r => `${r.class} ${r.kinds.join(',')} ${r.id}`)).toEqual(['shared custody t__pay_sal',
      'local passage t__open_shed', 'private custody t__ferry_oar', 'absent passage t__push_gate',
      'opaque capability t__lesson']);
    expect(ConsequenceCensus.counts(rows)).toEqual({ shared: 1, local: 1, private: 1, opaque: 1, absent: 1,
      byKind: { 'capability opaque': 1, 'custody private': 1, 'custody shared': 1, 'passage absent': 1,
        'passage local': 1 } });
  });
  it('reads the narrator\'s words, not what is in quotes', () => {
    expect(ConsequenceCensus.unquoted('\'Take it,\' says Sal, and hands you the oar. \'It\'s yours.\''))
      .toBe(' says Sal, and hands you the oar. ');
    expect(ConsequenceCensus.unquoted('\'There\'s a smugglers\' road underneath,\' she says.')).toBe(' she says.');
  });
});

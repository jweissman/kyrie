import { beforeEach, describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { PlaySession } from '../../src/session/play-session';
import { ForecastTool } from '../../src/cli/forecast-tool';
import { DangerSense } from '../../src/presentation/danger-sense';
import { ReckonSample } from '../../src/presentation/reckon-sample';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { ItemCatalog } from '../../src/item-catalog';
import { CreatureStore } from '../../src/creature-store';
import { Battle } from '../../src/battle';
import { BattleAbilities } from '../../src/battle-abilities';
import { FightOptions } from '../../src/fight-options';
import { Expressions } from '../../src/rules/expressions';
import type { Command, Fighter } from '../../src/model';
import type { Position } from '../../src/autoplay/forecast-calibration';

// Whether a fight asks before it is begun (it could be lost, or end the one who plays) is all a room's page wants of
// most of the bands beyond its ways, and the whole forecast had been played to say it: up to 192 fights a band, 1.6 s
// of a turn at the barrow's back stone (OR-10391). Asked alone it is settled by fewer of the same fights
// (DangerSense.asks), and is what the whole reckoning would say (test/danger-verdict holds it over a walk).
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' },
  { name: 'Wenna 2', raceId: 'human', classId: 'warrior' }];
const begun = async (company = party) => (await PlaySession.start('test/fixtures/ford-road/campaign.json', 'forecast',
  NodeBundleSource.shared, company)).campaign;
const positions = () => ['talirawe-sibyl-yard.json', 'talirawe-warrior.json']
  .map(file => (JSON.parse(readFileSync(`test/fixtures/forecast/${file}`, 'utf8')) as Position[])[0]!);
const says = (campaign: Awaited<ReturnType<typeof begun>>, band: string) => {
  const r = DangerSense.there(campaign, band);
  return !!r && (DangerSense.grave.has(r.danger) || !!r.mortal);
};

// Reckonings played out by dice, as the engine plays one, each fight won and the one who plays fallen by odds given:
// how many settled before the most, and how many answered the question asked on the way (asks, or fells) other than the
// whole. Never later than the whole.
const lives = (wins: readonly number[], falls: readonly number[], each: number, of: 'asks' | 'fells' = 'asks') => {
  const dice = new Expressions('asks'), chance = (p: number) => dice.number('1d1000') <= p * 1000;
  const made = [0.6, 0.75].flatMap(line => wins.flatMap(p => falls.flatMap(f => Array.from({ length: each }, () => {
    const played: { won: boolean; lead: boolean }[] = [];
    let said: boolean | undefined, settled = false;
    while (!settled && played.length < ReckonSample.most) {
      for (let n = 0; n < 6; n++) { played.push({ won: chance(p), lead: chance(f) }); }
      said ??= ReckonSample[of](played, line);
      settled = ReckonSample.settled(played, line);
    }
    expect(said).toBeDefined();
    const lost = of === 'asks' && played.filter(t => t.won).length < line * played.length;
    return { settled, parts: said !== (lost || ReckonSample.mortal(played)) };
  }))));
  return { all: made.length, settled: made.filter(m => m.settled), parted: made.filter(m => m.parts) };
};

describe('whether a fight asks before it is begun', () => {
  // Each begins with nothing kept: another spec's game of the same world and life is the same game.
  beforeEach(() => { DangerSense.forget(); });
  it('is the whole reckoning\'s answer, by fewer of its fights, whichever is asked first', async () => {
    const cost = { asked: 0, whole: 0 }, seen = new Set<boolean>();
    // Two clerics, a warrior and a mage: the owlbear's odds lie near a line of theirs, where a whole reckoning plays
    // on and the question alone need not. Others are clear of it, and have little to save (a cleric with a warrior,
    // and a thief with a mage, since half a caster's fights are reckoned with no spell spent: OR-14025).
    for (const company of [['cleric', 'cleric'], ['warrior', 'mage']]
      .map(of => party.map((p, i) => ({ ...p, classId: of[i]! })))) {
      const campaign = await begun(company), bands = ForecastTool.bands(campaign);
      DangerSense.forget();
      const count = <T>(of: 'asked' | 'whole', make: () => T): T => {
        const from = DangerSense.played, made = make();
        cost[of] += DangerSense.played - from;
        return made;
      };
      const asked = count('asked', () => bands.map(b => DangerSense.asks(campaign, b)));
      DangerSense.forget();
      const whole = count('whole', () => bands.map(b => says(campaign, b)));
      expect(asked).toEqual(whole);
      // After the whole, it plays nothing more, and says the same.
      const from = DangerSense.played;
      expect(bands.map(b => DangerSense.asks(campaign, b))).toEqual(asked);
      expect(DangerSense.played).toBe(from);
      asked.forEach(a => seen.add(a));
    }
    expect(cost.asked).toBeLessThan(cost.whole * 0.75);
    expect([...seen].sort()).toEqual([false, true]);
  }, 30000);

  // The two could part only where the first fights put past doubt what the later ones undo. Over fights won and fallen
  // in at every odds alike (most real ones are far from a line), one settled reckoning in a thousand at the most.
  it('parts from a settled reckoning one time in a thousand at the most, over every odds', () => {
    const wins = Array.from({ length: 11 }, (_, n) => n / 10);
    const { settled, parted } = lives(wins, [0, 0.03, 0.08, 0.12, 0.2, 0.5], 20);
    expect(settled.length).toBeGreaterThan(1000);
    expect(parted.filter(p => p.settled).length / settled.length).toBeLessThanOrEqual(1 / 1000);
  }, 30000);

  // Whether the one who plays would fall in it, all that a page wants of a band behind the way back (Guarded.felling):
  // the whole forecast had been played for it, 96 to 192 fights for a band met on the road, up to its every word's line
  // (OR-13221).
  it('says whether she would fall as the whole does, by fewer of its fights', async () => {
    const cost = { fells: 0, whole: 0 }, seen = new Set<boolean>();
    for (const of of [['cleric', 'cleric'], ['warrior', 'mage']]) {
      const campaign = await begun(party.map((p, i) => ({ ...p, classId: of[i]! })));
      const bands = ForecastTool.bands(campaign);
      const said = (how: 'fells' | 'whole', make: (band: string) => boolean) => {
        DangerSense.forget();
        const from = DangerSense.played, made = bands.map(make);
        cost[how] += DangerSense.played - from;
        return made;
      };
      const fells = said('fells', b => DangerSense.fells(campaign, b));
      expect(fells).toEqual(said('whole', b => !!DangerSense.there(campaign, b)?.mortal));
      fells.forEach(f => seen.add(f));
    }
    expect([...seen].sort()).toEqual([false, true]);
    expect(cost.fells).toBeLessThan(cost.whole * 0.75);
    const wins = Array.from({ length: 11 }, (_, n) => n / 10);
    const { settled, parted } = lives(wins, [0, 0.03, 0.08, 0.12, 0.2, 0.5], 20, 'fells');
    expect(parted.filter(p => p.settled).length / settled.length).toBeLessThanOrEqual(1 / 1000);
  }, 30000);

  // Three bands of the barrow and its halls, where the one who plays falls 18, 19 and 11 times in 192, asked by two
  // falls in the first six or four in eighteen: 182 readings of the 513 of one walk (OR-13130; test/danger-verdict).
  // And the ossuary's, five in eighteen of nineteen in 192, held to 99 in 100 by then (OR-13132).
  // Looked for after every six, a yes has one chance more to be misled at each look, so it is held to more.
  it('takes no yes of a few unlucky first fights, where she falls less than one time in ten', () => {
    const says = (n: number, fell: number) => ReckonSample.asks(Array.from({ length: n },
      (_, k) => ({ won: k >= fell, lead: k < fell })), 0.6);
    expect([says(6, 2), says(18, 4), says(18, 5)]).toEqual([undefined, undefined, undefined]);
    // What is plain in six is said in six.
    expect([says(6, 4), says(6, 6)]).toEqual([true, true]);
    // Fought to the end of its reckoning, settled or at the most: it had parted 59 times in these 1,200, and nine
    // times held to 99 in 100.
    const { all, parted } = lives([0.95], [0.03, 0.05, 0.07], 200);
    expect(all).toBe(1200);
    expect(parted.length / all).toBeLessThanOrEqual(1 / 400);
  }, 30000);
});

// A fight played out only to be reckoned skips what a fight kept does (its store written, its steps copied), and is
// fought blow for blow as that fight is: what a forecast says, and what a calibration holds it to, rest on it.
describe('a rehearsal', () => {
  it('is the fight itself, event for event', () => {
    const fought = (kept: Position, seed: string, rehearsed: boolean) => {
      const battle = Battle.encounter(new CreatureStore(ItemCatalog.canon, [...kept.creatures]),
        kept.encounter.participants, { ...kept.encounter.options, seed, ...rehearsed ? { rehearsed } : {} });
      while (battle.acting) { battle.step(battle.chosen()); }
      return { record: battle.record, stood: battle.view.combatants };
    };
    for (const kept of positions()) {
      for (const seed of ['a', 'b', 'c']) { expect(fought(kept, seed, true)).toEqual(fought(kept, seed, false)); }
    }
  }, 30000);
});

// Whether one command stands, read of it alone (FightOptions.stands), held to the whole list of what its actor could do
// at every turn of Morrow's yard bout and of a warrior's fight, for everyone in it and every act aimed at everyone.
describe('what a fighter could do, asked of one act alone', () => {
  it('is what the whole list says, at every turn', () => {
    const wrong: string[] = [];
    let alone = 0;
    for (const kept of positions()) {
      const battle = Battle.encounter(new CreatureStore(ItemCatalog.canon, [...kept.creatures]),
        kept.encounter.participants, { ...kept.encounter.options, seed: 'asks', rehearsed: true });
      const options = new FightOptions(new BattleAbilities(battle.repertoire));
      const key = (c: Command) => `${c.ability}>${c.target}`;
      while (battle.acting) {
        const fighters = battle.view.combatants as Fighter[];
        const at = { fighters, catalog: battle.catalog, departed: battle.view.departed?.length ?? 0,
          bout: !!battle.terms.yields };
        for (const f of fighters.filter(x => x.hp > 0)) {
          const could = new Set(options.commands(f, at).map(key));
          for (const ability of [...f.abilities, 'melee', 'ranged', 'wait']) {
            for (const target of fighters) {
              const command = { actor: f.id, ability, target: target.id }, stands = options.stands(command, f, at);
              if (stands && !could.has(key(command))) { wrong.push(`${f.name}: ${key(command)}`); }
              if (stands) { alone++; }
            }
          }
        }
        battle.step(battle.chosen());
      }
    }
    expect(wrong).toEqual([]);
    expect(alone).toBeGreaterThan(50);
  }, 30000);
});

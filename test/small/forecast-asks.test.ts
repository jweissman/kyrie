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

describe('whether a fight asks before it is begun', () => {
  // Each begins with nothing kept: another spec's game of the same world and life is the same game.
  beforeEach(() => { DangerSense.forget(); });
  it('is the whole reckoning\'s answer, by fewer of its fights, whichever is asked first', async () => {
    const cost = { asked: 0, whole: 0 }, seen = new Set<boolean>();
    // A cleric and a warrior, a thief and a mage: the owlbear's odds lie near a line of theirs, where a whole reckoning
    // plays on and the question alone need not. Two of one calling are clear of it, and have little to save (two
    // clerics and two mages since a foe's blow lands as often as the SRD says: OR-11018).
    for (const company of [['cleric', 'warrior'], ['thief', 'mage']]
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
  // in at every odds alike (most real ones are far from a line), one settled reckoning in two hundred at the most.
  it('parts from a settled reckoning one time in two hundred at the most, over every odds', () => {
    const dice = new Expressions('asks'), chance = (p: number) => dice.number('1d1000') <= p * 1000;
    let settled = 0, parted = 0;
    for (const line of [0.6, 0.75]) {
      for (let p = 0; p <= 1; p += 0.1) {
        for (const f of [0, 0.03, 0.08, 0.12, 0.2, 0.5]) {
          for (let life = 0; life < 20; life++) {
            const played: { won: boolean; lead: boolean }[] = [];
            let asks: boolean | undefined, done = false;
            while (!done && played.length < ReckonSample.most) {
              for (let n = 0; n < 6; n++) { played.push({ won: chance(p), lead: chance(f) }); }
              asks ??= ReckonSample.asks(played, line);
              done = ReckonSample.settled(played, line);
            }
            // Never later than the whole.
            expect(asks).toBeDefined();
            if (!done) { continue; }
            settled++;
            const odds = played.filter(t => t.won).length / played.length;
            if (asks !== (odds < line || ReckonSample.mortal(played))) { parted++; }
          }
        }
      }
    }
    expect(settled).toBeGreaterThan(1000);
    expect(parted / settled).toBeLessThanOrEqual(1 / 200);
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

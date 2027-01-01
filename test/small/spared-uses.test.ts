import { describe, expect, it } from 'bun:test';
import { Battle } from '../../src/arena';
import { CompanyFight } from '../../src/company-fight';
import { Content } from '../../src/content';
import type { Command, Fighter } from '../../src/model';
import { Pressing } from '../../src/pressing';
import { SparedUses } from '../../src/spared-uses';
import { Tactics } from '../../src/tactics';
import { CommandCarrier } from '../../src/session/command-carrier';
import { FightFlow } from '../../web/engine/fight-flow';

// A turn fought for the company spends nothing that is had once a day, and nothing that wounds whoever uses it
// (OR-14105; a blind play of 31 December: "Company, strike" had the player's own Thurstan use The Bride's Due on a
// bat, which wounded him and tore his armour, and which no row he pressed had named). What costs is spent by its own
// row alone.
class Bearers {
  // Thurstan, who bears the Horned Bride's card, and Laucian, hired: rows of his own for the first alone.
  static fight(calling: string, power: string, { alone = false, hurt = false } = {}): Battle {
    const content = (id: string) => new Content(id), one = content('a').character(calling, 'a', 'fighters', 'human');
    const two = content('b').character(calling, 'b', 'fighters', 'human');
    for (const f of [one, two] as Fighter[]) {
      f.abilities = [...new Set([...f.abilities, power])];
      if (hurt) { f.hp = 1; }
    }
    const b = new Battle({ id: 'bats', combatants: [one, ...alone ? [] : [two],
      ...['f0', 'f1'].map(id => content(id).creature('zombie', id, 'goblins', 1))], abilities: Content.abilities }, 'due', 60);
    b.you = 'a';
    return alone ? b : CompanyFight.join(b, new Set(['a']));
  }
  // The fight come to somebody's turn, every other let go by.
  static at(b: Battle, id: string): Battle {
    for (let n = 0; b.acting !== id && n < 20; n++) {
      b.step(b.playerControls(b.acting) ? { actor: b.acting, ability: 'wait', target: b.acting } : b.chosen());
    }
    expect(b.acting).toBe(id);
    return b;
  }
  static own(b: Battle): Command[] { return b.legalCommands().filter(c => !c.ability.startsWith('company_')); }
}

describe('a turn fought for the company', () => {
  // Every way a turn is left to somebody: the order, "Fight this turn" and "Fight on until something changes".
  const left: Record<string, (b: Battle) => Command | Promise<Command>> = { 'Company, strike': b => b.chosen('strike'),
    'Fight this turn': b => FightFlow.choice(b)!, 'Fight on': b => Pressing.turn(b),
    'nobody choosing, of a terminal or a spec': b => CommandCarrier.auto(b) };
  it('spends no power had once a day, that wounds its bearer, whichever way it is left to them', async () => {
    const b = Bearers.at(Bearers.fight('thief', 'brides_due'), 'a');
    // It is theirs to use, by its own row, and what the tactics would use were they asked.
    expect(b.offered.some(c => c.ability === 'brides_due')).toBe(true);
    expect(Tactics.choose(b.view, b.plain(Bearers.own(b))).ability).toBe('brides_due');
    const uses = await Promise.all(Object.entries(left).map(async ([how, by]) => [how, (await by(b)).ability]));
    expect(uses.filter(([, ability]) => ability === 'brides_due').map(([how]) => how)).toEqual([]);
  });
  it('nor does the hireling, who has no rows, nor one who fights alone', () => {
    const b = Bearers.at(Bearers.fight('thief', 'brides_due'), 'b');
    expect(b.chosen('strike').ability).not.toBe('brides_due');
    const lone = Bearers.at(Bearers.fight('thief', 'brides_due', { alone: true }), 'a');
    expect([FightFlow.choice(lone)!.ability, Pressing.turn(lone).ability]).not.toContain('brides_due');
  });
  it('casts no spell of a slot for whoever has a row for it, and leaves the hireling to judge', () => {
    const spends = (id: string) => {
      const b = Bearers.at(Bearers.fight('mage', 'magic_missile'), id);
      const slots = (list: readonly Command[]) => list.some(c => (Content.ability(c.ability)?.spell?.level ?? 0) > 0);
      return [slots(Bearers.own(b)), slots(SparedUses.by(b, Bearers.own(b)))];
    };
    expect([spends('a'), spends('b')]).toEqual([[true, false], [true, true]]);
  });
  it('tends somebody badly hurt all the same, whatever the cure is spent from', () => {
    const winds = (hurt: boolean) => {
      const b = Bearers.at(Bearers.fight('thief', 'second_wind', { hurt }), 'a');
      return SparedUses.by(b, Bearers.own(b)).some(c => c.ability === 'second_wind');
    };
    expect([winds(true), winds(false)]).toEqual([true, false]);
  });
  it('is never left with nothing to do', () => {
    const b = Bearers.at(Bearers.fight('thief', 'brides_due'), 'a');
    const only = b.legalCommands().filter(c => c.ability === 'brides_due');
    expect(SparedUses.by(b, only)).toEqual(only);
  });
});

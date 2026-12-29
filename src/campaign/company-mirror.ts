import { Battle } from '../battle';
import { Content } from '../content';
import type { Operator } from 'kyr-lang';
import type { DreamOpponent } from '../model';
import { Muster } from '../muster';
import { CreatureStore } from '../creature-store';
import type { Campaign } from './campaign';
import { CompanyCommand } from './company-command';

// Both sides are assembled from copies of the company's records. The doubles also own copies of every item.
export class CompanyMirror {
  private static fresh(id: string, used: Set<string>) {
    while (used.has(id)) { id += '_'; }
    used.add(id); return id;
  }
  // A foe brought to mind, or none, the company's own doubles (the standing glass in the world), fought as a fight in
  // the world is (Campaign.encounterBattle; DR-482): its threshold, the choice of active time or rounds, and whose
  // hands are the player's. The glass had gone straight to round one, in active time, with no Engage or Flee and no
  // word of the odds (returner-v3-3, P166; OR-12265).
  static rehearsed(campaign: Campaign, foe: DreamOpponent | undefined, seed: string): Battle {
    const { store, sides, doubles } = this.sides(campaign, foe);
    const battle = Battle.encounter(store, sides, { seed, rehearsed: true, made: true });
    battle.you = campaign.partyIds[0]; battle.offerTime = true; battle.rights = CompanyCommand.of(campaign);
    battle.doubles = doubles;
    return battle;
  }
  // What the world resolves by a rehearsal's terms: the company's own doubles in a glass, and a band met for exercise
  // (OR-13516: a straw man in a yard), who need stand nowhere.
  static readonly bouts: ReadonlySet<string> = new Set(['reflection', 'exercise']);
  static bout(campaign: Campaign, { name, args }: NonNullable<Operator['resolve']>, seed: string): Battle {
    return this.rehearsed(campaign, name === 'exercise' ? this.stood(campaign, args[0]!) : undefined, seed);
  }
  private static stood(campaign: Campaign, band: string): DreamOpponent {
    const name = campaign.module.entities.find(e => e.id === band)?.name ?? band;
    const cast = (campaign.readout.inhabitants[band] ?? []).map(id => {
      const { raceId, classId, base } = campaign.creatureStore.peek(id);
      return { raceId, level: base.level, name, ...classId ? { classId } : {} };
    });
    return { id: `band:${band}`, name, said: name, source: 'Faced', cast };
  }
  // The books' heroes, who are nobody's company: the four of them the player's to command, by rehearsal's terms; or
  // watched, both sides on the clock from the first and none of them anyone's (DR-507).
  static commanded(campaign: Campaign, foe: DreamOpponent, seed: string): Battle {
    const battle = this.rehearsed(campaign, foe, seed);
    battle.rights = new Set(campaign.partyIds);
    return battle;
  }
  static watched(campaign: Campaign, foe: DreamOpponent, seed: string): Battle {
    const { store, sides } = this.sides(campaign, foe);
    return Battle.encounter(store, sides, { seed, rehearsed: true, made: true, activeTime: true, maxTurns: 96 });
  }
  private static sides(campaign: Campaign, foe?: DreamOpponent) {
    const ours = campaign.partyIds.map(id => campaign.creatureStore.get(id));
    if (!ours.some(c => c.state.hp > 0)) { throw new Error('No one can take the field.'); }
    const ids = new Set(ours.map(c => c.id));
    const items = new Set(ours.flatMap(c => (c.state.inventory ?? []).map(i => i.id)));
    const remembered = foe?.cast ?? (foe?.body ? [{ ...foe.body, name: foe.called ?? foe.name }] : []);
    const dreamed = new Content('dream:' + (foe?.id ?? 'mirror')), whose = new Map<string, string>();
    const foes = remembered.length ? remembered.map((f, i) => dreamed.createCreature(campaign.catalog,
      this.fresh('dream_opponent_' + i, ids), { ...f, prepared: true })) : ours.map(c => {
      const other = structuredClone(c); other.id = this.fresh(`double_${c.id}`, ids);
      other.name = `${this.called(c.name, ours)}’s double`; whose.set(other.id, c.id);
      for (const item of other.state.inventory ?? []) { item.id = this.fresh(`double_${item.id}`, items); }
      return other;
    });
    return { store: new CreatureStore(campaign.catalog, [...ours, ...foes]), sides: Muster.opposed(ours, foes),
      doubles: whose };
  }
  // By the first of their names, where no one else of the company has it: "Pernel Pike's double" had taken three lines
  // of a card, and the number under it was cut (returner-v3-3, photo 023; OR-12265). One called as a thing is ("the
  // grey dog") has no first name.
  private static called(name: string, ours: readonly { name: string }[]): string {
    const first = name.split(' ')[0]!, own = first !== first.toLowerCase();
    return own && ours.filter(o => o.name.split(' ')[0] === first).length === 1 ? first : name;
  }
}

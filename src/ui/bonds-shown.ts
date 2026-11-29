import type { Campaign } from '../campaign/campaign';
import { ModuleWriter } from '../lang/index';
import { PersonWords, type Feature } from '../ports/person-words';

// A bond the company holds: someone whose standing with it the world has raised (data/rules/bonds.kyr), said by their
// name, the one word they are said by (their most marked feature, their wealth read from their purse) and the step
// their standing has come to. The book's fifth tier, bonds (doc/design/arcana-2026-11-29.md: "the people and oaths the
// character holds"), on the character's own page in every client, from these rows.
export interface BondRow { id: string; name: string; word: string; step: string; standing: number;
  // The sentence the page says it in: "Samwise, devout: trusted".
  line: string }
export class BondsShown {
  // The screen's (Screen.bonds), where the company holds any.
  static shown(campaign: Campaign): { bonds?: BondRow[] } {
    const bonds = this.of(campaign);
    return bonds.length ? { bonds } : {};
  }
  static of(campaign: Campaign): BondRow[] {
    const world = campaign.world, company = campaign.playerActor;
    if (!company || !world.measures('standingWith')) { return []; }
    return world.measured('standingWith').filter(m => m.call.args[1] === company && m.value > 0).map(m => {
      const id = m.call.args[0]!, name = campaign.module.entities.find(e => e.id === id)?.name.split(', ')[0] ?? id;
      const word = this.word(campaign, id), step = PersonWords.standing(m.value);
      return { id, name, word, step, standing: m.value, line: `${name}${word ? `, ${word}` : ''}: ${step}` };
    });
  }
  // The one word someone is said by, from what the world holds of them now.
  static word(campaign: Campaign, id: string): string {
    const world = campaign.world;
    // (The rules' entities are the installation's: feature_faith is region__feature_faith in a drawn world.)
    const grades: Partial<Record<Feature, number>> = world.measures('grade') ? Object.fromEntries(world.measured('grade')
      .filter(m => m.call.args[0] === id && m.value > 0)
      .map(m => [/feature_(\w+)$/.exec(m.call.args[1] ?? '')?.[1] ?? '', m.value])) : {};
    const coin = world.measures('quantity') ? world.number(ModuleWriter.call('quantity', id, 'gold')) : undefined;
    return PersonWords.said(grades, coin);
  }
}

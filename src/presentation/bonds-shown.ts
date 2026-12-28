import type { CampaignView } from '../campaign-view';
import { VoiceContext } from '../narrative/voice-context';
import { PersonWords } from '../ports/person-words';
import { Roles } from '../ports/roles';
import { CampaignReading } from './campaign-reading';
import { Knowing } from './knowing';
import { MechanicsText } from './mechanics-text';

// A bond the company holds: someone whose standing with it the world has raised (data/rules/bonds.kyr), said by their
// name, the one word they are said by (their most marked feature, their wealth read from their purse) and the step
// their standing has come to. The book's fifth tier, bonds
// (doc/design/arcana-2026-11-29.md (archived: docs-prune-2026-12-28): "the people and oaths the
// character holds"), on the character's own page in every client, from these rows.
export interface BondRow { id: string; name: string; word: string; step: string; standing: number;
  // The sentence the page says it in, with what they are at heart: "Samwise, devout, a healer at heart: trusted".
  line: string }
export class BondsShown {
  // The screen's (Screen.bonds), where the company holds any.
  static shown(campaign: CampaignView): { bonds?: BondRow[] } {
    const bonds = this.of(campaign);
    return bonds.length ? { bonds } : {};
  }
  static of(campaign: CampaignView): BondRow[] {
    const company = campaign.playerActor;
    if (!company) { return []; }
    return Knowing.standingWith(campaign, company).map(m => {
      const id = m.call.args[0]!, name = campaign.module.entities.find(e => e.id === id)?.name.split(', ')[0] ?? id;
      const word = this.word(campaign, id), step = PersonWords.standing(m.value);
      const role = CampaignReading.role(campaign, id), heart = role ? `, ${MechanicsText.an(Roles.named(role))} at heart` : '';
      return { id, name, word, step, standing: m.value, line: `${name}${word ? `, ${word}` : ''}${heart}: ${step}` };
    });
  }
  // The one word someone is said by, from what the world holds of them now.
  static word(campaign: CampaignView, id: string): string {
    const grades = Knowing.grades(campaign, id), coin = Knowing.coin(campaign, id);
    return PersonWords.said(grades, coin, VoiceContext.manner(campaign, id));
  }
}

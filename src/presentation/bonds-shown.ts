import { ModuleWriter, ObservationText } from 'kyr-lang';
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
    const held = Knowing.standingWith(campaign, company).map(m => ({ id: m.call.args[0]!, value: m.value }));
    const acts = this.acts(campaign, company), once = [...acts.keys()].filter(id => !held.some(h => h.id === id));
    // Whoever did something for the company before the life began knows it, whatever has come of it since.
    return [...held, ...once.map(id => ({ id, value: 0 }))].map(({ id, value }) => {
      const name = campaign.module.entities.find(e => e.id === id)?.name.split(', ')[0] ?? id;
      const word = this.word(campaign, id), step = PersonWords.standing(acts.has(id) ? Math.max(1, value) : value);
      const role = CampaignReading.role(campaign, id), heart = role ? `, ${MechanicsText.an(Roles.named(role))} at heart` : '';
      return { id, name, word, step, standing: value, line: `${name}${word ? `, ${word}` : ''}${heart}: ${step}${acts.get(id) ?? ''}` };
    });
  }
  // How they come to know the company, where the record keeps an act of theirs that was done to it (its doneBy):
  // "Four years ago, Finnan served in the same company as you".
  private static acts(campaign: CampaignView, company: string): Map<string, string> {
    const w = campaign.world, done = w.relates('doneTo') ? w.related('doneTo').filter(r => r.args[1] === company) : [];
    return new Map(done.flatMap(({ args: [act] }) => w.related('doneBy', act!).map(r => [r.args[1]!,
      `. ${PersonWords.ago(w.number(ModuleWriter.call('doneAgo', act!)))}, ${ObservationText.label(w, act!)}`] as const)));
  }
  // The one word someone is said by, from what the world holds of them now.
  static word(campaign: CampaignView, id: string): string {
    const grades = Knowing.grades(campaign, id), coin = Knowing.coin(campaign, id);
    return PersonWords.said(grades, coin, VoiceContext.manner(campaign, id));
  }
}

import type { CampaignView } from '../campaign-view';
import { Attending } from '../presentation/attending';
import { ChoiceKind } from '../presentation/choice-kind';
import type { Choice } from '../presentation/choice-list';
import { Knowing } from '../presentation/knowing';
import type { Leaf } from '../presentation/fold';
import type { Frame } from '../creation/protocol';
import type { MenuNode } from './menu-tree';
import { type PlaceAsked, PlaceQuestion } from './place-question';
import { RowLit } from './row-lit';

// The way on from a talk (OR-13285), where its page has a row to spare: the row the place's page would light were the
// talk over, and its marks there. To do it ends the talk (TalkOver), so that the company goes on at one press, where it
// had taken its leave first. The aim's setting out across the country is one, though it is the map that takes it: a
// widow's price taken, her page had held "Leave it there…" alone, in the gold of the way to the mound (DR-611). None
// where the place has nothing safe to light but what is theirs, a page to turn, or an hour to wait that no aim asks
// for: the talk is then left for the place's own rows alone (TalkQuestion.away). None, too, where that row is with
// somebody else: among what is said to one person it had read as one more thing to say, and the next page was another's
// (the owner, 29 December: "I can select an option and suddenly I'm talking to someone else"; OR-13617). They are met
// on the place's page, a press of the × away. And where whoever it was with has kept back a question of their own (one
// breath holds one turn: OR-14094), it is to talk to them, which has them put it (OR-14234).
export interface Onward { row: Choice; leaves: Leaf[] }
export class TalkOnward {
  static of(frame: Pick<Frame, 'screen' | 'leaf'>, menu: MenuNode, who: string,
    campaign?: CampaignView): { place: PlaceAsked; row: string } | undefined {
    const place = PlaceQuestion.of({ ...frame, menu }, 0);
    if (!place) { return undefined; }
    const asks = campaign && Knowing.greeted(campaign, who) && place.rows.find(r => r.command === `talk_to(${who})`);
    if (asks) { return { place, row: asks.id }; }
    const theirs = new Set(Attending.all(menu.scene.subjects.find(s => s.id === who)?.choices ?? [])
      .flatMap(c => [c.id, ...c.command ? [c.command] : []]));
    const rows = place.rows.filter(r => !!r.command && (!/^(?:view|focus:(?!talk:))/.test(r.command)
      || (r.command.startsWith('view:map:') && RowLit.bears(place, r, 'undertaking')))
      && !theirs.has(r.id) && !theirs.has(r.command)
      && (!ChoiceKind.waits.has(r.does ?? '') || RowLit.bears(place, r, 'undertaking')));
    const row = RowLit.safest({ ...place, rows });
    return row && !this.another(menu, who, row) ? { place, row: row.id } : undefined;
  }
  // Whether a row is a talk with, or an act of, somebody other than whom this talk is with.
  private static another(menu: MenuNode, who: string, row: Choice): boolean {
    return /^(?:talk_to\(|focus:talk:)/.test(row.command ?? '')
      || menu.scene.subjects.some(s => s.kind === 'person' && s.id !== who
        && Attending.all(s.choices).some(c => c.id === row.id || !!c.command && c.command === row.command));
  }
  // Whether to take leave of somebody is itself an answer: they have asked something of the company, and wait.
  static answers(campaign: CampaignView | undefined, who: string, replies: readonly Choice[]): boolean {
    return !!campaign && Knowing.of(campaign).asks(who)
      || Attending.all([...replies]).some(c => !!c.answer || !!c.awaited);
  }
}

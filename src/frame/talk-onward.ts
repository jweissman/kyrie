import { ModuleWriter } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { Attending } from '../presentation/attending';
import type { Choice } from '../presentation/choice-list';
import type { Leaf } from '../presentation/fold';
import type { Frame } from '../creation/protocol';
import type { MenuNode } from './menu-tree';
import { type PlaceAsked, PlaceQuestion } from './place-question';
import { RowLit } from './row-lit';

// The way on from a talk (OR-13285), where its page has a row to spare: the row the place's page would light were the
// talk over, and its marks there. To do it ends the talk (TalkOver), so that the company goes on at one press, where it
// had taken its leave first. None where the place has nothing safe to light but what is theirs, a page to turn, or an
// hour to wait that no aim asks for: the talk is then left for the place's own rows alone (TalkQuestion.away).
export interface Onward { row: Choice; leaves: Leaf[] }
export class TalkOnward {
  static of(frame: Pick<Frame, 'screen' | 'leaf'>, menu: MenuNode, who: string): { place: PlaceAsked; row: string } | undefined {
    const place = PlaceQuestion.of({ ...frame, menu }, 0);
    if (!place) { return undefined; }
    const theirs = new Set(Attending.all(menu.scene.subjects.find(s => s.id === who)?.choices ?? [])
      .flatMap(c => [c.id, ...c.command ? [c.command] : []]));
    const rows = place.rows.filter(r => !!r.command && !/^(?:view|focus:(?!talk:))/.test(r.command)
      && !theirs.has(r.id) && !theirs.has(r.command)
      && (!/^wait(?:_\w+)?(?:\(|$)/.test(r.command) || RowLit.bears(place, r, 'undertaking')));
    const row = RowLit.safest({ ...place, rows });
    return row && { place, row: row.id };
  }
  // Whether to take leave of somebody is itself an answer: they have asked something of the company, and wait.
  static answers(campaign: CampaignView | undefined, who: string, replies: readonly Choice[]): boolean {
    const world = campaign?.world, asks = !!world?.relates('asks')
      && world.test(ModuleWriter.call('asks', who, campaign!.playerActor ?? 'party'));
    return asks || Attending.all([...replies]).some(c => !!c.answer || !!c.awaited);
  }
}

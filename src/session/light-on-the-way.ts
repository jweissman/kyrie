import type { CampaignView } from '../campaign-view';
import type { CampaignEvent } from '../record';
import { AimAnswer } from '../presentation/aim-answer';
import { ChoiceList } from '../presentation/choice-list';
import { ItemUses } from '../presentation/item-uses';
import { PlayerFrame } from '../presentation/player-frame';
import { ScreenModel } from '../ui/screen-model';

// The light a company goes by has gone out on a journey, and it carries another: whoever set out by a light means to
// go on by one, so the next is lit there, as the page would first have led to it, and the journey goes on. Three times
// in one play a walk of four rooms had stopped at the second to ask for that one press (impatient-presser-v3-14, P45,
// P76 and P104; OR-13689). A thing carried alone, never a spell, whose casting is the caster's to spend; nor one whose
// lighting the page would ask about first (it could begin a fight). The first light of a way into the dark is still
// the player's to light: none had gone out.
export class LightOnTheWay {
  // The next to light, as the page orders them (Kindling: a lantern filled, then the brightest), by its row.
  static next(campaign: CampaignView): { command: string; said: string; act: string } | undefined {
    const choice = ChoiceList.explore(ScreenModel.build(campaign)).flatMap(s => s.choices)
      .find(c => c.kindles && ItemUses.lights.test(c.command ?? ''));
    const row = choice && !AimAnswer.risky({ marks: choice.marks ?? [] })
      ? PlayerFrame.of(campaign).row(choice.command!) : undefined;
    return row && { command: row.choice.id, said: choice!.label, act: row.action.id };
  }
  // What its lighting tells, for a telling of the journey by its last leg (Travel.way).
  static told({ response }: CampaignEvent): { text: string; own: true; kept: true }[] {
    return response ? [{ text: response, own: true, kept: true }] : [];
  }
}

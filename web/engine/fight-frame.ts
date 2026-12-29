import type { Battle } from '../../src/battle';
import type { Campaign } from '../../src/campaign/campaign';
import type { CombatEvent } from '../../src/model';
import type { Pressing } from '../../src/pressing';
import type { CombatScreen, MemberRow } from '../../src/presentation/screen-types';
import { FoesCalled } from '../../src/presentation/foes-called';
import { CompanyPortraits } from '../../src/paintings/company-portraits';
import { CombatModel } from '../../src/ui/combat-model';
import { FightStopped } from '../../src/ui/fight-stopped';
import type { Face } from '../../src/ports/presentation-resources';
import { Portraits } from '../../src/ui/portraits';
import type { FightFlow } from './fight-flow';

// The company a fight is drawn with; called: what everyone in it is called, where that is not as the world calls them
// (BandNames): a foe the company only brings to mind; faces, said: the likeness of whoever in it the world does not
// hold, and the words (he, she) one the world says nothing of is spoken of in.
export interface Drawn { campaign: Campaign; party: readonly MemberRow[]; called?: ReadonlyMap<string, string>;
  faces?: ReadonlyMap<string, Face>; said?: ReadonlyMap<string, string> }

// A fight as a frame holds it (Frame.combat), as a turn of it waits on the player and once it has ended: one drawing
// for a fight in the world and for one rehearsed.
export class FightFrame {
  constructor(private readonly pressed: Pressing, private readonly flow: FightFlow) {}
  waits(battle: Battle, drawn: Drawn): CombatScreen {
    const { called, faces, said } = FightFrame.cast(drawn);
    return FightStopped.waits(CombatModel.build(battle, called, faces, { said, quick: true,
      moving: this.flow.running }), battle, this.pressed, called);
  }
  // told: what the fight's command recorded, or, of none, its own record.
  static ended(battle: Battle, told: CombatEvent[], drawn: Drawn): CombatScreen {
    return CombatModel.ended(battle, told, this.cast(drawn));
  }
  private static cast({ campaign, party, called = FoesCalled.of(campaign), faces: others, said: spoken }: Drawn) {
    // The company's own by their one face, as on their pages and on the scene (Portraits.member, OR-1070). A foe who is
    // someone by their own likeness, as the company is (M19-78).
    const faces = new Map([...Portraits.foes(campaign), ...others ?? [], ...Portraits.company(party)]);
    // The words each of the company is spoken of in, for what they say and do in a fight (see Barks).
    const said = new Map(party.flatMap(m => {
      const words = spoken?.get(m.id) ?? (m.ref && CompanyPortraits.spoken(campaign, m.ref));
      return words ? [[m.id, words] as const] : [];
    }));
    return { called, faces, said };
  }
}

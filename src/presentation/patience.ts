import type { CampaignView } from '../campaign-view';
import type { Screen } from './screen-types';
import { Words } from './words';
import { ModuleWriter, ObservationText, type Operator } from 'kyr-lang';
import { Engagement } from './engagement';

// Who is warning the company off where it stands, and how long they will wait: the rest of this watch, however many
// small things are done in it (data/rules/inhabitants.kyr, temper_closes). It was spent silently, by reading and
// looking, until they came on (the play-structure investigation's PT-39; the register's CMB-13).
export class Patience {
  // also: the others warning it off there too (three dangers at one door), each a threat the company answers (OR-163).
  // With it, what the company is engaged in that is not a threat (see Engagement): both hold it where it stands.
  static of(campaign: CampaignView, minutes = 0): Pick<Screen, 'engaged'> & { warned?: { by: string; left: number;
    id: string; also?: string[]; toward?: string[] }; } {
    return { ...this.warning(campaign, minutes), ...Engagement.of(campaign) };
  }
  private static warning(campaign: CampaignView, minutes: number): { warned?: { by: string; left: number; id: string;
    also?: string[]; toward?: string[] }; } {
    const world = campaign.world, company = campaign.playerActor, here = company && world.one('at', company);
    // None to a company that has fallen: the barrow-king had given a dead warrior ten minutes (AB-04).
    if (!here || !world.relates('warned') || !campaign.running) { return {}; }
    const now = world.number(ModuleWriter.call('watch', 'clock'));
    const all = world.related('warned').map(r => r.args).filter(([g, c]) => c === company && world.one('at', g!) === here)
      .map(([g]) => g!).filter(g => this.standing(world, g, company) && this.closes(world, g, here)
        && world.number(ModuleWriter.call('patience', g)) > now);
    const by = all[0];
    if (!by) { return {}; }
    const toward = campaign.module.actions.filter(a => Patience.toward(a, by)).map(a => a.id);
    const watches = world.number(ModuleWriter.call('patience', by)) - now, also = all.slice(1);
    return { warned: { by: ObservationText.label(world, by), left: watches * 10 - minutes, id: by,
      ...also.length ? { also } : {}, ...toward.length ? { toward } : {} } };
  }
  // An act put to whoever warns, by what it does and not by its words: theirs to answer (its speaker), or one that
  // leaves something of theirs changed whichever way it goes (a scene's act names no one it is put to: "Tell Morrow he
  // has no right to the mill" had read "Captain Morrow will not wait for it", careful-reader-v3-8, #58: OR-10878). One
  // with nothing to fail at goes one way (six coin for the lantern's loan had read "the Tallymen on watch will not wait
  // for it, and it means a fight", said of the coin that has them stand aside: OR-11102, s7's commoner).
  private static toward(a: Operator, by: string): boolean {
    return a.speaker === by || (this.changes(a.success, by) && (!a.resolve || this.changes(a.failure, by)));
  }
  private static changes(changes: Operator['success'], by: string): boolean {
    return changes.some(c => c.call.args[0] === by);
  }
  // Whether a try put to whoever warns, failed, brings them on: it takes the last of their patience.
  static stakes(campaign: CampaignView, action: Operator, minutes = 0): boolean {
    const warned = action.resolve?.name === 'check' ? this.warning(campaign, 0).warned : undefined;
    return !!warned?.toward?.includes(Patience.base(action.id)) && Math.max(minutes, 1) >= warned.left;
  }
  private static base(command: string): string { return command.split('(')[0]!; }
  // Only one who could still come on: a robbers' captain dead on the floor had gone on giving the company seven
  // minutes (round 5), as the rules' warning stands until it is spent (temper_closes asks able, not routed).
  // Nor one who now lets the company be (the old drain's centipede, kept to the cold side of: tolerates), as the
  // rules' warning closes only on one it does not tolerate (temper_closes), and no engagement stands (OR-163).
  // Nor one made peaceable (the gallery's eels, stranded at the ebb), who comes on at no one (temper_closes).
  private static standing(world: CampaignView['world'], g: string, company: string): boolean {
    return this.holds(world, 'able', g) && !this.holds(world, 'routed', g) && !this.holds(world, 'peaceable', g)
      && !(world.relates('tolerates') && world.test(ModuleWriter.call('tolerates', g, company)));
  }
  // Nor a defensive one away from its lair, which comes on only there (temper_defends): the Patient Star's Delver,
  // drilling under the Tip's floor with no lair, had held the company from a word with the Masons over it.
  private static closes(world: CampaignView['world'], g: string, here: string): boolean {
    const defensive = world.relates('temperament') && world.test(ModuleWriter.call('temperament', g, 'temper_defensive'));
    return !defensive || (world.relates('lair') && world.test(ModuleWriter.call('lair', g, here)));
  }
  private static holds(world: CampaignView['world'], name: string, g: string): boolean {
    return world.relates(name) && world.test(ModuleWriter.call(name, g));
  }
  // Whether an act spends the patience of whoever warns the company, the one reading every client's mark of it ("will
  // not wait for it") is drawn by: done here, not toward them, over at least the minutes left (anything takes its
  // minute). A way out is none: gone, the warning is let go (inhabitants.kyr's temper_let_go), and "will not wait for
  // it" beside the way to the adit had told of a charge going off that never did (impatient-presser-v3-1, P68).
  static spends(screen: Pick<Screen, 'warned' | 'exits'>,
    act: { id: string; command?: string; minutes?: number; does?: string }): boolean {
    const warned = screen.warned;
    if (!warned || !act.command) { return false; }
    const toward = !!warned.id && new RegExp(`[(,]${warned.id}[,)]`).test(act.command)
      || !!warned.toward?.includes(Patience.base(act.command));
    const away = Patience.leaving.has(act.does ?? '') || screen.exits.some(e => act.id === e.id);
    return !toward && !away && Math.max(act.minutes ?? 0, 1) >= warned.left;
  }
  // The acts that take the company away from where it was warned, by what they do (Choice.does).
  static readonly leaving: ReadonlySet<string> = new Set(['go', 'travel', 'journey']);
  // What a choice that takes them past their patience says beside it.
  // Of the wait itself, "Stand your ground", what it does: what that did which an attack did not, neither the row nor
  // its why had said (careful-reader-v3-16, P78, P79; OR-13464).
  static note({ warned, people }: Pick<Screen, 'warned' | 'people'>, command?: string): string {
    const { by, id } = warned!;
    return command !== 'wait' ? `${Words.upper(by)} will not wait for it`
      : `You wait for ${Words.definite(by)} to ${people.find(p => p.id === id)?.device ? 'go off' : 'come at you'}`;
  }
}

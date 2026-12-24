import { EntityIndex, Spatial } from 'kyr-lang';
import type { Battle } from '../../src/battle';
import type { CampaignView } from '../../src/campaign-view';
import { DangerSense } from '../../src/presentation/danger-sense';
import { PlaySession, type CombatController } from '../../src/session/play-session';

// A fight a led life met (OR-11140): on which move, over what ground (town, site, open country), whether after dark,
// whom with, what the page called it as it began and whether a row had said a fight lay there before; what part of the
// company's hit points it took, and how it ended; and whether it gave experience or not.
export interface Fought {
  move: number; place: string; ground: 'town' | 'site' | 'open'; night?: true; foes: string[]; danger: string;
  said?: string; cost: number; outcome: string; gave?: true;
}
interface Begun { battle: Battle; hp: number; of: number; fight: Fought }

// The fights of a life as it is walked: read as the company's own tactics fight them, moving nothing in them.
export class MetFights {
  readonly met: Fought[] = [];
  private now?: Begun;
  move = 0;
  // What the row about to be taken says of a fight along it, if anything.
  said: string | undefined;
  constructor(private readonly c: Pick<CampaignView, 'world' | 'module' | 'elapsed'>) {}
  readonly fights: CombatController = battle => {
    if (this.now?.battle !== battle) { this.over(); this.begun(battle); }
    return PlaySession.auto(battle);
  };
  private static hp(battle: Battle): number {
    return this.ours(battle).reduce((n, f) => n + Math.max(0, f.hp), 0);
  }
  private static ours(battle: Battle) { return battle.state.combatants.filter(f => f.team === 'fighters'); }
  private begun(battle: Battle): void {
    const place = this.c.world.one('at', 'party') ?? '', lost = battle.events.reduce((n, e) =>
      n + (e.type === 'damage' && MetFights.ours(battle).some(f => f.id === e.target) ? e.amount : 0), 0);
    this.now = { battle, hp: MetFights.hp(battle) + lost, of: MetFights.ours(battle).reduce((n, f) => n + f.maxHp, 0),
      fight: { move: this.move, place, ground: this.ground(place), ...this.dark() ? { night: true as const } : {},
        foes: [...new Set(battle.state.combatants.filter(f => f.team !== 'fighters')
          .map(f => f.raceId === 'human' ? `human ${f.classId ?? ''}`.trim() : f.raceId))],
        danger: DangerSense.alone(battle).danger, ...this.said ? { said: this.said } : {}, cost: 0, outcome: '' } };
  }
  // The fight under way, done: what it took, and what came of it.
  over(): void {
    const { now } = this;
    this.now = undefined;
    if (!now) { return; }
    const { battle, fight } = now, end = battle.events.findLast(e => e.type === 'end');
    const took = Math.max(0, now.hp - MetFights.hp(battle));
    this.met.push({ ...fight, cost: Math.round((100 * took) / Math.max(1, now.of)),
      outcome: end?.type === 'end' ? `${end.outcome ?? 'none'} ${end.reason}` : 'broken off',
      ...battle.events.some(e => e.type === 'gain') ? { gave: true as const } : {} });
  }
  private dark(): boolean { return this.c.world.test({ kind: 'call', name: 'dark', args: [] }); }
  private ground(place: string): Fought['ground'] {
    const kinds = Spatial.ancestry(EntityIndex.of(this.c.module.entities).byId, place).map(e => e.space?.kind);
    return kinds.includes('site') ? 'site' : kinds.includes('settlement') ? 'town' : 'open';
  }
  // One easily won and costing nothing is a line of the telling, and no fight met (OR-11031, OR-11133).
  static counted(f: Fought): boolean { return f.danger !== 'slight' || f.cost > 0; }
}

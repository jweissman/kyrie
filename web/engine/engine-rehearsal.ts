import type { PlaySession } from '../../src/session/play-session';
import type { Request } from '../../src/creation/protocol';
import { PresentationResources } from '../../src/ports/presentation-resources';
import { CompanyMirror } from '../../src/campaign/company-mirror';
import type { DreamOpponent } from '../../src/model';
import { DreamOpponents } from '../../src/campaign/dream-opponents';
import { CompanyRehearsal } from '../../src/ui/company-rehearsal';
import { DreamBook } from '../../src/ui/dream-book';
import type { RehearsalPage } from '../../src/presentation/rehearsal-view';

interface Desk {
  session: PlaySession; revision: number; foes: DreamOpponent[]; page: RehearsalPage;
  foe?: DreamOpponent; trial?: CompanyRehearsal;
}
type Move = Extract<Request, { kind: 'rehearsal' }>;
export class EngineRehearsal {
  private serial = 0;
  private current?: Desk;
  private learned?: PlaySession;
  constructor(private readonly kept?: () => void, private readonly wake?: () => void) {}
  close() { this.current?.trial?.close(); this.current = undefined; }
  take(session: PlaySession | undefined, r: Move): RehearsalPage | null {
    return session?.campaign.within(() => this.move(session, r)) ?? null;
  }
  private move(s: PlaySession, r: Move): RehearsalPage | null {
    if (this.current?.session !== s || this.current.revision !== s.revision) { this.close(); }
    const desk = this.current;
    if (r.move === 'memories' && r.bout === undefined && !desk) { return this.open(s); }
    if (!desk || desk.page.bout !== r.bout) { return null; }
    if (r.move === 'leave') {
      this.close();
      if (this.learned === s) { this.learned = undefined; this.wake?.(); }
      return null;
    }
    const p = desk.page;
    if (p.revision !== r.revision || !(p.rows.some(c => c.id === 'trial:' + r.move)
      || r.move === 'pulse' && p.running)) { return p; }
    if (r.move === 'memories') { return this.open(s); }
    if (r.move.startsWith('foe:') || r.move === 'again') {
      const foe = r.move === 'again' ? desk.foe : desk.foes.find(f => f.id === r.move.slice(4));
      return foe ? this.open(s, foe) : p;
    }
    if (desk.foe && (r.move === 'start-strike' || r.move === 'start-hold')) {
      const { battle, rights } = CompanyMirror.of(s.campaign, desk.foe);
      desk.trial = new CompanyRehearsal(battle, rights, r.move === 'start-hold' ? 'hold' : 'strike',
        { bout: ++this.serial, foe: desk.foe, rank: DreamBook.rank(s.campaign.dreamLessons.length) });
      return desk.page = desk.trial.show();
    }
    if (!desk.trial) { return p; }
    const next = desk.trial.take(r.move, p.revision);
    if (next.outcome) {
      const learned = desk.trial.finish(s.finishDream.bind(s));
      const award = learned ? 'Earned 1 dream XP.' : desk.trial.withdrew
        ? 'The company withdrew before the lesson was complete.' : 'Lesson already learned.';
      next.study = award + ' ' + DreamBook.study(s.campaign.dreamLessons.length);
      if (learned && s.campaign.dreamLessons.length === 1) { next.study += '. In dreams you can now read an opponent’s next intention.'; }
      if (learned && s.campaign.dreamLessons.length === 3) {
        next.study += '. A standing glass you have beaten can teach one of you Whim.';
      }
      desk.revision = s.revision;
      if (learned) { this.learned = s; this.kept?.(); }
    }
    return desk.page = next;
  }
  private open(session: PlaySession, foe?: DreamOpponent) {
    this.close();
    const foes = DreamOpponents.of(session.campaign);
    const page = DreamBook.page(++this.serial, foes, session.campaign.dreamLessons, foe);
    const race = foe?.body?.raceId ?? foe?.cast?.[0]?.raceId;
    if (race) { page.plate = PresentationResources.creaturePortraits().face(session.campaign.catalog, race)?.medium; }
    this.current = { session, foes, page, revision: session.revision, ...foe ? { foe } : {} };
    return page;
  }
}

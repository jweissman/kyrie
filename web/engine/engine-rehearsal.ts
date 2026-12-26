import type { PlaySession } from '../../src/session/play-session';
import type { Request } from '../../src/creation/protocol';
import { CompanyMirror } from '../../src/campaign/company-mirror';
import { CompanyRehearsal } from '../../src/ui/company-rehearsal';

export class EngineRehearsal {
  private serial = 0;
  private current?: { session: PlaySession; revision: number; trial: CompanyRehearsal };
  close() { this.current?.trial.close(); this.current = undefined; }
  take(session: PlaySession | undefined, r: Extract<Request, { kind: 'rehearsal' }>) {
    if (!session) { return null; }
    return session.campaign.within(() => this.move(session, r));
  }
  private move(session: PlaySession, r: Extract<Request, { kind: 'rehearsal' }>) {
    if (this.current?.session !== session || this.current.revision !== session.revision) { this.close(); }
    if (r.move === 'start-hold' || r.move === 'start-strike') {
      this.close();
      const { battle, rights } = CompanyMirror.of(session.campaign);
      const trial = new CompanyRehearsal(battle, rights, r.move === 'start-hold' ? 'hold' : 'strike', ++this.serial);
      this.current = { session, revision: session.revision, trial }; return trial.show();
    }
    const trial = this.current?.trial;
    if (!trial || trial.bout !== r.bout) { return null; }
    if (r.move === 'leave') { this.close(); return null; }
    return trial.take(r.move, r.revision ?? -1);
  }
}

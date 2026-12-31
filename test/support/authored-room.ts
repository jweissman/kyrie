import { CompanyChoices } from '../../src/campaign/company-choices';
import { NodeBundleSource } from '../../src/campaign/node-bundle-source';
import { PlaySetup } from '../../src/cli/service/play-setup';
import type { PlayService } from '../../src/cli/service/play-service';
import { RoomOpening } from '../../src/cli/service/room-opening';
import type { SessionRepository } from '../../src/cli/service/session-repository';
import { PlaySession } from '../../src/session/play-session';

type Members = Extract<Parameters<typeof PlaySession.starting>[3], unknown[]>;
// A room on an authored campaign, written as the service writes one: rooms were begun so until DR-675, no operation
// begins one now, and one begun is taken up again as any other. A spec plays what is authored there through the
// service, its company the campaign's own unless it is given.
export class AuthoredRoom {
  static async open(service: PlayService, id: string, asked: { campaign: string; seed?: string; party?: Members })
    : Promise<{ manifest: { moduleDigest?: string; company?: { id: string }[] } }> {
    const { campaign, seed = 's0', party } = asked, repository = Reflect.get(service, 'repository') as SessionRepository;
    const refused = party?.map(m => CompanyChoices.refused(m)).find(Boolean);
    if (refused) { throw new Error(refused); }
    const session = await PlaySession.start(campaign, seed, NodeBundleSource.shared, party);
    await RoomOpening.write(id, { session, prepared: session.campaign.copy(),
      manifest: PlaySetup.manifest(session, { campaign, specified: ['campaign'], generated: [] }) }, repository);
    return await service.call({ operation: 'resume_session', input: { sessionId: id } }, { role: 'dm' }) as
      { manifest: { moduleDigest?: string; company?: { id: string }[] } };
  }
}

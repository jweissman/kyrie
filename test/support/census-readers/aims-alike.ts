import { KyrObjectives } from 'kyr-lang';
import { Undertakings } from '../../../src/presentation/undertakings';
import { CensusReader, type Turn } from './census-reader';

// The court's aims (lang5-1201 item 4: KyrObjectives) are the host's.
export class AimsAlike extends CensusReader {
  override done({ s, line }: Turn) {
    const c = s.campaign, host = Undertakings.held(c).map(o => o.id);
    const court = KyrObjectives.held(c.world).map(o => o.id);
    if (court.join() !== host.join()) {
      this.wrong.push(`${line}: the host ${host.join(', ')}, the reference ${court.join(', ')}`);
    }
    this.looked += court.length;
  }
}

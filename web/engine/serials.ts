import type { Operator } from 'kyr-lang';
import fever from '../../data/serial/a-fever-on-the-green.json';
import type { CampaignEvent } from '../../src/record/command-event';
import { SerialStage, type Episode, type Serial } from '../../src/presentation/serial';

// The episodes there are (data/serial, one file each as scripts/teleplay.ts writes them), the first the title's own.
export class Serials {
  private static readonly episodes = [fever as Episode];
  static of(id?: string): Serial | undefined {
    const episode = id ? Serials.episodes.find(e => e.id === id) : Serials.episodes[0];
    return episode && SerialStage.of(episode);
  }
  // The episode an act put on (DR-393): one done that writes someone has viewed it, by the entity's own name in its
  // module (viewed(actor, a_fever_on_the_green)), whatever its installation stores it by.
  static shown(at: { operator(id: string): Operator | undefined }, event?: Pick<CampaignEvent, 'action' | 'result'>):
    { serial?: string } {
    const act = event?.result === 'success' ? at.operator(event.action) : undefined;
    const seen = act?.success.find(c => Serials.own(c.call.name) === 'viewed')?.call.args[1];
    const episode = seen && Serials.episodes.find(e => e.id === Serials.own(seen));
    return episode ? { serial: episode.id } : {};
  }
  private static own(name: string): string { return name.split('__').at(-1)!; }
}

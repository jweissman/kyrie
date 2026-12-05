import { DoableJourneys } from '../../src/presentation/doable-journeys';
import type { Screen } from '../../src/presentation/screen-types';
import type { Frame } from '../../src/creation/protocol';
import type { EngineHost } from '../../web/engine/engine-host';

// What a walker takes is a row some client draws (the owner, 2 December: one projection; OR-7280): never a journey
// across the hex nor a way walked into another hex while no map is carried, which no client draws (DoableJourneys:
// undrawn). The walkers had walked the kin and debt openings and the dragon's lead across the hex where a player could
// not; now such a step fails the walk where it is taken, saying so.
export class Walked {
  static drawn(screen: Screen, command: string): void {
    if (DoableJourneys.undrawn(screen, { command })) {
      throw new Error(`A walker took a row no client draws (OR-7280): ${command} at ${screen.place.id}, no map carried`);
    }
  }
  // An act through the page's host, a fight it opens fought on by the company's tactics, a turn at a time as the page
  // answers them ({kind: 'fight'} with no choice; OR-7735). The host's perform waits on the page through a fight, as
  // the protocol says: a walker that sent nothing had waited forever. Answered, not refused, so that a walk goes on
  // through a fight as a player's would; an act still unsettled after `rounds` answers fails the walk, saying where.
  static async fought(host: EngineHost, command: string, rounds = 500): Promise<Frame> {
    let done = false, failed: unknown;
    // A way walked across the country is a journey (travel:), its legs' fights the page's as any act's.
    const asked = command.startsWith('travel:') ? { kind: 'travel' as const, destination: command.slice(7) }
      : { kind: 'perform' as const, command };
    const act = (host.handle(asked) as Promise<Frame>)
      .then(x => { done = true; return x; }, e => { done = true; failed = e; return undefined; });
    for (let n = 0; !done; n++) {
      if (n >= rounds) { throw new Error(`A walker's act never settled (OR-7735): ${command}, ${rounds} fight turns`); }
      await new Promise(r => setTimeout(r, 5));
      if (!done) { await host.handle({ kind: 'fight' }); }
    }
    const f = await act;
    if (!f) { throw failed; }
    return f;
  }
}

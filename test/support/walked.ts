import { DoableJourneys } from '../../src/presentation/doable-journeys';
import type { Screen } from '../../src/presentation/screen-types';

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
}

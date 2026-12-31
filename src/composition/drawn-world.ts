import type { BundleSource } from '../campaign/bundle-source';
import { Stopwatch } from '../stopwatch';
import { PlaySession, type Drawn } from '../session/play-session';
import { WorldAssembler } from '../world/world-assembler';
import { Frontier } from '../world/frontier';
import { AwaitedStagings } from '../campaign/awaited-stagings';
import { CountryDesigns } from '../world/country-design';
import type { CountryCache } from '../campaign/country-cache';

// A generated world drawn again from its seed and what it was drawn for (the company, the country's terrain, the
// origin, someone who died there before): the same world, so that a transcript of play in it can be replayed in the
// terminal as in the browser, past its march-stones too. The browser draws it by the same options.
export class DrawnWorld {
  static options(drawn: Drawn): Parameters<typeof WorldAssembler.assemble>[2] {
    return { ...CountryDesigns.ask(drawn.country, drawn.terrain), party: drawn.party,
      ...drawn.origin ? { origin: drawn.origin } : {}, ...drawn.memorial ? { memorial: drawn.memorial } : {},
      ...drawn.standing ? { standing: drawn.standing } : {}, ...drawn.chain ? { chain: drawn.chain } : {},
      ...drawn.opening ? { opening: drawn.opening } : {}, ...drawn.turn ? { turn: drawn.turn } : {} };
  }
  // A kept game taken up again, given what its world is read on from: a drawn country's frontier, widening as it went,
  // or the source its held placements are in. A game that holds something and has neither is not played on (TakingUp).
  static again(session: PlaySession, source: BundleSource): PlaySession {
    const { drawn } = session.transcript;
    return session.extend(drawn && Frontier.generated(session.scenario)
      ? new Frontier(session.seed, source, this.options(drawn)) : new AwaitedStagings(source));
  }
  // A watch, where one is kept, times each phase (see Stopwatch: the terminal says them as they begin).
  static async start(seed: string, drawn: Drawn, source: BundleSource, watch?: Stopwatch): Promise<PlaySession> {
    return (await this.drawn(seed, drawn, source, watch)).session;
  }
  // The session, and the world as the assembler made it: its campaign's path, the source its generated modules are
  // read from, and its report (what `kyrie inspect --why` reads of where a thing came from).
  // at: a watch, or one with the countries this player's starts keep (CountryCache), where a host keeps them: the
  // country made once and each life installed into a copy of it (OR-7774).
  static async drawn(seed: string, drawn: Drawn, source: BundleSource, at?: Stopwatch | {
    watch?: Stopwatch | undefined; countries?: CountryCache | undefined })
    : Promise<{ session: PlaySession; world: Awaited<ReturnType<typeof WorldAssembler.assemble>> }> {
    const { watch, countries } = at instanceof Stopwatch ? { watch: at, countries: undefined } : at ?? {};
    const kept = countries ? { countries } : {};
    const world = await Stopwatch.in(watch, 'Drawing the country', () =>
      WorldAssembler.assemble(seed, source, { ...this.options(drawn), ...kept }));
    const session = await Stopwatch.in(watch, 'Composing the world', () =>
      PlaySession.start(world.path, seed, world.source,
        { ...drawn.origin ? {} : { party: drawn.party }, ...drawn.lazy ? { lazy: drawn.lazy } : {}, ...kept }));
    return { world, session: await Stopwatch.in(watch, 'Readying the borders', () =>
      session.drawnFor(drawn).extend(new Frontier(seed, source, this.options(drawn)))) };
  }
}

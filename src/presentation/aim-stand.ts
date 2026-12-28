import type { AimLead } from './aim-lead';
import type { Recourse } from '../process';
import type { Stand } from './stand';
import type { Bar, Stop } from './led-again';

// What stands in the aim's way, by kind: a keeper met beyond the company on its way (guard), its place shut to the
// company (shut), its end across the hex held by what is beyond it (far) or its site spent (spent), someone here who
// does not let the company be (demand), its step across the hex with no map (across), what it waits on lying here to
// be found (lies), help at hand (help), and the dark with nothing to see by (light). The demand, the help and the light
// are the runtime's records (Recourses).
export interface Standing {
  guard: { room: string; keeper: string; step?: boolean } | undefined; shut: string | undefined;
  far: string | undefined;
  spent: string | undefined; across: boolean; lies: boolean;
  help: Recourse | undefined; demand: Recourse | undefined; light: Recourse | undefined;
  // within: the company is in the site the aim followed names whole, its lead's step here (on into what is not yet
  // seen of it); deeper: what is said where nothing here is known to hold what the aim waits on, the site named.
  // braces: whether what is left of the site its step goes to or is in lies only past a fight the one who plays could
  // fall in (AimHurt).
  within: boolean; deeper: string; braces: boolean;
}
// The ways toward the lead's step as the company knows them, for the gold that goes along them (AimStride) and the
// stops on them (AimStops).
export interface AimWays {
  // The places on the known way from one place to the step, the first first (AimLeading.along).
  from(place: string): readonly string[];
  // The places on from a place that way comes to, as the aim leads there: into the site it is the way in to.
  further(place: string): readonly string[];
  been(place: string): boolean;
  // Whether a place is another, or lies in it.
  within(place: string, whole: string): boolean;
  // Whether a band there would fall on the company, met already or not (Guarded.fallOn).
  falls(place: string): boolean;
  // The same by the ways something bars too, from here, the place itself the first (AimLeading.toward).
  over(place: string): readonly string[];
  // What the page said where the aim came to a stop, nothing but walking done since (LedAgain.stopped).
  stopped(place: string): Stop | undefined;
  // Whether no way on from a place to the step is one the page there would lead by.
  ends(place: string): boolean;
  // How a place in a site is spoken of from here: by its own name within the site, by the site's from outside it.
  called(place: string): string | undefined;
  // A place as the company knows it by name.
  name(place: string): string;
  // What a bar wants that the company has not got, and who has it, after how it bars the way (Shut.wants).
  wants(thing: string, bars: string): string | undefined;
  // Until when the aim waits, said, where time alone brings its end or an act for it (AimWaits.ahead).
  waits(): string | undefined;
  // That the way known on from a place to the step is shut now, and by what, said (KnownWays.shut).
  shut(place: string): string | undefined;
  // What bars the aim's way, where the aim's step is whoever sells what it wants (AimLead.bar).
  wanted?: Bar;
}
// The aim followed as the world has it where the company stands (OR-8751; the owner's reframe of 19 December: "make
// Stand the authoritative read model and AimContinuity a much smaller projection policy"): its lead, and what stands
// in its way, each read from the world by AimAside (standing), never from the page's rows; read once a glance, each
// when first asked. AimContinuity chooses and marks the row that witnesses the lead's next step, or says what stands,
// from these.
export class AimStand {
  private readonly kept = new Map<keyof Standing, unknown>();
  constructor(readonly stand: Stand, readonly lead: AimLead, readonly ways: AimWays,
    private readonly reads: (kind: keyof Standing, stand: Stand, lead: AimLead) => Standing[keyof Standing]) {}
  get guard(): Standing['guard'] { return this.read('guard'); }
  get shut(): Standing['shut'] { return this.read('shut'); }
  get far(): Standing['far'] { return this.read('far'); }
  get spent(): Standing['spent'] { return this.read('spent'); }
  get demand(): Standing['demand'] { return this.read('demand'); }
  get light(): Standing['light'] { return this.read('light'); }
  get across(): boolean { return this.read('across'); }
  get lies(): boolean { return this.read('lies'); }
  get help(): Standing['help'] { return this.read('help'); }
  get within(): boolean { return this.read('within'); }
  get deeper(): string { return this.read('deeper'); }
  get braces(): boolean { return this.read('braces'); }
  private read<K extends keyof Standing>(kind: K): Standing[K] {
    if (!this.kept.has(kind)) { this.kept.set(kind, this.reads(kind, this.stand, this.lead)); }
    return this.kept.get(kind) as Standing[K];
  }
}

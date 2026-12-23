import { Creation } from './creation';
import type { EngineCreation } from './engine-creation';
import type { EngineStarts } from './engine-starts';
import type { Request, Setting } from '../../src/creation/protocol';
import { FreshSeeds } from '../../src/world/fresh-seeds';
import { FirstChoice } from '../../src/creation/first-choice';
import { EngineAhead } from './engine-ahead';
import { FirstKept } from './first-kept';
import { Origins } from '../../src/world/origins';
import { StockOpenings } from '../../src/world/stock-openings';
import { Scenarios } from '../scenarios';

// The country a new game will begin in, drawn before it is asked for (the owner, 19 November, OR-121: "the default
// world and a starting character prepared or restored before the title appears; the title immediate"). The page names
// the seed it will use as the title shows (ReaderOpening.foresee); the country is drawn for it, the life Set out now
// would draw is rolled (EngineCreation.rolled), and that start made ready behind it (EngineStarts.foresee). Asked for
// then by the same seed, the country is the one drawn, never drawn again; Set out now takes the start made ready. A
// country drawn and not taken is let go when another is drawn or a kept game is opened. The worker answers between
// the parts of the drawing, so nothing on the title waits on it.
export class EngineForesight {
  // foreseen: whether the start Set out now asks has been made ready for it (see foreseen).
  private drawing?: { seed: string; terrain?: string; setting: Promise<Setting>; foreseen?: boolean };
  constructor(private readonly creation: Creation, private readonly made: EngineCreation,
    private readonly starts: EngineStarts) {}
  // What the title asks of the country a new game begins in: a new life's seed (FreshSeeds: one whose first town is the
  // reference game's), its country drawn ahead, or drawn. A seed rolled is drawn ahead at once, as the page would ask
  // on its answer: the page's own ahead came a message later, so that the engine said it was idle with nothing yet
  // drawn, and Set out now pressed then waited the whole drawing (ten seconds; OR-872).
  asked(request: Extract<Request, { kind: 'world' | 'ahead' | 'seed' }>): Promise<Setting | string> | null {
    if (request.kind === 'seed') { return this.fresh(request.people); }
    if (request.kind === 'ahead') { this.ahead(request.seed); return null; }
    return this.drawn(request.seed, request.terrain, request.opening);
  }
  // A country drawn for a life to be made for, and its texts read while the player reads the first page: the one drawn
  // ahead for the same seed, where there is one, its start made ready kept for Set out now until a choice is made (a
  // life made otherwise gives it up at its first choice: EngineStarts.readying). A country asked for again before an
  // earlier asking has been drawn begins no life: the later one is made.
  // opening: the stock opening the life will begin in (see Origins.told): the country is the same drawn either way.
  async drawn(seed: string, terrain?: string, opening?: string): Promise<Setting> {
    const kept = this.drawing?.seed === seed && this.drawing.terrain === terrain ? this.drawing : undefined;
    if (!kept) { this.starts.drop(); }
    const drawing = kept ?? this.draw(seed, terrain), drawn = await drawing.setting;
    const stock = StockOpenings.chosen(seed, opening);
    // In their place, the stock opening's own first lines, told over the dark while the world is drawn (OR-8078).
    const own = stock ? StockOpenings.told(await StockOpenings.load(Scenarios.source(), stock)) : undefined;
    const told = drawn.origins && Origins.told(drawn.origins, stock, own), begun = await EngineForesight.begun(drawn);
    const setting = told ? { ...drawn, origins: told, ...begun ? { begun } : {} } : drawn;
    if (this.drawing !== drawing) { return setting; }
    this.made.begun(setting, EngineForesight.at(seed, terrain));
    if (!drawing.foreseen) { this.starts.readying(this.made.starting(), 'read'); }
    return setting;
  }
  // What a life is told that takes a perk with an opening of its own (StockOpenings.perks), where the country offers
  // that perk; none where it offers none (the reference game asks for no perk).
  private static async begun({ origins, offers }: Setting): Promise<Setting['begun']> {
    const open = Object.entries(StockOpenings.perks)
      .filter(([perk]) => origins && (offers?.perks?.includes(perk) ?? true));
    const told = await Promise.all(open.map(async ([perk, id]) => {
      const own = StockOpenings.told(await StockOpenings.load(Scenarios.source(), id));
      return [perk, Origins.told(origins!, id, own)] as const;
    }));
    return told.length ? Object.fromEntries(told) : undefined;
  }
  // A new life's seed: one made ahead where the site has them (EngineAhead: its world taken up, not drawn), else drawn;
  // a people asked for (`?people=lizardfolk`) is always drawn, its first country that people's own.
  private revision = 0;
  private async fresh(people?: string): Promise<string> {
    const revision = this.revision;
    const seed = (people ? undefined : FirstKept.seed(await EngineAhead.seeds()))
      ?? FreshSeeds.seed(FirstChoice.seed, people);
    if (revision === this.revision) { this.ahead(seed); }
    return seed;
  }
  // The country for the seed a new game will use, and the start Set out now would ask, made ready meanwhile.
  ahead(seed: string): void {
    if (this.drawing?.seed === seed && !this.drawing.terrain) { return; }
    this.starts.drop();
    const drawing = this.draw(seed);
    void drawing.setting.then(this.foreseen.bind(this, drawing)).catch(() => undefined);
  }
  // The country under way drawn, and the start it asks begun (see EngineHost.idle).
  async settled(): Promise<void> { await this.drawing?.setting.catch(() => undefined); }
  // Nothing drawn ahead is kept any longer: a kept game is being opened.
  drop(): void { this.revision++; this.drawing = undefined; this.starts.drop(); }
  private foreseen(drawing: NonNullable<EngineForesight['drawing']>, setting: Setting) {
    if (this.drawing !== drawing) { return; }
    this.made.begun(setting, EngineForesight.at(drawing.seed));
    this.starts.foresee(this.made.rolled());
    drawing.foreseen = true;
  }
  private draw(seed: string, terrain?: string): NonNullable<EngineForesight['drawing']> {
    const drawing: NonNullable<EngineForesight['drawing']> = { seed, ...terrain ? { terrain } : {},
      setting: this.setting(seed, terrain) };
    // A drawing that fails is not kept: asked again, it is drawn again, and says why.
    drawing.setting.catch(this.failed.bind(this, drawing));
    this.drawing = drawing;
    return drawing;
  }
  // The country as creation reads it: as it was made ahead (EngineAhead), else drawn.
  private async setting(seed: string, terrain?: string): Promise<Setting> {
    return await EngineAhead.setting(seed, terrain) ?? this.creation.generate(seed, terrain);
  }
  private failed(drawing: EngineForesight['drawing']) { if (this.drawing === drawing) { this.drawing = undefined; } }
  private static at(seed: string, terrain?: string) {
    return { campaign: Creation.generated, seed, ...terrain ? { terrain } : {} };
  }
}

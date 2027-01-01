import { type Call, type Module, ModuleWriter, type Objective, type Observation, ObservationText, type Predicate,
  World } from 'kyr-lang';
import { ModuleMemo } from '../module-memo';
import type { CampaignView } from '../campaign-view';
import { Recourses, Ways } from '../process';
import { CompanyKnowledge } from './company-knowledge';
import { CompanyRecall } from './company-recall';
import { Knowing } from './knowing';

// How the company knows of a band: it has stood where they are, was told where they are, has heard them or seen their
// sign, or whoever gave the aim warns of them (Outmatched.warning), which says only that they are beyond it.
export type BandBy = 'seen' | 'told' | 'heard' | 'giver';
// What of the world's dwellers the company knows of, for the price of a way (ActWays): of any other the search says
// nothing, for nobody has told of them.
export class BandKnown {
  private readonly given: ReadonlySet<string>;
  private readonly by = new Map<string, BandBy | undefined>();
  constructor(private readonly campaign: CampaignView, aim?: Objective) {
    this.given = new Set(aim ? BandKnown.warned(campaign, aim) : []);
  }
  // By what the company knows that this band is where it is, if by anything.
  of(band: string): BandBy | undefined {
    if (!this.by.has(band)) { this.by.set(band, this.read(band)); }
    return this.by.get(band);
  }
  // Whether the company stands, or has stood, where what the page says of a way is said: its snare, its lair, its site.
  stood(place: string): boolean {
    return place === Knowing.here(this.campaign) || CompanyRecall.of(this.campaign).been(place);
  }
  // Whether the company knows what is to be done at a place: it has stood there, or something it knows leads there.
  told(place: string): boolean {
    const w = this.campaign.world, who = this.campaign.playerActor ?? 'party';
    return this.stood(place) || (w.relates('leadsTo') && w.related('leadsTo')
      .some(r => r.args[1] === place && w.test(ModuleWriter.call('knows', who, r.args[0]!))));
  }
  private read(band: string): BandBy | undefined {
    const { campaign: c } = this, at = c.world.one('at', band);
    if (!at) { return undefined; }
    return at === Knowing.here(c) || CompanyRecall.of(c).sawAt(band) === at ? 'seen'
      : Knowing.toldAt(c, band) === at ? 'told' : this.signed(band, at) ? 'heard'
      : this.given.has(band) ? 'giver' : undefined;
  }
  // Whether a line that tells of it has been told: one that turns on its being there, or the line of a sound or a
  // smell that it gives off, as said of the room it is in.
  private signed(band: string, at: string): boolean {
    const { campaign: c } = this, signs = BandKnown.signs(c.module), recall = CompanyRecall.of(c);
    const now = Knowing.of(c).perceived.observations, room = ObservationText.label(c.world, at);
    const own = (signs.get(band) ?? []).some(o => recall.saw(o.id) || now.some(n => n.id === o.id));
    return own || this.gives(band).flatMap(e => signs.get(e) ?? []).some(o => {
      const text = o.text.replace(/\{\?\w+\}/g, room);
      return recall.told(text) || now.some(n => n.text === text);
    });
  }
  private gives(band: string): string[] {
    const w = this.campaign.world;
    return w.relates('gives') ? w.related('gives', band).map(r => r.args[1]!) : [];
  }
  // Whether the sign of what lies in wait at the end of a way has been seen from where it starts.
  lurks(from: string, to: string): boolean {
    const { campaign: c } = this;
    return this.stood(from) && Ways.lurking(c.world, c.playerActor ?? 'party', from, to);
  }
  // The lines of a module by each name that they turn on.
  private static signs(module: Module): ReadonlyMap<string, readonly Observation[]> {
    return ModuleMemo.of(module, 'lines by what they turn on', () => {
      const by = new Map<string, Observation[]>();
      for (const o of module.observations ?? []) {
        for (const id of new Set(this.calls(o.when).flatMap(c => c.args ?? []))) {
          by.set(id, [...by.get(id) ?? [], o]);
        }
      }
      return by;
    });
  }
  // What a condition asks to be so, leaving out what it asks not to be.
  private static calls(p: Predicate): Call[] {
    return p.kind === 'call' ? [p] : p.kind === 'and' || p.kind === 'or' ? [p.left, p.right].flatMap(x => this.calls(x))
      : [];
  }
  // The bands that whoever gave this aim would warn of: never themselves, nor their own people.
  private static warned(campaign: CampaignView, aim: Objective): string[] {
    const givers = this.givers(campaign, aim);
    return !givers.length ? [] : Recourses.bands(campaign, aim).filter(b => givers.some(g => g !== b
      && !campaign.world.test(ModuleWriter.call('allied', g, b))));
  }
  // Whoever gave it: by an answer that the company knows from them, or by an act said to them that it is held by.
  private static givers(campaign: CampaignView, aim: Objective): readonly string[] {
    const by = ModuleMemo.of(campaign.module, 'givers', () => this.given(campaign.module)), calls = this.calls(aim.when);
    const facts = new Set(calls.filter(c => c.name === 'knows').map(c => c.args[1]!));
    return [...CompanyKnowledge.asked(campaign, campaign.playerActor ?? 'party', facts).map(a => a.who),
      ...calls.flatMap(c => [...by.get(World.format(c)) ?? []])];
  }
  // Whom each fact is given by that an act said to somebody makes so.
  private static given(module: Module): ReadonlyMap<string, ReadonlySet<string>> {
    const of = new Map<string, Set<string>>();
    for (const { speaker, success } of module.actions) {
      for (const e of speaker ? success : []) {
        if (e.kind !== 'assert') { continue; }
        const k = World.format(e.call);
        of.set(k, (of.get(k) ?? new Set()).add(speaker!));
      }
    }
    return of;
  }
}

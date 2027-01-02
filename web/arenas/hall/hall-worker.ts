/// <reference lib="webworker" />
import { Kyrie } from '../../../src/Kyrie';
import { ItemCatalog } from '../../../src/item-catalog';
import { Charms } from '../../../src/rules/charms';
import { CombatPresenter } from '../../../src/presentation/combat-presenter';
import { BuildTelling, type BuildAsked } from '../../../src/presentation/build-told';
import { HallFilm } from '../../../src/survival/hall-film';
import { HallOffers } from '../../../src/survival/hall-offers';
import { HallPack } from '../../../src/survival/hall-pack';
import { HallPlaces } from '../../../src/survival/hall-places';
import { HallRun } from '../../../src/survival/hall-run';
import { HallNames } from '../../../src/survival/hall-names';
import type { Body, Calling, Happening, Receipt } from '../../../src/survival/hall-types';
import { WorkerAbilities } from '../../engine/worker-abilities';
import { HallRats } from './hall-rats';
import { HallRoom, type Floor } from './hall-room';
import type { Film, FilmAsked, Said, Told, ThingAsked } from './hall-told';

// The rules of the hall, in a worker of their own (OR-14202): told where whoever plays has been, it says what came of
// it. The page never waits for it: until it is ready they walk, and nothing goes off.
class HallWorker {
  private static readonly scope = self as unknown as DedicatedWorkerGlobalScope;
  private static run?: HallRun;
  private static telling?: BuildTelling;
  // The hall, and its ground, kept for the next run there.
  private static floor: Floor = HallRoom.room();
  private static ground = HallRoom.ground(HallWorker.floor);
  private static say(said: Said, over: Transferable[] = []): void { this.scope.postMessage(said, over); }
  private static opened(key: string, calling?: Calling): HallRun {
    return new HallRun(key, this.ground, this.floor, calling);
  }
  static hear(this: void, { data }: MessageEvent<Told>): void {
    if ('key' in data) { HallWorker.open(data); return; }
    const { run } = HallWorker;
    if (!run) { return; }
    if ('pack' in data) { HallWorker.packed(run, data.pack); return; }
    if ('film' in data) {
      if ('thing' in data.film) { HallWorker.thing(run, data.film); } else { HallWorker.films(run, [data.film]); }
      return;
    }
    HallWorker.wanted = undefined;
    const receipts = data.trod.flatMap(({ at, ...hand }) => run.on(at, hand)), rats = HallWorker.rats(run.fight);
    const found = receipts.flatMap(r => HallWorker.says(r) ?? []);
    // What a level offers is told before the level, so that its page is never laid with nothing on it.
    const films = run.offers && receipts.some(r => r.kind === 'level' || r.kind === 'masters') && HallWorker.offers(run);
    HallWorker.say({ receipts, you: run.standing, rats, ...found.length && { found } }, [rats.buffer]);
    if (films) { HallWorker.films(run, films); }
  }
  // What is offered, as it stands at the head of the page of their things; and which films there are to be of it, each
  // where it would go.
  private static offers(run: HallRun): FilmAsked[] {
    const offers = run.offers!, level = this.telling!.offered(offers, run.into.bind(run));
    this.say({ level, offers });
    return level.offers!.map((id, card) => {
      const { at, first } = level.things[id]!;
      return { card, n: first ? at[first]!.offered!.n : HallOffers.heads(offers)[card]!, ...first && { at: first } };
    });
  }
  // What each thing that is offered would do, acted while the run stands still for the choice: one after another, and
  // no more of them once one has been taken, so that the run never waits for what nobody will see.
  private static films(run: HallRun, [asked, ...more]: readonly FilmAsked[], offers = run.offers): void {
    if (!asked || !offers || run !== this.run || run.offers !== offers) { return; }
    const { card, n, at } = asked, to = at ? HallPack.slot(BuildTelling.number(at)) : undefined;
    const how = { ...run.filming, start: this.floor.start, ...to && { at: to } }, film = HallFilm.of(offers, how, n);
    if (!film) { return; }
    const long = HallFilm.long(offers, how), without = HallFilm.of(offers, { ...how, without: true }, n)!;
    this.say({ film: this.filmed(film, without, long), card, ...at && { at } });
    setTimeout(() => { this.films(run, more, offers); });
  }
  // A thing of theirs, as it would do in one of its places. It is made once all that was asked has been heard: only
  // the last of them, and none once the run goes on.
  private static wanted?: ThingAsked | undefined;
  private static thing(run: HallRun, asked: ThingAsked): void {
    this.wanted = asked;
    setTimeout(() => { if (this.wanted === asked && this.run === run) { this.acts(run, asked); } });
  }
  private static acts({ filming }: HallRun, { thing, at }: ThingAsked): void {
    const of = this.telling!.kind(thing), slot = HallPack.slot(BuildTelling.number(at));
    if (!HallPlaces.of(of, slot)) { return; }
    const how = { ...filming, start: this.floor.start }, film = HallFilm.thing(of, slot, how);
    const without = HallFilm.thing(of, slot, { ...how, without: true });
    this.say({ film: this.filmed(film, without, film.lasts * 2), thing, at });
  }
  private static filmed(film: HallFilm, without: HallFilm, long: number): Film {
    const { framing } = film, seen: ReturnType<HallFilm['seen']>[] = [];
    const all = Array.from({ length: film.lasts }, () => {
      const receipts = film.on();
      seen.push(film.seen(receipts));
      framing.sees(receipts, film.at);
      return { receipts, you: film.standing, rats: this.rats(film), at: film.at };
    });
    const tells = HallFilm.tells(seen, all.map(() => without.seen(without.on()))) ?? all.length / 3;
    return { ...framing.view, tells, share: film.lasts / long, all };
  }
  // What there is to say of a thing: of one that is found, and of one that is broken by a blow.
  private static says(r: Receipt): string | undefined {
    if (r.kind === 'level' && r.level === Charms.late) { return 'Every spell has room for one charm more.'; }
    if (r.kind === 'finds') { return this.found(r); }
    if (r.kind === 'spent') { return `${ItemCatalog.canon.get(r.of).name}: ${r.burnt ? 'it is burnt through, and gone' : 'that was the last of it'}.`; }
    if (r.kind === 'wanes') { return `${ItemCatalog.canon.get(r.of).name}: there is little of it left.`; }
    const event = r.kind === 'rules' ? r.event : undefined;
    if ((event?.type !== 'wear' && event?.type !== 'spared') || event.target !== HallNames.you) { return undefined; }
    return event.type === 'spared' || !event.left
      ? CombatPresenter.struck(event, `Your ${event.detail.toLowerCase()}`) : undefined;
  }
  // What was found, and what it does, in the words its card has for it.
  private static found({ name, of, use }: Extract<Happening, { kind: 'finds' }>): string {
    return `${name}. ${this.telling!.says(of, true).replace(/\.$/, '')}.${use === 'kept' ? ' It is kept in the pack.' : ''}`;
  }
  // The things of whoever plays, by the game's own acts; and the fight has whatever that has changed.
  private static packed(run: HallRun, asked: BuildAsked | 'shown'): void {
    const { telling } = this, not = asked === 'shown' ? undefined : telling!.does(asked);
    run.dressed();
    this.say({ pack: telling!.told, you: run.standing, ...not && { not } });
    // What is offered is for the places as they stand now.
    if (!run.offers || asked === 'shown') { return; }
    run.again();
    if (run.offers) { this.films(run, this.offers(run)); }
  }
  // The living, and those of the dead who are still on their way.
  private static rats({ foes, corpses }: Record<'foes' | 'corpses', readonly Body[]>): Float32Array<ArrayBuffer> {
    return Float32Array.from([...foes, ...corpses].flatMap(foe => HallRats.telling(foe)));
  }
  // Another is begun first for a few seconds and thrown away, so that the first bolt of this one is not the slowest.
  private static open({ key, floor, from, calling }: Extract<Told, { key: string }>): void {
    if (floor) { [this.floor, this.ground] = [floor, HallRoom.ground(floor)]; }
    const { start } = this.floor;
    if (!this.run) {
      const first = this.opened('first', calling);
      for (let i = 0; i < 120; i++) { first.on(start, i === 60 ? { strikes: true, signs: [start[0], 0] } : {}); }
      HallFilm.of({ spells: ['burning_hands'] }, { level: 2, start }, 0)!.on();
    }
    this.run = this.opened(key, calling);
    this.telling = new BuildTelling(this.run.pack);
    const receipts = from && this.run.resumes(from);
    this.say({ ready: this.run.standing });
    if (receipts) { this.say({ receipts, you: this.run.standing, rats: this.rats(this.run.fight) }); }
  }
  static start(): void {
    WorkerAbilities.given();
    Kyrie.boot({ store: false });
    this.scope.onmessage = HallWorker.hear;
  }
}
HallWorker.start();

import type { Read } from './country';
import type { Reading, Readings } from './measures';
import type { Walked } from './walks';
import { QuantityBestiary } from './bestiary';
import { QuantityLadder } from './ladder';
import type { Trip } from './expeditions';
import { QuantityPainted } from './painted';
import { QuantityStarts } from './starts';
import { QuantityDays } from './days';
import { QuantityEarnings } from './earnings';
import { QuantityBudget } from './budget';
import { FirstAims } from '../../src/world/first-aims';
import { Differs } from '../census/differs';

// How each quantity is worked out from what was read (see QuantityMeasures for what each is held to).
export class Reckon {
  static median(xs: number[]): number {
    const s = [...xs].sort((a, b) => a - b);
    return s.length ? s[Math.floor(s.length / 2)]! : 0;
  }
  static round(x: number, by = 100): number { return Math.round(x * by) / by; }
  static pct(k: number, n: number): number { return n ? Math.round((100 * k) / n) : 0; }
  static walks(r: Readings): Walked[] { return [...r.golden ? [r.golden] : [], ...r.gold]; }
  static each<T>(xs: T[], name: (x: T) => string, f: (x: T) => number): Record<string, number> {
    return Object.fromEntries(xs.map(x => [name(x), f(x)]));
  }
  static said(each: Record<string, number>): string {
    return Object.entries(each).map(([k, v]) => `${k} ${v}`).join(', ');
  }
  static of(each: Record<string, number>, value = this.median(Object.values(each)), note = this.said(each)): Reading {
    return Object.keys(each).length ? { value, each, note } : { value: null, note: 'not read' };
  }
  // Fights begun per game hour at combat places, on each walk that spent half an hour or more at one.
  static places(r: Readings): Reading { return this.ground(r, 'place'); }
  // And on the roads, on each walk that spent an hour or more on them.
  static roads(r: Readings): Reading { return this.ground(r, 'road'); }
  private static ground(r: Readings, g: 'place' | 'road'): Reading {
    const ws = this.walks(r).filter(w => (w.grounds?.[g].minutes ?? 0) >= (g === 'place' ? 30 : 60));
    const each = this.each(ws, w => w.name, w => this.round(w.grounds![g].fights / (w.grounds![g].minutes / 60)));
    return this.of(each, this.median(Object.values(each)), ws.map(w => `${w.name} ${w.grounds![g].fights} in `
      + `${this.round(w.grounds![g].minutes / 60, 10)} h`).join(', '));
  }
  // The combat places within four hours of each first town that two aims or more send a company to.
  static returned(r: Readings): Reading {
    const each = this.each(r.countries, c => c.seed, c => c.returned?.length ?? 0);
    return this.of(each, Math.min(...Object.values(each)), r.countries.map(c => `${c.seed}: ${(c.returned ?? [])
      .join(', ')}`).join('; '));
  }
  // Expeditions back to a combat place, the second or later, that still met a fight and brought something home, over
  // every walk.
  static again(r: Readings): Reading {
    const ws = this.walks(r), again = ws.flatMap(w => (w.grounds?.expeditions ?? []).filter((x, i, all) =>
      all.slice(0, i).some(y => y.place === x.place) && x.fights > 0 && x.reward).map(x => `${w.name}: ${x.place}`));
    return ws.length ? { value: again.length, note: again.slice(0, 4).join('; ') || 'none' }
      : { value: null, note: 'not read' };
  }
  // Fights begun per game hour on each walk.
  static fights(r: Readings): Reading {
    const ws = this.walks(r);
    const each = this.each(ws, w => w.name, w => this.round(w.fights / Math.max(1 / 60, w.minutes / 60)));
    return this.of(each, this.median(Object.values(each)), ws.map(w => `${w.name} ${w.fights} in `
      + `${this.round(w.minutes / 60, 10)} h`).join(', '));
  }
  // Of the bands in the first hour's reach that can fell the one who plays, those the game asks before. Can kill is
  // judged once, by the company's own reckoning (its fights felled the one who plays: Fair.mortal), the fights the game
  // plays to decide what it says; the census's own twelve trials, seeded and fought apart, had found deaths the
  // reckoning's fights had not, and so called a band deadly that the game, by its own fights, had no reason to ask of
  // (OR-322). Those its trials alone found are said, not held.
  static fair(r: Readings): Reading {
    const all = r.countries.flatMap(c => c.fair.map(f => ({ ...f, seed: c.seed })));
    const killing = all.filter(f => f.mortal), unasked = killing.filter(f => !f.warned);
    const apart = all.filter(f => !f.mortal && f.fell > 0);
    return { value: killing.length ? this.pct(killing.length - unasked.length, killing.length) : null,
      each: this.each(r.countries, c => c.seed, c => {
        const k = c.fair.filter(f => f.mortal);
        return this.pct(k.filter(f => f.warned).length, k.length);
      }),
      note: `${killing.length - unasked.length} of ${killing.length}; unasked: ${unasked.slice(0, 4)
        .map(f => `${f.seed} ${f.band} (${f.said})`).join('; ') || 'none'}; felled in the census's trials alone: `
        + `${apart.length}${apart.length ? ` (${apart.slice(0, 3).map(f => `${f.seed} ${f.band}, ${f.said}, fell `
        + `${f.fell}`).join('; ')})` : ''}` };
  }
  static economy(r: Readings): Reading {
    const each = this.each(r.countries, c => c.seed, c => c.economy.ratio);
    return this.of(each, this.median(Object.values(each)), r.countries.map(c => `${c.seed} ${c.economy.day} coin `
      + `(${c.economy.outing ?? ''} ${c.economy.haul ?? ''}, a job ${c.economy.job ?? ''}) against kit ${c.economy.kit} + `
      + `${c.economy.dearest}${c.economy.missing.length ? ` (no ${c.economy.missing.join(', ')})` : ''}`).join(', '));
  }
  // Rows coloured per turn outside a fight's frame, and by tone over every walk.
  static marks(r: Readings): Reading {
    const ws = this.walks(r), tones: Record<string, number> = {};
    const each = this.each(ws, w => w.name, w => {
      const turns = w.turns.filter(t => !t.fight);
      const n = turns.reduce((t, x) => t + Object.values(x.tones).reduce((a, b) => a + b, 0), 0);
      for (const t of turns) { for (const [k, v] of Object.entries(t.tones)) { tones[k] = (tones[k] ?? 0) + v; } }
      return this.round(n / Math.max(1, turns.length), 10);
    });
    const turns = ws.reduce((t, w) => t + w.turns.filter(x => !x.fight).length, 0);
    return this.of(each, this.median(Object.values(each)), `${this.said(each)}; per turn by tone: ${Object.entries(tones)
      .sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${this.round(v / Math.max(1, turns), 10)}`).join(', ')}`);
  }
  // The aims of each seed's first hour (the gold-follower's), by structural kind and by template.
  static variety(r: Readings): Reading {
    const kinds = new Map<string, number>();
    for (const a of r.gold.flatMap(w => w.aims)) { kinds.set(a.kind, (kinds.get(a.kind) ?? 0) + 1); }
    if (!r.gold.length) { return { value: null, note: 'not read' }; }
    return { value: kinds.size, each: this.each(r.gold, w => w.seed, w => new Set(w.aims.map(a => a.kind)).size),
      note: [...kinds].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') };
  }
  // The situations a world is told in: the First Aims (OR-443) are apart, one chapter written for every life's first
  // country, so that a walk which gets as far as taking them up says nothing of sameness. They are said, not counted.
  private static written(key: string): boolean { return key.startsWith(`${FirstAims.id}__`); }
  static recurrence(r: Readings): Reading {
    if (r.gold.length < 2) { return { value: null, note: 'fewer than two seeds' }; }
    const sets = r.gold.map(w => new Set(w.aims.map(a => a.key))), met = [...new Set(sets.flatMap(s => [...s]))];
    const all = met.filter(k => !this.written(k)), shared = met.filter(k => sets.every(s => s.has(k)));
    const everywhere = shared.filter(k => !this.written(k)), chapter = shared.filter(k => this.written(k));
    return { value: this.pct(everywhere.length, all.length), note: `${everywhere.length} of ${all.length}`
      + `${everywhere.length ? `: ${everywhere.slice(0, 5).join(', ')}` : ''}`
      + `${chapter.length ? `; written for every life: ${chapter.join(', ')}` : ''}` };
  }
  static errand(r: Readings): Reading {
    const ws = this.walks(r), done = ws.flatMap(w => w.aims.filter(a => a.done));
    const each = this.each(ws, w => w.name, w => this.median(w.aims.filter(a => a.done).map(a => a.travelled)));
    return this.of(each, this.median(done.map(a => a.travelled)), `${this.said(each)}; ${done.length} aims seen through`);
  }
  static nowhere(r: Readings): Reading {
    const done = this.walks(r).flatMap(w => w.aims.filter(a => a.done).map(a => ({ walk: w.name, aim: a })));
    const alone = done.filter(a => a.aim.arrived);
    return { value: done.length ? this.pct(alone.length, done.length) : null, note: `${alone.length} of ${done.length}`
      + `${alone.length ? `: ${alone.map(a => `${a.walk} ${a.aim.id}`).join(', ')}` : ''}` };
  }
  // Of the aims taken up in the first town on the gold-follower's walks, those handed out, not uncovered (%).
  static handed(r: Readings): Reading {
    const town = r.gold.flatMap(w => w.aims.filter(a => a.town).map(a => ({ ...a, seed: w.seed })));
    const handed = town.filter(a => a.town === 'handed');
    return { value: town.length ? this.pct(handed.length, town.length) : null,
      each: this.each(r.gold, w => w.seed, w => this.pct(w.aims.filter(a => a.town === 'handed').length,
        w.aims.filter(a => a.town).length)),
      note: `${handed.length} of ${town.length}${handed.length ? `: ${handed.slice(0, 4).map(a => `${a.seed} ${a.key}`)
        .join(', ')}` : ''}` };
  }
  static minutes(r: Readings): Reading { return this.dungeon(r, d => d.minutes); }
  static hexes(r: Readings): Reading { return this.dungeon(r, d => d.hexes); }
  static ready(r: Readings): Reading {
    return this.dungeon(r, d => Number(d.companion) + Number(d.light) + Number(d.provisions));
  }
  static levels(r: Readings): Reading { return this.dungeon(r, d => d.levels); }
  // At the dungeon itself: someone to hire there, and a light, provisions and gear found by searching near its way in.
  static outfit(r: Readings): Reading {
    return this.dungeon(r, d => [d.at.companion, d.at.light, d.at.provisions, d.at.gear].filter(Boolean).length);
  }
  static bands(r: Readings): Reading { return this.of(this.each(r.countries, c => c.seed, c => c.near)); }
  static treasure(r: Readings): Reading {
    const each = this.each(r.countries, c => c.seed, c => this.round(c.economy.worth / Math.max(1, c.economy.stock)));
    return this.of(each, this.median(Object.values(each)), `${this.said(each)}; ${r.countries
      .map(c => `${c.seed} ${c.economy.worth} lying at what it fetches (${c.economy.listed ?? '?'} listed), `
        + `${c.economy.stock} sold`).join(', ')}`);
  }
  static blank(r: Readings): Reading {
    return this.of(this.each(this.walks(r), w => w.name, w => {
      const turns = w.turns.filter(t => !t.fight);
      return this.pct(turns.filter(t => t.none).length, turns.length);
    }));
  }
  static unwitnessed(r: Readings): Reading {
    const ws = this.walks(r), all = ws.flatMap(w => w.turns.flatMap(t => t.unwitnessed.map(u => `${w.name}: ${u}`)));
    return ws.length ? { value: all.length, note: all.slice(0, 3).join('; ') || 'none' } : { value: null, note: 'not read' };
  }
  static reach(r: Readings): Reading {
    const each = this.each(r.countries, c => c.seed, c => c.reach.things.length);
    return this.of(each, Math.min(...Object.values(each)), `${this.said(each)}; ${r.countries.slice(0, 1)
      .map(c => `${c.seed}: ${c.reach.things.join(', ')}`).join('')}`);
  }
  // The five expeditions (QuantityExpeditions): those after the first that opened an option and changed the world of
  // the loop; how many preparations differ; and traversal and administration's share of the moves after the first.
  static renewed(r: Readings): Reading {
    const later = (r.expeditions ?? []).slice(1);
    if (!r.expeditions) { return { value: null, note: 'not read' }; }
    return { value: later.filter(t => t.changed.options > 0 && t.changed.world > 0).length, note: later.map(t =>
      `${t.n}: ${t.changed.options} new options, ${t.changed.world} changes, ${t.changed.learned} learned, risk `
      + `${t.changed.risk}, memory ${t.changed.memory}`).join('; ') };
  }
  static prepared(r: Readings): Reading {
    const ts = r.expeditions;
    if (!ts) { return { value: null, note: 'not read' }; }
    const kinds = new Set(ts.map(t => t.prepared.join(',')));
    return { value: kinds.size, note: ts.map(t => `${t.n}: ${t.prepared.join(' ') || 'nothing'}, `
      + `${t.approach.attacks} attacks, ${t.approach.avoided} gone round, turned ${t.approach.turned}, coin ${t.coin}`)
      .join('; ') };
  }
  // The kinds of answer the five expeditions gave what they met below, and each one's own (OR-1392).
  // Read over each reference life where there are several, the median held, each said (OR-1622: one life's five
  // expeditions are a lottery).
  static answered(r: Readings): Reading {
    const ts = r.expeditions;
    if (!ts) { return { value: null, note: 'not read' }; }
    return this.lived(r, l => new Set(l.flatMap(t => t.answers)).size,
      ts.map(t => `${t.n}: ${t.answers.join(' ') || 'none'}`).join('; '));
  }
  static routine(r: Readings): Reading {
    if (!r.expeditions) { return { value: null, note: 'not read' }; }
    const first = this.moved(r.expeditions);
    return this.lived(r, l => { const x = this.moved(l); return this.pct(x.routine, x.all); },
      `${first.routine} of ${first.all} moves, ${first.below} of them below`);
  }
  // By what was pressed, a journey one press (its legs are the world's moves, the same leg by leg or in one act: the
  // way down made sure, Descents), as the cold plays count; by the moves where a trip has no presses.
  private static moved(l: Trip[]): { all: number; routine: number; below: number } {
    const ts = l.slice(1), all = ts.reduce((n, t) => n + Object.values(this.pressed(t)).reduce((a, b) => a + b, 0), 0);
    return { all, routine: ts.reduce((n, t) => n + this.pressed(t).traversal + this.pressed(t).administration, 0),
      below: ts.reduce((n, t) => n + (t.routine?.below ?? 0), 0) };
  }
  private static pressed(t: Trip): Trip['moves'] { return (t as Partial<Trip>).presses ?? t.moves; }
  private static lived(r: Readings, value: (trips: Trip[]) => number, note: string): Reading {
    if (!r.lives) { return { value: value(r.expeditions!), note }; }
    const each = Object.fromEntries(Object.entries(r.lives).map(([seed, l]) => [seed, value(l)]));
    return { value: QuantityLadder.mid(Object.values(each)), note: `${this.said(each)}; ${Object.keys(each)[0]}: ${note}` };
  }
  static kept(r: Readings): Reading {
    const ts = (r.expeditions ?? []).slice(1);
    if (!r.expeditions) { return { value: null, note: 'not read' }; }
    return { value: ts.reduce((n, t) => n + t.watches, 0),
      note: ts.map(t => `${t.n}: ${t.watches} watches, ${t.rooms} rooms known, coin ${t.coin}`).join('; ') };
  }
  // The economy's ladder (QuantityLadder): its rungs held, the expeditions to each, a rung bought out.
  static unpainted(r: Readings): Reading { return QuantityPainted.reckon(r.painted); }
  // A hundred starts sampled (QuantityStarts, OR-8735).
  static terrains(r: Readings): Reading {
    return r.starts ? QuantityStarts.terrainsMet(r.starts) : { value: null, note: 'not read' };
  }
  static beginnings(r: Readings): Reading {
    return r.starts ? QuantityStarts.beginningsMet(r.starts) : { value: null, note: 'not read' };
  }
  static inhex(r: Readings): Reading { return QuantityStarts.share(r.starts, s => s.inHex, 'none in the hex'); }
  static basics(r: Readings): Reading {
    return QuantityStarts.share(r.starts, s => Object.values(s.basics).every(Boolean), 'without');
  }
  static unusual(r: Readings): Reading { return QuantityStarts.share(r.starts, s => s.unusual.length > 0, 'without'); }
  // Starts whose world calls no two places the map can show alike (QuantityTwins, OR-9213).
  static apart(r: Readings): Reading {
    const share = QuantityStarts.share(r.starts, s => !s.twins?.length, 'with two places of one name');
    const twins = (r.starts ?? []).flatMap(s => (s.twins ?? []).map(t => `${s.seed} ${t}`));
    return twins.length ? { ...share, note: `${share.note}; ${twins.slice(0, 6).join('; ')}` } : share;
  }
  // What it changes who somebody is (Differs.answered).
  static differs(r: Readings): Reading { return Differs.answered(r.differs); }
  static staged(r: Readings): Reading { return QuantityStarts.situationsMet(r.starts); }
  static sites(r: Readings): Reading { return QuantityStarts.sitesMet(r.starts); }
  static deepkinds(r: Readings): Reading { return QuantityStarts.deepKinds(r.starts); }
  static bosses(r: Readings): Reading { return QuantityStarts.bosses(r.starts); }
  static caches(r: Readings): Reading { return QuantityStarts.caches(r.starts); }
  static rungs(r: Readings): Reading { return QuantityLadder.rungsHeld(r.ladder); }
  static rung1(r: Readings): Reading { return QuantityLadder.rung(r.ladder, 1); }
  static rung2(r: Readings): Reading { return QuantityLadder.rung(r.ladder, 2); }
  static bought(r: Readings): Reading { return QuantityLadder.bought(r.ladder); }
  // What a level of the reference dungeon holds to carry home, coin and sold (QuantityDungeon.takes).
  static take1(r: Readings): Reading { return this.take(r, 0); }
  static take2(r: Readings): Reading { return this.take(r, 1); }
  static takeBelow(r: Readings): Reading {
    const n = (r.takes ?? []).findIndex(l => l.id.endsWith('_below'));
    return n < 0 ? { value: null, note: r.takes ? 'no level below' : 'not read' } : this.take(r, n);
  }
  static fifth(r: Readings): Reading { return QuantityLadder.fifth(r.ladder); }
  // Of the core's callings beside the warrior, those whose one who plays fell on the five expeditions on s0; each said
  // by the coin home from each return, and where it turned back.
  static callings(r: Readings): Reading {
    const lives = Object.entries(r.callings ?? {});
    if (!lives.length) { return { value: null, note: 'not read' }; }
    return { value: lives.filter(([, trips]) => trips.length < 5 || trips.some(t => t.fell)).length,
      each: Object.fromEntries(lives.map(([k, trips]) => [k, Number(trips.length < 5 || trips.some(t => t.fell))])),
      note: lives.map(([k, trips]) => `${k} ${trips.map(t => `${t.coin}${t.fell ? ' fell' : ''}`).join(', ')}`)
        .join('; ') };
  }
  private static take(r: Readings, n: number): Reading {
    const level = r.takes?.[n];
    return level ? { value: level.take, note: (r.takes ?? []).map(l => `${l.id.replace(/^region__s1_ud_/, '')} ${l.take}`)
      .join(', ') } : { value: null, note: 'not read' };
  }
  // Fights begun per game hour by the delver in each seed's first dungeon (QuantityDelver).
  static delved(r: Readings): Reading {
    const ds = (r.delved ?? []).filter(d => d.minutes > 0);
    const each = this.each(ds, d => d.seed, d => this.round(d.fights / (d.minutes / 60)));
    return this.of(each, this.median(Object.values(each)), ds.map(d => `${d.seed} ${d.fights} in ${this.round(d.minutes
      / 60, 10)} h, ${d.rooms} rooms on ${d.levels} levels of ${d.site}`).join('; '));
  }
  // The first dungeon's bands that fall on whoever comes in with a way to them under two signs, over the seeds.
  static forebode(r: Readings): Reading {
    const each = this.each(r.countries.filter(c => c.dungeon?.forebode), c => c.seed,
      c => c.dungeon!.forebode!.unsigned.length);
    return this.of(each, Object.values(each).reduce((n, v) => n + v, 0), r.countries.map(c => `${c.seed} `
      + `${c.dungeon?.forebode?.unsigned.length ?? '—'} of ${c.dungeon?.forebode?.bands.length ?? '—'}`
      + `${c.dungeon?.forebode?.unsigned.length ? ` (${c.dungeon.forebode.unsigned.slice(0, 2).join(', ')})` : ''}`)
      .join(', '));
  }
  // The median rounds of the delves' fights with a swarm of beasts, by seed, each fight read as its own median over
  // many keyed draws from where it began (QuantityDelver.swarm), not the one throw the delve fought (OR-7114: a1's
  // rats, 11 rounds on the delve's draw, are 3 at their median); the rounds as fought, and of all fights, said.
  static swift(r: Readings): Reading {
    const ds = (r.delved ?? []).filter(d => d.swarms?.length);
    // Of an even number, the middle of the two: a seed's two fights had been read as the longer of them.
    const each = this.each(ds, d => d.seed, d => (this.median(d.swarms!) - this.median(d.swarms!.map(x => -x))) / 2);
    return this.of(each, this.median(Object.values(each)), ds.map(d => `${d.seed} ${d.swarms!.length} fights, rounds `
      + `${d.swarms!.join(' ')} at their median (${(d.beasts ?? []).join(' ')} as fought); all fights `
      + `${this.median(d.rounds ?? [])}`).join('; '));
  }
  // Of the five expeditions, those that came home hurt (turned back below three fifths) or not at all.
  static forced(r: Readings): Reading {
    const trips = r.expeditions ?? [];
    if (!trips.length) { return { value: null, note: 'not read' }; }
    const forced = trips.filter(t => t.fell || ['hurt', 'fell'].includes(t.approach.turned));
    return { value: this.pct(forced.length, trips.length), note: trips.map(t => `${t.n}: ${t.fell ? 'fell'
      : t.approach.turned}`).join(', ') };
  }
  // The bestiary's kinds the deep can field (OR-1230), and beside it how many some generated placement can.
  static bestiary(): Reading {
    const unplaced = QuantityBestiary.unplaced();
    return { value: QuantityBestiary.fielded().size, note: `placed ${QuantityBestiary.placed().size}; never placed `
      + `${unplaced.length} (${unplaced.slice(0, 6).join(', ')})` };
  }
  // What the reference game's bands cost a first-level company (QuantityBudget).
  static trivial(r: Readings): Reading { return QuantityBudget.trivialShare(r); }
  static turned(r: Readings): Reading { return QuantityBudget.turnedShare(r); }
  static costs(r: Readings): Reading { return QuantityBudget.cost(r); }
  static texts(r: Readings): Reading {
    const t = r.texts;
    if (!t) { return { value: null, note: 'not read' }; }
    return { value: t.prose + t.dialogue, note: `${t.prose} prose, ${t.dialogue} dialogue` };
  }
  static words(r: Readings): Reading {
    const t = r.texts;
    return t ? { value: t.words, note: 'the budget 500,000 (scripts/corpus-words.ts)' } : { value: null, note: 'not read' };
  }
  static stranded(r: Readings): Reading {
    const s = r.stranded;
    if (!s) { return { value: null, note: 'not read' }; }
    return { value: Object.values(s).reduce((t, xs) => t + xs.length, 0),
      note: Object.entries(s).map(([k, xs]) => `${k} ${xs.length}${xs.length ? ` (${xs.slice(0, 4).join(', ')})` : ''}`)
        .join('; ') };
  }
  // The authored adventures each five-expedition life enters, led by the first town (QuantityProvinces), summed.
  static entered(r: Readings): Reading {
    const e = r.entered;
    if (!e) { return { value: null, note: 'not read' }; }
    return { value: Object.values(e).reduce((t, n) => t + n, 0), each: e,
      note: Object.entries(e).map(([k, n]) => `${k} ${n}${r.enteredBy?.[k]?.length ? ` [${r.enteredBy[k].join(' ')}]` : ''}`
        + `${r.heap?.[k] ? ` (${r.heap[k]} MB kept)` : ''}`).join(', ') };
  }
  static dungeon(r: Readings, f: (d: NonNullable<Read['dungeon']>) => number): Reading {
    const each = this.each(r.countries, c => c.seed, c => c.dungeon ? f(c.dungeon) : Infinity);
    return this.of(each, this.median(Object.values(each)), r.countries.map(c => `${c.seed} ${c.dungeon?.name ?? 'none'} `
      + `${c.dungeon ? f(c.dungeon) : '—'}`).join(', '));
  }
  // The reference game's first hour, twenty lives (QuantityLeads: the core's four callings): each reading said by life.
  static mouth(r: Readings): Reading {
    if (!r.leads) { return { value: null, note: 'not read' }; }
    const led = r.leads.map(l => l.mouth ?? Infinity);
    return { value: this.median(led), note: r.leads.map(l => `${l.name} ${l.mouth ?? '—'}`).join(', ') };
  }
  // Each life creation offers, by seed and origin (QuantityOrigins): the worst of its moves to the stair, one never
  // come there counted as the moves allowed and one more.
  static origins(r: Readings): Reading {
    if (!r.origins) { return { value: null, note: 'not read' }; }
    const each = this.each(r.origins, f => `${f.seed} ${f.origin}`, f => f.moves ?? 41);
    return this.of(each, Math.max(...Object.values(each)), r.origins.map(f => `${f.seed} ${f.origin} ${f.moves ?? '—'}`
      + `${f.minutes === null ? '' : ` (${f.minutes} min)`}`).join(', '));
  }
  static unfound(r: Readings): Reading {
    if (!r.origins) { return { value: null, note: 'not read' }; }
    const lost = r.origins.filter(f => f.moves === null);
    return { value: lost.length, note: `of ${r.origins.length}${lost.length ? `: ${lost.map(f => `${f.seed} ${f.origin}`).join(', ')}` : ''}` };
  }
  static strayed(r: Readings): Reading {
    if (!r.leads) { return { value: null, note: 'not read' }; }
    return { value: r.leads.filter(l => l.wandered === null).length, note: `of ${r.leads.length}; wandered to it in `
      + r.leads.map(l => `${l.name} ${l.wandered ?? '—'}`).join(', ') };
  }
  // A life's days (QuantityDays): combats a game day, the Atlas's colours offered and taken, new words an hour.
  static daily(r: Readings): Reading { return QuantityDays.daily(r); }
  static exposure(r: Readings): Reading { return QuantityDays.exposure(r); }
  static novelty(r: Readings): Reading { return QuantityDays.novelty(r); }
  static colours(r: Readings): Reading {
    if (!r.leads) { return { value: null, note: 'not read' }; }
    return { value: this.median(r.leads.map(l => l.above.length)), note: r.leads.map(l => `${l.name} `
      + `${l.above.join(' ') || 'none'}`).join(', ') };
  }
  static connected(r: Readings): Reading {
    if (!r.leads) { return { value: null, note: 'not read' }; }
    const jobs = [...new Map(r.leads.flatMap(l => l.jobs.map(j => [`${l.name}:${j.id}`, j]))).values()];
    const open = jobs.filter(j => j.opens.length), shut = jobs.filter(j => !j.opens.length);
    return { value: this.pct(open.length, jobs.length), note: `${open.length} of ${jobs.length}; opening nothing: `
      + [...new Set(shut.map(j => j.id))].join(', ') };
  }
  static aimless(r: Readings): Reading {
    if (!r.leads) { return { value: null, note: 'not read' }; }
    const where: Record<string, number> = {};
    for (const l of r.leads) { for (const [k, n] of Object.entries(l.blanks)) { where[k] = (where[k] ?? 0) + n; } }
    return { value: this.median(r.leads.map(l => l.blank.led + l.blank.wandered)), note: Object.entries(where)
      .sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `${k.replace(/^region__/, '')} ${n}`).join(', ') };
  }
  // Those who joined, and those an aim was about, with a name of their own (not "the boy", not "a drover").
  static named(name: string): boolean {
    const first = name.split(', ')[0]!.trim();
    return /^[A-Z]/.test(first) && !/^(The|A|An|Some|Someone)\b/.test(first);
  }
  static identity(r: Readings): Reading {
    const people = [...new Map(this.walks(r).flatMap(w => w.people.map(p => [`${w.seed}:${p.id}`, p]))).values()];
    const unnamed = people.filter(p => !this.named(p.name));
    return { value: people.length ? this.pct(people.length - unnamed.length, people.length) : null,
      note: `${people.length - unnamed.length} of ${people.length}${unnamed.length ? `; unnamed: ${unnamed.slice(0, 4)
        .map(p => `${p.name} (${p.why})`).join('; ')}` : ''}` };
  }
  // The purse over a life's first three expeditions, on the page's seeds (QuantityEarnings, OR-7354).
  static earned(r: Readings): Reading { return QuantityEarnings.earned(r.earnings); }
  static fresh(r: Readings): Reading { return QuantityEarnings.fresh(r.earnings); }
  static owed(r: Readings): Reading { return QuantityEarnings.owed(r.earnings); }
  static purse(r: Readings): Reading { return QuantityEarnings.purse(r.earnings); }
}

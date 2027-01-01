import { describe, expect, it } from 'bun:test';
import { Glob } from 'bun';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { EmberField, type Ember } from '../../web/reader/ember-field';
import { EmberWay, type WayId } from '../../web/reader/ember-way';
import { OpeningPages } from '../../src/creation/opening-pages';
import { CreationFlow } from '../../src/creation/creation-flow';
import sky from '../../data/imbar/sky.json';

// The embers in other motions than the fire's, tried in the lookbook (OR-13361, DR-532; the owner, 28 December: "they
// could scatter and become stars, or fall to become rain/meteors"). Each is the game's one field with another thing
// moving its sparks (EmberWay), stepped here by a clock of its own, a frame at a time. What is held: the passage
// is the motion itself (no spark is put anywhere while it is seen, and no light is there at once: nothing flashes);
// each motion comes to what it says; the sparks go back to the fire; and the game is given the stars alone, by the
// engine's hint (DR-533), with the sign its sky rests on made of the sparks nearest it.
const root = join(import.meta.dir, '../..'), bear = sky.signs[0]!.stars;
const frame = 1 / 60;
const lit = (id?: WayId) => {
  const field = new EmberField(); field.size(1280, 800); field.warm();
  const trial = id ? new EmberWay(id, bear) : undefined;
  EmberWay.set(field, trial);
  return { field, trial: trial! };
};
const run = (field: EmberField, seconds: number, each?: (at: number) => void) => {
  for (let s = 0; s < seconds * 60; s++) { field.step(frame); each?.(s); }
};
const on = (field: EmberField, e: Ember) => e.px > 0 && e.px < field.w && e.py > 0 && e.py < field.h;
const speed = (e: Ember) => Math.hypot(e.vx, e.vy);

describe('the embers, tried in other motions', () => {
  it('puts no spark anywhere while it is seen, and brings no light at once', () => {
    for (const id of EmberWay.ids) {
      const { field } = lit(id), was = field.embers.map(e => field.light(e));
      let moved = 0, streaked = 0, lightened = 0;
      // The passage is over in some ten seconds; a meteor may be eight coming, and is waited for.
      run(field, id === 'meteors' ? 40 : 14, () => field.embers.forEach((e, i) => {
        const light = field.light(e), step = Math.hypot(e.x - e.px, e.y - e.py);
        if (on(field, e)) { lightened = Math.max(lightened, Math.abs(light - was[i]!)); }
        if (on(field, e) && Math.max(light, was[i]!) > 0.02 && !e.spark) { moved = Math.max(moved, step); }
        if (e.spark) { streaked = Math.max(streaked, speed(e) * frame); }
        was[i] = light;
      }));
      // A disc goes at most a few pixels a frame (the fire's own go about one); a streak, a meteor's, under twelve.
      expect(moved, `${id}: a seen spark leapt`).toBeLessThan(5);
      expect(streaked, `${id}: a streak too fast to follow`).toBeLessThan(12);
      expect(lightened, `${id}: a light there, or gone, at once`).toBeLessThan(0.04);
      for (const e of field.embers) { expect(e.heat).toBeGreaterThanOrEqual(0); expect(e.heat).toBeLessThanOrEqual(1); }
    }
  });
  it('brings every spark to rest as a star at a place of its own, more of them high than low, none gone out', () => {
    const { field, trial } = lit('stars'), sparks = field.embers.length, first = [...field.embers];
    run(field, 30);
    expect(field.embers.length).toBe(sparks);
    expect(field.embers.every((e, i) => e === first[i])).toBe(true);
    const places = field.embers.map((_, i) => trial.station(field, i));
    field.embers.forEach((e, i) => {
      expect(Math.hypot(e.x - places[i]![0], e.y - places[i]![1])).toBeLessThan(1);
      expect(speed(e)).toBeLessThan(1);
      expect(field.light(e)).toBeGreaterThan(0.1);
    });
    expect(new Set(places.map(p => `${Math.round(p[0])},${Math.round(p[1])}`)).size).toBe(sparks);
    expect(field.embers.filter(e => e.y < 400).length).toBeGreaterThan(field.embers.filter(e => e.y >= 400).length);
  });
  it('gives each spark the free place nearest it: the sparks spread, and few cross the page', () => {
    const { field, trial } = lit('stars');
    field.step(frame);
    const far = field.embers.map((e, i) => {
      const [x, y] = trial.station(field, i);
      return Math.hypot(e.x - x, e.y - y);
    });
    const mean = far.reduce((a, b) => a + b, 0) / far.length;
    // By a place of its own number, the mean way was 450 px at this size.
    expect(mean).toBeLessThan(260);
  });
  it('makes a sign\'s own stars of the sparks nearest them, the brightest the largest', () => {
    const { field, trial } = lit('sign');
    run(field, 30);
    const side = 800 * 0.56, made = bear.map(([x = 0, y = 0, m = 1]) => {
      const at = [640 + (x - .5) * side, 800 * 0.44 + (y - .5) * side] as const;
      const e = field.embers.find(s => Math.hypot(s.x - at[0], s.y - at[1]) < 1);
      return { m, e };
    });
    expect(made.every(s => s.e)).toBe(true);
    const others = field.embers.filter(e => !made.some(s => s.e === e));
    const brightest = made.find(s => s.m === 4)!.e!;
    expect(Math.max(...field.embers.map(e => field.light(e)))).toBe(field.light(brightest));
    expect(EmberField.radius(brightest)).toBeGreaterThan(Math.max(...others.map(e => EmberField.radius(e))) * 0.95);
    expect(trial.id).toBe('sign');
  });
  it('turns the sky slowly about its pole, each star carried round it', () => {
    const { field } = lit('turning'), pole = [1280 * EmberWay.pole[0], 800 * EmberWay.pole[1]] as const;
    const polar = () => field.embers.map(e => [Math.hypot(e.x - pole[0], e.y - pole[1]),
      Math.atan2(e.y - pole[1], e.x - pole[0])]);
    run(field, 30); const then = polar();
    run(field, 30); const now = polar();
    const turned = 2 * Math.PI * 30 / EmberWay.turn;
    now.forEach(([r, a], i) => {
      expect(Math.abs(r! - then[i]![0]!)).toBeLessThan(4);
      const off = ((a! - then[i]![1]! - turned + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
      if (r! > 60) { expect(Math.abs(off)).toBeLessThan(0.05); }
    });
  });
  it('lets the lift go and the sparks fall as rain, the near quicker, each come again at the top', () => {
    const { field } = lit('rain'), sparks = field.embers.length, came = field.embers.map(() => 0);
    run(field, 8);
    expect(field.embers.every(e => e.spark && e.vy > 100)).toBe(true);
    const fall = (near: boolean) => {
      const of = field.embers.filter(e => (e.z > 0.6) === near);
      return of.reduce((a, e) => a + e.vy, 0) / of.length;
    };
    expect(fall(true)).toBeGreaterThan(fall(false) * 1.5);
    let last = field.embers.map(e => e.y);
    run(field, 30, () => {
      field.embers.forEach((e, i) => { if (e.y < last[i]! - 100) { came[i]!++; } });
      last = field.embers.map(e => e.y);
    });
    expect(field.embers.length).toBe(sparks);
    expect(Math.min(...came)).toBeGreaterThanOrEqual(1);
  });
  it('sends one thing across the sky now and then, by a spark kept dark for it, and no star moves for it', () => {
    const { field } = lit('meteors'), stars = field.embers.length - EmberWay.crossing;
    run(field, 30);
    const stood = field.embers.slice(0, stars).map(e => [e.x, e.y]);
    let begun = 0, most = 0, was = field.embers.map(e => e.spark);
    run(field, 90, () => {
      field.embers.forEach((e, i) => {
        if (!e.spark || was[i]) { return; }
        begun++;
        expect(i).toBeGreaterThanOrEqual(stars); expect(field.light(e)).toBeLessThan(0.04);
      });
      was = field.embers.map(e => e.spark);
      most = Math.max(most, was.filter(Boolean).length);
    });
    expect(begun).toBeGreaterThanOrEqual(8); expect(begun).toBeLessThanOrEqual(30);
    expect(most).toBeLessThanOrEqual(EmberWay.crossing);
    const strayed = field.embers.slice(0, stars).map((e, i) => Math.hypot(e.x - stood[i]![0]!, e.y - stood[i]![1]!));
    expect(Math.max(...strayed)).toBeLessThan(1);
  });
  it('gives the sparks back to the fire: none left a streak, rising again within the minute', () => {
    for (const id of EmberWay.ids) {
      const { field } = lit(id);
      run(field, 20);
      EmberWay.set(field);
      expect(field.embers.some(e => e.spark)).toBe(false);
      // Looked at each second, and no longer run once they rise.
      const rise = () => field.embers.reduce((a, e) => a + e.vy, 0) / field.embers.length;
      for (let s = 0; s < 60 && rise() >= -5; s++) { run(field, 1); }
      expect(rise(), id).toBeLessThan(-5);
    }
  });
  it('is the same every time, and the game is given the stars alone, by the engine\'s hint', () => {
    const seen = (id: WayId) => { const { field } = lit(id); run(field, 6); return JSON.stringify(field.embers); };
    for (const id of EmberWay.ids) { expect(seen(id)).toBe(seen(id)); }
    // The engine hints the sky on New Game's page and every page of the making; the title keeps the fire.
    expect(OpeningPages.title().hints.backdrop).toBe('embers');
    expect([OpeningPages.begin().hints, CreationFlow.hints]).toEqual([{ backdrop: 'sky' }, { backdrop: 'sky' }]);
    // And the page sets none itself: a motion reaches the field only through the loop (EmberLoop.move), which the
    // embers' own drawing calls for what stands behind the page (Backdrop); nothing of the lookbook's is the game's.
    const game = [...new Glob('web/reader/**/*.{ts,tsx}').scanSync(root)]
      .map(f => [f, readFileSync(join(root, f), 'utf8')] as const);
    const named = (find: RegExp) => game.filter(([, text]) => find.test(text)).map(([f]) => f).sort();
    expect(named(/new EmberWay|EmberWay\.set|\.motion\s*=[^=]/)).toEqual(['web/reader/ember-loop.ts', 'web/reader/ember-way.ts']);
    expect(named(/EmberLoop\.move\(/)).toEqual(['web/reader/embers.tsx']);
    expect(named(/lookbook\//)).toEqual([]);
    // With no motion the field is the fire's: a trial made and never set changes nothing of it.
    const plain = lit().field, beside = lit().field;
    void new EmberWay('stars');
    run(plain, 10); run(beside, 10);
    expect(JSON.stringify(plain.embers)).toBe(JSON.stringify(beside.embers));
  });
});
// The sign the sky rests on, made of the sparks (SkySparks, DR-533): the page calls them, and lets them back.
describe('the embers, called to a sign', () => {
  it('go with the sky they are of as it turns, the near further, out at one side and in at the other', () => {
    const { field, trial } = lit('stars');
    run(field, 45);
    const near = (i: number) => EmberWay.depth(i), was = field.embers.map(e => e.x), to = [[200, 300, 0.4]] as const;
    trial.gather(field, to);
    run(field, 10);
    const held = field.embers.findIndex(e => Math.hypot(e.x - 200, e.y - 300) < 1);
    expect(held).toBeGreaterThanOrEqual(0);
    // Carried a few pixels a frame, a whole page and more: rigid, no spark chasing its place, and none put anywhere but
    // from past one side to past the other.
    let pan = 0;
    trial.carry(field, () => 0);
    for (let s = 0; s < 400; s++) {
      const before = field.embers.map(e => e.x);
      pan += 4; trial.carry(field, depth => pan * depth);
      field.embers.forEach((e, i) => {
        const by = before[i]! - e.x;
        if (i === held) { expect(by).toBe(0); return; }
        if (by >= 0) { expect(by).toBeCloseTo(4 * near(i), 6); return; }
        expect(before[i]!).toBeLessThanOrEqual(-EmberWay.past + 4);
        expect(e.x).toBeGreaterThan(field.w);
      });
      field.step(frame);
    }
    const span = field.w + 2 * EmberWay.past;
    field.embers.forEach((e, i) => {
      if (i === held) { return; }
      const gone = ((was[i]! - e.x) % span + span) % span, by = (pan * near(i)) % span;
      expect(Math.min(Math.abs(gone - by), span - Math.abs(gone - by)), String(i)).toBeLessThan(2);
    });
    // Let back, the one called goes home to where its place has gone, on the page as the others are.
    trial.gather(field); run(field, 45);
    expect(field.embers[held]!.x).toBeGreaterThanOrEqual(-EmberWay.past);
    expect(field.embers[held]!.x).toBeLessThanOrEqual(field.w + EmberWay.past);
  });
  it('calls the nearest sparks to places of the page\'s own, gently, and lets them back to the sky', () => {
    const { field, trial } = lit('stars');
    run(field, 45);
    const to = bear.map(([x = 0, y = 0, m = 1]) =>
      [320 + (x - .5) * 330, 410 + (y - .5) * 330, 0.34 + 0.16 * m] as const);
    const before = field.embers.map(e => [e.x, e.y] as const);
    trial.gather(field, to);
    let far = 0, flash = 0;
    const light = field.embers.map(e => field.light(e));
    run(field, 4, () => field.embers.forEach((e, i) => {
      far = Math.max(far, Math.hypot(e.x - e.px, e.y - e.py));
      flash = Math.max(flash, Math.abs(field.light(e) - light[i]!)); light[i] = field.light(e);
    }));
    // One spark to each star, there within the four seconds; no step of it a leap, no light at once.
    const called = field.embers.filter((e, i) => Math.hypot(e.x - before[i]![0], e.y - before[i]![1]) > 12);
    const nearest = (x: number, y: number) =>
      field.embers.reduce((least, e) => Math.min(least, Math.hypot(e.x - x, e.y - y)), Infinity);
    for (const [x, y] of to) { expect(nearest(x, y)).toBeLessThan(2); }
    expect(called.length).toBeLessThanOrEqual(to.length);
    expect(far).toBeLessThan(5);
    expect(flash).toBeLessThan(0.04);
    // The nearest went: none of them came from across the page.
    const gone = (e: Ember) => {
      const [x, y] = before[field.embers.indexOf(e)]!;
      return Math.hypot(e.x - x, e.y - y);
    };
    expect(called.reduce((most, e) => Math.max(most, gone(e)), 0)).toBeLessThan(400);
    // Let back, each goes home to its own place in the sky.
    trial.gather(field);
    run(field, 30);
    field.embers.forEach((e, i) => expect(Math.hypot(e.x - before[i]![0], e.y - before[i]![1])).toBeLessThan(12));
  });
});

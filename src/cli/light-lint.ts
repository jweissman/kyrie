import { ModuleWriter, type Module, type World } from 'kyr-lang';
import type { CampaignLint } from './campaign-lint';

// A light told burning where the world holds the dark (NP-19, OR-743's said vs held; the review of 29 November,
// review-2026-11-29-fiction.md): "lit lanterns in sealed rooms", a lamp burning in a niche of a room the world keeps
// unlit, so that the company's own light was all there was to see it by. A line of a place the world holds unlit
// (unlit, the kernel's) that tells a lamp, a lantern, a candle or a torch burning there, and would be said now (its
// condition holds), says what the world denies: a lamp the company lights takes the dark away (Retract unlit), and its
// line, said after, is not read. A told thing (a lamp that once burned, the smoke of old lamps) says nothing of now,
// and is not read: only a burning light is.
// Advice in `bin/kyrie lint`, said at the line; held by test/small/light-lint.
export class LightLint {
  static readonly burning = new RegExp(String.raw`\b(lamps?|lanterns?|candles?|torch(es)?|sconces?|braziers?|tapers?)\b`
    + String.raw`[^.;:!?]{0,40}?\b(burns?|burning|lit|alight|glows?|glowing|gutters?|guttering|flickers?|`
    + String.raw`flickering)\b|\b(lit|burning|guttering|flickering|glowing) (lamps?|lanterns?|candles?|torch(es)?|`
    + String.raw`sconces?|braziers?|tapers?)\b`, 'i');
  // Each line said now at a place the world holds unlit, that tells a light burning there: by its id, the place and
  // the words.
  static said(module: Pick<Module, 'observations'>, world: World): { id: string; place: string; text: string }[] {
    return (module.observations ?? []).flatMap(o => {
      if (!o.place || !LightLint.burning.test(o.text)) { return []; }
      // Near a thing or someone, where they are.
      const room = world.one('at', o.place) ?? o.place;
      if (!world.test(ModuleWriter.call('unlit', room)) || (o.when && !world.test(o.when))) { return []; }
      return [{ id: o.id, place: room, text: o.text }];
    });
  }
  static run(lint: CampaignLint) {
    for (const s of LightLint.said(lint.module, lint.world)) {
      lint.add('advice', 'light', `${s.id} tells a light burning at ${s.place}, which the world holds unlit: `
        + `"${s.text.slice(0, 60)}"`);
    }
  }
}

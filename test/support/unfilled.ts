import { SceneTold } from '../../src/frame/scene-told';
import type { Leaf } from '../../src/presentation/narrator';
import type { Screen } from '../../src/presentation/screen-types';

// A name a template left unfilled on a page: "Give {region__s1_priest} back the altar-cloth" (OR-14045). Read of every
// page a tiny world draws (Tiny.look, Tiny.perform): what it tells, and each row that leads or stands in the rest.
export class Unfilled {
  static on({ screen, leaf }: { screen: Screen; leaf: Leaf }): string[] {
    const { acts = [], offer, next } = leaf.glance ?? {};
    const said = [SceneTold.of({ screen, leaf, subjects: [] }), next, acts.map(a => [a.label, a.note]),
      [...offer?.primary ?? [], ...offer?.rest ?? []].map(o => o.label), (leaf.toasts ?? []).map(t => t.text)];
    return JSON.stringify(said).match(/[^"]*\{[A-Za-z]\w*( \w+)?\}[^"]*/g) ?? [];
  }
  static none(page: { screen: Screen; leaf: Leaf }): void {
    const left = this.on(page);
    if (left.length) { throw new Error(`A name left unfilled on the page: ${left.join(' / ')}`); }
  }
}

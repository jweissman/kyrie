import { EffectPainter } from './effect-painter';
import { EffectPlan } from './effect-plan';
import { corners } from './effect-shader';
import type { Effect, View } from './effect-types';
import { Blocks } from './blocks';
import { FireLight } from './fire-light';
import { GlCard, type Target } from './gl-card';
import { shine } from './hall-shader';

// Effects alone on a canvas of their own, over a floor of one colour: what the lookbook shows them on, drawn by the
// same hands as an arena (OR-14142).
export class EffectStage {
  private static readonly sky = [1, 1, 1, 1];
  private readonly card: GlCard;
  private readonly effects: EffectPainter;
  private field?: Target;
  constructor(canvas: HTMLCanvasElement) {
    this.card = new GlCard(canvas, corners, ['place', 'shape', 'turn', 'own', 'stands']);
    this.effects = new EffectPainter(this.card, new FireLight(new Blocks([])));
  }
  draw(view: View, seconds: number, { effects, ink }:
  { effects: readonly Effect[]; ink: readonly [number, number, number, number] }): void {
    const { card, card: { gl } } = this, { wide, tall } = view, [low, high] = [true, false].map(lies =>
      EffectPlan.cells(effects, view, seconds).filter(c => EffectPlan.lies(c.of) === lies));
    gl.enable(gl.BLEND);
    this.field = card.target(this.field, Math.ceil(wide / 4), Math.ceil(tall / 4));
    card.onto(this.field, [0, 0, 0, 1]);
    this.effects.lights(EffectPlan.lights(effects, view, seconds));
    card.onto(undefined, ink);
    card.use(shine, { sky: EffectStage.sky }, { field: this.field.picture });
    gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR);
    card.draw(card.box([0, 0, wide, tall], (a, b) => [a, 1 - b, 1, ...Array<number>(15).fill(0)]));
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const cells of [low!, high!]) { this.effects.cells(cells, () => 0); }
  }
}

import { Blocks } from '../../effects/blocks';
import { EffectPainter } from '../../effects/effect-painter';
import { EffectPlan } from '../../effects/effect-plan';
import { corners } from '../../effects/effect-shader';
import type { Point, View } from '../../effects/effect-types';
import { FireLight } from '../../effects/fire-light';
import { GlCard, type Target } from '../../effects/gl-card';
import type { Seen } from '../../effects/grammar/spell-cast';
import { SpellPainter } from '../../effects/grammar/spell-painter';
import { shine } from '../../effects/hall-shader';
import { SpellPeople } from './spell-people';

// Somebody on the stage: where, and which of the pictures they are.
export interface Stands { at: Point; who: 'mage' | 'friend' | 'foe' }

// A dark floor with a few people on it, on which a spell is seen: lit by it, hidden by whoever stands before it, and
// drawn by the same hands as in a hall.
export class SpellStage {
  static readonly size: Point = [15, 9.4];
  // How much more of the floor there is past the stage, each way.
  private static readonly past = [8, 5] as const;
  private static readonly dusk = [0.62, 0.64, 0.78, 1.4] as const;
  private static readonly flat = `precision highp float; varying vec2 at; uniform sampler2D map;
void main() { vec4 c = texture2D(map, at); if (c.a < 0.5) { discard; } gl_FragColor = c; }`;
  private readonly card: GlCard;
  private readonly lights: EffectPainter;
  private readonly spells: SpellPainter;
  private readonly pictures: Readonly<Record<Stands['who'] | 'floor', WebGLTexture>>;
  private field?: Target;
  constructor(readonly canvas: HTMLCanvasElement) {
    this.card = new GlCard(canvas, corners, ['place', 'shape', 'turn', 'own', 'stands']);
    this.lights = new EffectPainter(this.card, new FireLight(new Blocks([])));
    this.spells = new SpellPainter(this.card);
    const { card } = this, { size: [across, down], past: [dx, dy] } = SpellStage;
    this.pictures = { mage: card.picture(SpellPeople.mage()), friend: card.picture(SpellPeople.friend()),
      foe: card.picture(SpellPeople.foe()), floor: card.picture(SpellPeople.floor([across + 2 * dx, down + 2 * dy])) };
  }
  draw(seen: Seen, people: readonly Stands[], seconds: number): void {
    const { card, card: { gl }, canvas: { width: wide, height: tall } } = this, [across, down] = SpellStage.size;
    const scale = Math.min(wide / across, tall / down);
    const view = { x: (wide - across * scale) / 2, y: (tall - down * scale) / 2, scale, wide, tall };
    gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    this.field = card.target(this.field, Math.ceil(wide / 4), Math.ceil(tall / 4));
    card.onto(this.field, [0, 0, 0, 1]);
    this.lights.lights(EffectPlan.lights(seen.lights, view, seconds));
    card.onto(undefined, [0.02, 0.02, 0.03, 1]);
    this.stood(people, view);
    card.use(shine, { sky: SpellStage.dusk }, { field: this.field.picture });
    gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR);
    card.draw(card.box([0, 0, wide, tall], (a, b) => [a, 1 - b, 1, ...Array<number>(15).fill(0)]));
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST);
    this.spells.draw(seen.drawn, view, seconds, { deep: SpellStage.deep, about: people.map(p => p.at) });
  }
  private static deep(row: number): number { return 0.8 - 1.6 * Math.max(0, Math.min(1, row / SpellStage.size[1])); }
  // The floor, and then whoever stands on it, each as far from the eye as their feet.
  private stood(people: readonly Stands[], { x, y, scale }: View): void {
    const { card, card: { gl }, pictures } = this, none = Array<number>(15).fill(0);
    const [dx, dy] = SpellStage.past, [across, down] = [SpellStage.size[0] + dx, SpellStage.size[1] + dy];
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    card.use(SpellStage.flat, {}, { map: pictures.floor });
    const all = [x - dx * scale, y - dy * scale, x + across * scale, y + down * scale] as const;
    card.draw(card.box(all, (a, b) => [a, b, ...none, 0.95]));
    for (const { at: [px, py], who } of people) {
      const [l, t] = [x + (px - 0.55) * scale, y + (py - 1.5) * scale], deep = SpellStage.deep(py);
      card.use(SpellStage.flat, {}, { map: pictures[who] });
      card.draw(card.box([l, t, l + 1.1 * scale, t + 1.65 * scale], (a, b) => [a, b, ...none, deep]));
    }
    gl.depthMask(false);
  }
}

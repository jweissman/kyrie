import { GroundHeights } from 'kyr-cartographer';
import type { Frame } from '../arenas/arena-painter';
import type { Arena } from '../arenas/arena-types';
import { ArenaWell } from '../arenas/arena-well';
import type { GlCard, Target } from '../effects/gl-card';
import { OwnEyes } from '../arenas/own-eyes';
import { AiryPainter } from './airy-painter';
import { SolidDays } from './solid-days';
import { SolidLit } from './solid-lit';
import { SolidLoose } from './solid-loose';
import { SolidPlaces } from './solid-places';
import { SolidProgram } from './solid-program';
import { SolidScene } from './solid-scene';
import { dayed, heavenInks, lampCorners, lampSees, solid, solidCorners, solidNear, sunned, sunSees } from './solid-shader';
import { SoftLight } from './soft-light';
import type { Four, SolidPlace, V } from './solid-types';
import { StoneNotes } from './stone-notes';
import { laid, water, waterCorners, whole } from './solid-water';

interface Kept { scene: SolidScene; lit: SolidLit; by: Programs; loose: SolidLoose; shaded?: string; was?: string }
interface Glass { laid: Target; drawn: WebGLFramebuffer; held: readonly WebGLRenderbuffer[] }
type Programs = Readonly<Record<'near' | 'solid' | 'water' | 'laid' | 'lamp' | 'heaven', SolidProgram>>;
// By one lamp; by the sun; or by a sun that goes on along the place.
type Light = 'lamp' | 'sun' | 'days';
type Told = Readonly<Record<string, readonly number[]>>;

// A place that is made of solids (SolidPlaces), drawn whole by the card in the place of its floors' pictures: all of
// it in depth, with one lamp that throws shadows, the light that comes about corners, and water that it is seen in.
// It leaves behind how far off each point is, as whoever stands there is sorted by. Nothing is drawn so until the
// light is there that the site's build worked out (scripts/solid-lights.ts).
export class SolidPainter {
  private readonly kept = new Map<string, Kept>();
  private readonly asked = new Set<string>();
  // Those for a lamp, and those for the sun.
  // And for what a garden has besides.
  private airy?: AiryPainter;
  private readonly programs: Partial<Record<Light, Programs>> = {};
  private last?: { kept: Kept; told: Told };
  private static readonly none = Array<number>(12).fill(-99);
  private readonly notes = new StoneNotes();
  private glass?: Glass;
  private full?: Glass;
  // The house that whoever plays is in, or was in last, and how far it is opened.
  private home?: { at: Four; open: number; when: number };
  private housed({ rooms = [] }: SolidPlace, [x, y, up]: V, seconds: number): Told {
    const now = rooms.find(({ at: [l, t, w, h] }) => x > l && y > t && x < l + w && y < t + h)?.at, { home } = this;
    const by = Math.min(1, Math.max(0, seconds - (home?.when ?? 0)) / 0.28), same = !now || home?.at === now;
    this.home = { at: now ?? home?.at ?? [0, 0, 0, 0], when: seconds,
      open: Math.max(0, Math.min(1, (same ? home?.open ?? 0 : 0) + (now ? by : -by))) };
    const { at: [l, t, w, h], open } = this.home;
    return { home: [l - 0.8, t - 0.8, l + w + 0.8, t + h + 0.8], lid: [up + 1.25, open, 0, 0] };
  }
  constructor(private readonly card: GlCard) {}
  // Its programs, its faces and its light, before they are wanted.
  async ahead(arena: Arena, wait: () => Promise<unknown>): Promise<void> {
    const { storeyed } = arena, told = storeyed?.solids, name = told?.of;
    if (!told || !name) { return; }
    this.kept.get(name)?.loose.ahead(arena);
    if (this.asked.has(name)) { return; }
    this.asked.add(name);
    try {
      const file = await fetch(`made/${name}.light`);
      if (!file.ok) { return; }
      const light = new Uint8Array(await file.arrayBuffer());
      const place = SolidPlaces.of(name)!, by: Light = place.days ? 'days' : place.day ? 'sun' : 'lamp';
      const made = this.programs[by] ??= this.made(by);
      const net = place.day ? await this.netted() : undefined;
      await wait();
      const [w, h, d] = SoftLight.size(place);
      if (light.length !== w * h * d * 6) { throw new Error(`The light of ${name} is not for this place.`); }
      if (place.airy) { this.airy ??= new AiryPainter(this.card); }
      while (Object.values(made).some(p => !p.ready) || this.airy?.ready === false) { await wait(); }
      if (place.airy) { this.airy!.ahead(place.airy); }
      const scene = new SolidScene(this.card, place, light, { lamp: made.lamp, net }), loose = new SolidLoose(scene, told.at);
      loose.ahead(arena);
      this.kept.set(name, { scene, loose, by: made, lit: new SolidLit(place, told.at, light) });
    } catch (e) { console.error('The place is not drawn in solids', e); }
  }
  // The net of light, as the site's build made it; without that there is none on any bed.
  private async netted(): Promise<WebGLTexture | undefined> {
    const file = await fetch('made/net.webp');
    return file.ok ? this.card.tile(await createImageBitmap(await file.blob())) : undefined;
  }
  private made(light: Light): Programs {
    const { card: { gl } } = this;
    return { heaven: new SolidProgram(gl, whole, heavenInks), near: new SolidProgram(gl, solidCorners, solidNear),
      solid: new SolidProgram(gl, solidCorners,
        { lamp: solid, sun: sunned, days: dayed }[light]),
      water: new SolidProgram(gl, waterCorners, water), laid: new SolidProgram(gl, whole, laid),
      lamp: new SolidProgram(gl, lampCorners, light === 'lamp' ? lampSees : sunSees) };
  }
  // Whether an arena is drawn so, and how whoever is there is lit.
  light({ storeyed }: Arena, up: number): SolidLit | undefined {
    const lit = this.kept.get(storeyed?.solids?.of ?? '')?.lit;
    if (lit) { lit.up = up; lit.ground = this.grounds(storeyed!); }
    return lit;
  }
  // How high the ground is, kept for as long as the same is told.
  private ground?: { of: unknown; heights: GroundHeights };
  private grounds({ ground }: NonNullable<Arena['storeyed']>): GroundHeights | undefined {
    if (ground && this.ground?.of !== ground) { this.ground = { of: ground, heights: new GroundHeights(ground) }; }
    return ground && this.ground!.heights;
  }
  // Whether what is loose, of such a kind, is drawn here and by no picture.
  has({ storeyed }: Arena, kind: string): boolean { return this.kept.get(storeyed?.solids?.of ?? '')?.loose.has(kind) ?? false; }
  // Where all that is loose lies now; and its shadows, once nothing of it moves.
  private lies(kept: Kept, { arena, loose = [] }: Frame): void {
    kept.loose.ahead(arena);
    kept.loose.lies(arena.kind, loose);
    const { told } = kept.loose;
    if (told === kept.was && told !== kept.shaded) { kept.shaded = told; kept.scene.shades(kept.by.lamp, kept.loose); }
    kept.was = told;
  }
  paint(frame: Frame): void {
    const { arena: { storeyed, box: [, top, , high] }, storeys, seconds } = frame;
    const { of, at: [left, over] } = storeyed!.solids!, kept = this.kept.get(of)!, { scene } = kept, { place } = scene;
    const { card: { gl } } = this, { view: { x, y, scale, wide, tall }, focal, up, well } = storeys!;
    const [far, open] = ArenaWell.through(well, up), { lo, hi } = place;
    this.lies(kept, frame);
    const flicker = place.day ? 1 : 1 + 0.05 * Math.sin(seconds * 9) * Math.sin(seconds * 3.7);
    const { lamp, bright } = SolidDays.at(place, (well.at[0] - x) / scale - left);
    const who = [(well.at[0] - x) / scale - left, well.row - over, up] as const;
    const told: Told = { moved: SolidScene.still, eye: [x + left * scale, y + over * scale, scale, focal],
      page: [wide / 2, tall / 2, wide, tall], flip: [place.water, 0, up, 0],
      rows: [top - over, high, well.row - over, place.edge],
      well: [well.at[0], tall - well.at[1], far, Math.max(open, well.open)], lo: [...lo, 0],
      span: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], place.foot], lamp: [...lamp, bright * flicker],
      ...this.housed(place, who, seconds), ...OwnEyes.tells(who, tall), when: [seconds % 6400, 0, 0, 0],
      ...place.days ? SolidDays.told(place, who[0], scene.days) : place.day && { sun: scene.sun }, ...place.day && { crown: place.crown ?? [0, 0, 1, 0],
        falls: place.falls ?? [0, 0, 0, 0], who: [...who, 0], struck: this.notes.struck(place, who, seconds),
        pools: place.pools ?? SolidPainter.none, ...place.course && { course: place.course } } };
    this.last = { kept, told: { ...told, when: [seconds % 6400, 1, 0, 0] } };
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
    const wet = Number.isFinite(place.edge);
    if (wet) {
      this.glass = this.sized(this.glass, [Math.ceil(wide / 2), Math.ceil(tall / 2)]);
      this.onto(this.glass, () => { this.solids(kept, { ...told, flip: [place.water, 1, up, 0] }); });
    }
    this.full = this.sized(this.full, [wide, tall]);
    this.onto(this.full, () => {
      if (OwnEyes.on) { this.heaven(kept, told); }
      // What the first kept is coloured and nothing else, so that what is open about whoever plays stays so.
      this.nearest(kept, told);
      gl.depthFunc(gl.EQUAL);
      this.solids(kept, told);
      if (place.airy) { this.airy!.coloured(place.airy, told, scene.pictures); }
      gl.depthFunc(gl.LEQUAL);
      if (place.airy) { this.airy!.mist(place.airy, told, scene.pictures); }
      if (!wet) { return; }
      kept.by.water.use(told, { ...scene.pictures, glass: [gl.TEXTURE_2D, this.glass!.laid.picture] });
      scene.drawWater();
    });
    this.laid(kept, told, this.full.laid.picture);
  }
  // What is between the eye and whoever plays, over them.
  before(): void {
    const { last, card: { gl } } = this;
    if (!last?.kept.scene.place.airy) { return; }
    const { kept: { scene: { place: { airy }, pictures } }, told } = last;
    gl.disable(gl.DEPTH_TEST);
    this.airy!.mist(airy, told, pictures);
    gl.enable(gl.BLEND);
  }
  private heaven({ by }: Kept, told: Told): void {
    const { card: { gl } } = this;
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    by.heaven.use(told);
    gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  }
  private nearest({ scene, by, loose }: Kept, told: Told): void {
    const { card: { gl } } = this;
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(false, false, false, false);
    by.near.use(told);
    scene.draw();
    loose.each(moved => { by.near.use({ moved }); });
    if (scene.place.airy) { this.airy!.nearest(scene.place.airy, told); }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(true, true, true, true);
  }
  private solids({ scene, by, loose }: Kept, told: Told): void {
    by.solid.use(told, scene.pictures);
    scene.draw();
    loose.each(moved => { by.solid.use({ moved }); });
  }
  // On the canvas, with the depth of each point, and the card left as the rest of the hall has it.
  private laid({ by, scene: { place: { lamp: [x, y, z], day } } }: Kept, { eye, page, flip, well }: Told,
    shown: WebGLTexture): void {
    const { card, card: { gl } } = this, [a, b, scale, focal] = eye as [number, number, number, number];
    const [mx, my, wide, tall] = page as [number, number, number, number], up = z - flip![2]!;
    const k = focal / (focal - up * scale), at = [mx + (a + x * scale - mx) * k,
      my + (b + (y - 1.15 * up) * scale - my) * k] as const;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, wide, tall);
    gl.depthFunc(gl.ALWAYS);
    by.laid.use({ well: well!, halo: [at[0], tall - at[1], scale * 3.2, day || OwnEyes.on ? 0 : 0.55],
      crisp: [day ? 0.55 : 0, 0, 0,
      0] },
      { shown: [gl.TEXTURE_2D, shown] });
    gl.bindVertexArray(null);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND);
    card.back();
  }
  private onto({ drawn, laid: { frame, wide, tall } }: Glass, draw: () => void): void {
    const { card: { gl } } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, drawn); gl.viewport(0, 0, wide, tall);
    gl.clearColor(0.0016, 0.0022, 0.004, 0.9); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    draw();
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, drawn); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, frame);
    gl.blitFramebuffer(0, 0, wide, tall, 0, 0, wide, tall, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }
  // A picture so large, of light and not of ink, and what it is drawn on first, at four points to one.
  private sized(was: Glass | undefined, [wide, tall]: readonly [number, number]): Glass {
    const { card: { gl } } = this;
    if (was?.laid.wide === wide && was.laid.tall === tall) { return was; }
    for (const h of was?.held ?? []) { gl.deleteRenderbuffer(h); }
    if (was) {
      gl.deleteFramebuffer(was.drawn); gl.deleteFramebuffer(was.laid.frame); gl.deleteTexture(was.laid.picture);
    }
    gl.getExtension('EXT_color_buffer_float');
    const [picture, frame, drawn] = [gl.createTexture(), gl.createFramebuffer(), gl.createFramebuffer()];
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, wide, tall);
    this.card.read(gl.LINEAR, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, drawn);
    const held = ([[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]] as const)
      .map(([of, at]) => {
        const one = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, one);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, of, wide, tall);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, one);
        return one;
      });
    return { laid: { picture, frame, wide, tall }, drawn, held };
  }
}

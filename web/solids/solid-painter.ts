import { GroundHeights } from 'kyr-cartographer';
import type { Frame } from '../arenas/arena-painter';
import type { Arena } from '../arenas/arena-types';
import { ArenaWell } from '../arenas/arena-well';
import type { Effect } from '../effects/effect-types';
import type { GlCard, Target } from '../effects/gl-card';
import type { MadeFor } from '../effects/hall-making';
import { OwnEyes } from '../arenas/own-eyes';
import { AiryPainter } from './airy-painter';
import { SolidBlocks } from './solid-blocks';
import { SolidDays } from './solid-days';
import { SolidFile } from './solid-file';
import { SolidGlows } from './solid-glows';
import { Kinds } from './solid-kinds';
import { SolidLit } from './solid-lit';
import { SolidLoose } from './solid-loose';
import { SolidPlaces } from './solid-places';
import { SolidProgram } from './solid-program';
import { SolidScene } from './solid-scene';
import { dayed, heavenInks, lampCorners, lampSees, SolidMist, solid, solidCorners, solidNear, sunned,
  sunSees } from './solid-shader';
import { SoftLight } from './soft-light';
import type { Block, Four, SolidPlace, SolidStuff, V } from './solid-types';
import { SolidWarm } from './solid-warm';
import { StoneNotes } from './stone-notes';
import { laid, water, waterCorners, whole } from './solid-water';

interface Kept { scene: SolidScene; lit: SolidLit; by: Programs; loose: SolidLoose; shaded?: string; was?: string }
interface Glass { laid: Target; drawn: WebGLFramebuffer; held: readonly WebGLRenderbuffer[] }
type Programs = Readonly<Record<'near' | 'solid' | 'water' | 'laid' | 'lamp' | 'heaven', SolidProgram>>;
// By one lamp; by the sun; or by a sun that goes on along the place.
type Light = ReturnType<typeof SolidPlaces.light>;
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
  // Of the last frame, for whoever measures it: how many blocks were asked for, and how many faces there are in those;
  // and how many faces the lamp or the sun saw, which are drawn once and never again.
  blocks = 0;
  seen = 0;
  cast = 0;
  constructor(private readonly card: GlCard) {}
  // Its programs, its faces and its light, before they are wanted.
  async ahead({ arena, canvas, fought }: Pick<Frame, 'arena' | 'canvas'> & Pick<MadeFor, 'fought'>,
    wait: () => Promise<unknown>): Promise<void> {
    const { storeyed } = arena, told = storeyed?.solids, name = told?.of;
    if (!told || !name) { return; }
    this.kept.get(name)?.loose.ahead(arena);
    if (this.asked.has(name)) { return; }
    this.asked.add(name);
    try {
      const coming = fetch(`made/${name}.light`), by = SolidPlaces.light(name), made = this.taken(name, fought);
      if (SolidPlaces.leafy(name)) { this.airy ??= new AiryPainter(this.card); }
      if (SolidPlaces.filed.includes(name)) { void this.place(name); }
      const file = await coming;
      if (!file.ok) { return; }
      const light = new Uint8Array(await file.arrayBuffer()), net = by === 'lamp' ? undefined : await this.netted();
      const place = await this.warmed(name, made, { canvas, wait });
      const [w, h, d] = SoftLight.size(place);
      if (light.length !== w * h * d * 6) { throw new Error(`The light of ${name} is not for this place.`); }
      if (place.airy) { this.airy!.ahead(place.airy); }
      const scene = new SolidScene(this.card, place, light, { lamp: made.lamp, net }), loose = new SolidLoose(scene,
        told.at);
      loose.ahead(arena);
      this.kept.set(name, { scene, loose, by: made, lit: new SolidLit(place, told.at, light) });
    } catch (e) { console.error('The place is not drawn in solids', e); }
  }
  // The solids are made while the card is at the first use of their programs; or at the programs, where it has not done
  // those so soon.
  private static readonly soon = 900;
  private async warmed(name: string, made: Programs, { canvas, wait }: Pick<Frame, 'canvas'>
    & { wait: () => Promise<unknown> }): Promise<SolidPlace> {
    const airy = SolidPlaces.leafy(name) ? this.airy : undefined;
    const all = [...Object.values(made), ...airy ? [airy] : []], { card } = this, warm = new SolidWarm(card);
    const end = performance.now() + SolidPainter.soon;
    let ready = false;
    while (!ready) {
      if (performance.now() > end) { void this.place(name); }
      await wait();
      ready = all.every(p => p.ready);
    }
    this.full = this.sized(this.full, canvas);
    this.onto(this.full, () => { warm.use(made, SolidPlaces.light(name), airy); });
    card.gl.bindFramebuffer(card.gl.FRAMEBUFFER, null);
    card.back(); warm.begun();
    const place = await this.place(name);
    do { await wait(); } while (!warm.done);
    return place;
  }
  // One so large that it would be waited for is had from a file of its own.
  private place(name: string): Promise<SolidPlace> { return this.places[name] ??= this.stood(name); }
  private readonly places: Record<string, Promise<SolidPlace>> = {};
  private async stood(name: string): Promise<SolidPlace> {
    if (SolidPlaces.filed.includes(name)) {
      try {
        const file = await fetch(`made/${name}.solids`);
        if (file.ok) { return await SolidFile.unpacked(file); }
      } catch (e) { console.error('The place is made on the page', e); }
    }
    return SolidPlaces.of(name)!;
  }
  // The net of light, as the site's build made it; without that there is none on any bed.
  private async netted(): Promise<WebGLTexture | undefined> {
    const file = await fetch('made/net.webp');
    return file.ok ? this.card.tile(await createImageBitmap(await file.blob())) : undefined;
  }
  // Whoever comes to a place by another has one set of them for all. A fight that opens in one waits for it, and the
  // greatest of them has no more in it there than that place is made of.
  private taken(name: string, fought?: boolean): Programs {
    const by = SolidPlaces.light(name), few = fought && !this.programs[by] ? SolidPlaces.few[name] : undefined;
    return few ? this.made(by, few) : this.programs[by] ??= this.made(by);
  }
  private made(light: Light, few?: readonly SolidStuff[]): Programs {
    const { card: { gl } } = this, inks = { lamp: solid, sun: sunned, days: dayed }[light];
    return { heaven: new SolidProgram(gl, whole, heavenInks), near: new SolidProgram(gl, solidCorners, solidNear),
      solid: new SolidProgram(gl, solidCorners,
        few ? Kinds.only(inks, few) : inks),
      water: new SolidProgram(gl, waterCorners, water[light === 'lamp' ? 'lamp' : 'sun']), laid: new SolidProgram(gl, whole, laid),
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
  // How high the upper floor is of two that are one for a fight (HallJoined); and the squares of the stairs there are,
  // by two corners of each.
  private upper({ beside, ground, all }: NonNullable<Arena['storeyed']>): number {
    return beside && ground ? all.at(-1)!.up : 0;
  }
  private static steps({ solids: { stairs } }: SolidPlace): readonly number[] {
    return [0, 1, 2].flatMap(i => {
      const [x, y, w, h] = stairs[i]?.at ?? [-99, -99, 0, 0];
      return [x, y, x + w, y + h];
    });
  }
  private high(of: NonNullable<Arena['storeyed']>): ((at: readonly [number, number]) => number) | undefined {
    const ground = this.grounds(of);
    return ground?.at.bind(ground);
  }
  // Whether what is loose, of such a kind, is drawn here and by no picture.
  has({ storeyed }: Arena,
    kind: string): boolean { return this.kept.get(storeyed?.solids?.of ?? '')?.loose.has(kind) ?? false; }
  // Where all that is loose lies now; and its shadows, once nothing of it moves.
  private lies(kept: Kept, { arena, loose = [] }: Frame): void {
    kept.loose.ahead(arena);
    kept.loose.lies(arena.kind, loose);
    const { told } = kept.loose;
    if (told === kept.was && told !== kept.shaded) { kept.shaded = told; kept.scene.shades(kept.by.lamp, kept.loose); }
    kept.was = told;
  }
  // How far what goes round there has gone, a little under once in ten seconds: it comes to that by degrees, as a wheel
  // does that the water is let on to, and is found going by whoever comes to it so.
  private gone = { far: 0, pace: 0, when: -1 };
  private rounds({ round }: SolidPlace, { arena: { abroad }, seconds }: Frame): readonly number[] {
    if (!round) { return SolidPainter.still; }
    const { gone } = this, to = abroad?.[round.of] === 'going' ? 0.65 : 0, first = gone.when < 0;
    const since = Math.min(0.1, Math.max(0, seconds - gone.when));
    gone.pace = first ? to : gone.pace + Math.max(-since * 0.16, Math.min(since * 0.16, to - gone.pace));
    gone.far = (gone.far + gone.pace * since) % (2 * Math.PI); gone.when = seconds;
    return [...round.at, gone.far, 0];
  }
  private static readonly still: readonly number[] = [0, 0, 0, 0];
  paint(frame: Frame, glows: readonly Effect[] = []): void {
    const { arena: { storeyed, box: [, top, , high] }, storeys, seconds } = frame;
    const { of, at: [left, over] } = storeyed!.solids!, kept = this.kept.get(of)!, { scene } = kept, { place } = scene;
    const { card: { gl } } = this, { view: { x, y, scale, wide, tall }, focal, up, well } = storeys!;
    const [far, open] = ArenaWell.through(well, up), { lo, hi } = place;
    this.lies(kept, frame);
    this.misty = !!place.misty;
    const flicker = place.day ? 1 : 1 + 0.05 * Math.sin(seconds * 9) * Math.sin(seconds * 3.7);
    const { lamp, bright } = SolidDays.at(place, (well.at[0] - x) / scale - left);
    const who = [(well.at[0] - x) / scale - left, well.row - over, up] as const;
    const glow = SolidGlows.of(glows, { from: [left, over], about: [who[0], who[1]], up, day: place.day,
      high: this.high(storeyed!) });
    const told: Told = { round: this.rounds(place, frame), glow, moved: SolidScene.still,
      chosen: SolidPainter.chosen(frame),
      eye: [x + left * scale, y + over * scale, scale, focal],
      page: [wide / 2, tall / 2, wide, tall], flip: [place.water, 0, up, this.upper(storeyed!)],
      steps: SolidPainter.steps(place),
      rows: [top - over, high, well.row - over, place.edge],
      well: [well.at[0], tall - well.at[1], far, Math.max(open, well.open)], lo: [...lo, place.misty ? 1 : 0],
      span: [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], place.foot], lamp: [...lamp, bright * flicker],
      ...this.housed(place, who, seconds), ...OwnEyes.tells(who, tall), when: [seconds % 6400, 0, 0, 0],
      ...place.days ? SolidDays.told(place, who[0], scene.days) : place.day && { sun: scene.sun },
        ...place.day && { crown: place.crown ?? [0, 0, 1, 0],
        falls: place.falls ?? [0, 0, 0, 0], who: [...who, 0], struck: this.notes.struck(place, who, seconds),
        pools: place.pools ?? SolidPainter.none, ...place.course && { course: place.course } } };
    this.last = { kept, told: { ...told, when: [seconds % 6400, 1, 0, 0] } };
    const leaves = SolidPainter.crowned(told, frame);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
    const wet = Number.isFinite(place.edge);
    if (wet) {
      this.glass = this.sized(this.glass, [Math.ceil(wide / 2), Math.ceil(tall / 2)]);
      const turned = { ...told, flip: [place.water, 1, up, 0] };
      this.onto(this.glass, () => { this.solids(kept, turned, SolidBlocks.seen(place.solids.blocks, turned)); });
    }
    this.full = this.sized(this.full, [wide, tall]);
    const seen = SolidBlocks.seen(place.solids.blocks, told);
    [this.blocks, this.seen, this.cast] = [seen.length, SolidBlocks.faces(seen), scene.cast];
    this.onto(this.full, () => {
      if (OwnEyes.on) { this.heaven(kept, told); }
      // What the first kept is coloured and nothing else, so that what is open about whoever plays stays so.
      this.nearest(kept, told, seen, leaves);
      gl.depthFunc(gl.EQUAL);
      this.solids(kept, told, seen);
      if (place.airy) { this.airy!.coloured(place.airy, leaves, scene.pictures); }
      gl.depthFunc(gl.LEQUAL);
      if (place.airy) { this.airy!.mist(place.airy, told, scene.pictures); }
      if (!wet) { return; }
      kept.by.water.use(told, { ...scene.pictures, glass: [gl.TEXTURE_2D, this.glass!.laid.picture] });
      scene.drawWater();
    });
    this.laid(kept, told, this.full.laid.picture);
  }
  // How the leaves are told of the place. In a fight the crowns are open so far about whoever plays (Frame.opens),
  // before them and behind them, and lower down, to over the hedges; their shadow is laid once, and lies there still.
  // In a walk those before whoever plays are open close about them, and as far as the well goes where that is open too;
  // from their own eyes all of them are there.
  private static readonly parts = 2.4;
  static crowned(told: Told, { opens, storeys }: Pick<Frame, 'opens' | 'storeys'>): Told {
    const { well: [x, y, far, open] = [], rows: [top, high, , edge] = [] } = told, { scale } = storeys!.view;
    if (!opens) {
      const near = this.parts * scale;
      return { ...told, bough: [2.2, 0, 0, 0],
        ...!OwnEyes.on && { well: [x!, y!, near + Math.max(0, far! - near) * open!, 1] } };
    }
    return { ...told, well: [x!, y!, opens.reach * scale, 1],
      rows: [top!, high!, -99, edge!], bough: [1.4, 0, 0, 0] };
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
  // The box of what is pointed at, by the place's own squares: none of somebody, who is lit by whoever draws them.
  private static chosen({ outlined, arena: { storeyed } }: Frame): readonly number[] {
    const { at: [left, top] } = storeyed!.solids!, { up } = storeyed!;
    if (!outlined?.high || outlined.kind === 'somebody') { return SolidPainter.nothing; }
    const { at: [x, y, w, h], high } = outlined, more = 0.07;
    return [x - left - more, y - top - more, up + 0.03, 0,
      x - left + w + more, y - top + h + more, up + high / 1.15 + more, 0];
  }
  private static readonly nothing: readonly number[] = [0, 0, 0, 0, -1, -1, -1, 0];
  private heaven({ by }: Kept, told: Told): void {
    const { card: { gl } } = this;
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    by.heaven.use(told);
    gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  }
  private nearest({ scene, by, loose }: Kept, told: Told, seen: readonly Block[], leaves: Told): void {
    const { card: { gl } } = this;
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(false, false, false, false);
    by.near.use(told);
    scene.draw(seen);
    loose.each(moved => { by.near.use({ moved }); });
    if (scene.place.airy) { this.airy!.nearest(scene.place.airy, leaves); }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.colorMask(true, true, true, true);
  }
  private solids({ scene, by, loose }: Kept, told: Told, seen: readonly Block[]): void {
    by.solid.use(told, scene.pictures);
    scene.draw(seen);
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
  private static readonly dark = [0.0016, 0.0022, 0.004] as const;
  private misty = false;
  private onto({ drawn, laid: { frame, wide, tall } }: Glass, draw: () => void): void {
    const { card: { gl } } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, drawn); gl.viewport(0, 0, wide, tall);
    const [r, g, b] = this.misty ? SolidMist : SolidPainter.dark;
    gl.clearColor(r, g, b, 0.9); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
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

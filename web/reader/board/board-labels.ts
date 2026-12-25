import { HexLand } from '../hex-land';
import { type Camera, Vector3 } from 'three';
import { BoardGlyphs } from './board-glyphs';
import { BoardCamera } from './board-camera';
import type { BoardHooks, BoardMark } from './board-types';
import { BoardModel } from './board-model';
import { Typography } from '../../../src/presentation/typography';

interface Label {
  el: HTMLElement; at: Vector3; cell: number; id: string; town: boolean; w: number; h: number; name?: HTMLElement;
  // Only heard of, or not made out: over its hex whether or not the hex is known, the mist under it; only heard of,
  // its name always told.
  // named: near, its name said beside its sign wherever there is the room for it.
  afar?: boolean; told?: boolean; named?: boolean;
}
// Few words on the board: each town by its name, each place known by the sign of its kind centred over it (its name
// beside it only when it is pointed at, chosen or reached by Tab), and where you are. Each is a button, reached by Tab
// and chosen with Enter or a touch, as on the flat map; kept over the land as the view moves, a town's name given up
// where it would cover another, a sign where it would cover a town's name. A place only heard of is an empty ring and
// the name it was told by over the mist, where it is said to be (a town, its name); something not made out, a
// question.
export class BoardLabels {
  // Half the room a sign's plate takes across, by which a sign stands centred over its place, its name to the right of
  // it: 27 px for every sign, a smaller plate (a way's, one only heard of) by its margins (book.css, .board-sign i:
  // test/small/board-sign-width). It is not the sign's height, a way's 21: read by that, a way held at the edge of the
  // safe zone had stood 6 px past it.
  static readonly HALF = 13.5;
  // Near, its plate is 20 px (aside.css).
  private get half(): number { return this.on.near ? 10 : BoardLabels.HALF; }
  readonly layer = document.createElement('div');
  private readonly labels: Label[] = [];
  private readonly v = new Vector3();
  private readonly w = new Vector3();
  // place: near, the place of the hex you are at.
  private you?: { el: HTMLElement; at: Vector3; cell: number; place?: string };
  private walking?: { way: Vector3[]; from: number; ms: number };
  // How much was known of each place of each country the last time its map was open; and the places found, or come
  // to be known better, since: each pulses once in gold as its country arrives (REV-06's discovery pulse).
  private static readonly last = new Map<string, Map<string, string>>();
  private fresh = new Set<string>();
  // What is told of a label's hex: that it has the keys' focus (to be drawn toward), or has lost it; and how far the
  // hex stands below where it belongs, and whether what is on it is shown yet.
  // near: the labels of a hex seen near (BoardNear): each named where there is room, and none of them a button, for
  // nothing is done by one but its name said.
  constructor(host: HTMLElement, private readonly on: { hooks: BoardHooks; heed(this: void, cell?: number): void;
    up(this: void, cell: number): [number, boolean]; near?: boolean }) {
    this.layer.className = 'board-labels'; host.appendChild(this.layer);
  }
  town(m: BoardMark, at: Vector3): void {
    // A town only heard of, by the name it was told by, as the told names of places are.
    const el = this.button(m, 'board-town'); el.textContent = m.state === 'heard' ? m.name : m.name.toUpperCase();
    BoardLabels.dress(el, m);
    this.add({ el, at, cell: m.cell, id: m.id, town: true, w: 0, h: 0, afar: BoardLabels.afar(m) });
  }
  // A place's sign: centred in its ring, the sign of its kind; only heard of, a ring of dashes with the name it was
  // told by always beside it, and the sign of what it is said to be where that is known (a barrow, a cave: the owner,
  // 4 November); not made out, its kind if its shape tells it, else a question.
  sign(m: BoardMark, at: Vector3): void {
    const el = this.button(m, `board-sign ${m.kind}`), name = document.createElement('span'),
      told = m.state === 'heard', kind = HexLand.kinds.has(m.kind),
      named = !!this.on.near;
    el.innerHTML = told && !kind ? '<i></i>'
      : `<i>${BoardGlyphs.svg(m.state === 'unknown' && !kind ? 'unknown' : m.kind)}</i>`;
    name.className = 'name'; name.textContent = Typography.curl(m.name.replace(/^the /, '')); name.hidden = !told && !named; el.appendChild(name);
    BoardLabels.dress(el, m);
    this.add({ el, at, cell: m.cell, id: m.id, town: false, w: 0, h: 0, name, afar: BoardLabels.afar(m), told, named });
  }
  // What the place is to the company (see PlaceFacets), as its rows in the menu say it: its one colour, a pip beside
  // its name and its sign's ring in that colour, and a companion's icon (the owner, 17 November: a gold act, and no
  // gold on the map; a town with someone who might join, and nothing on its label).
  private static dress(el: HTMLElement, m: BoardMark): void {
    if (!m.tone && !m.companion) { return; }
    const facets = document.createElement('span');
    facets.className = 'board-facets'; facets.setAttribute('aria-hidden', 'true');
    if (m.tone) {
      el.dataset.tone = m.tone; el.style.setProperty('--mark-tone', `var(--tone-${m.tone})`);
      facets.insertAdjacentHTML('beforeend', '<b class="board-pip"></b>');
    }
    if (m.companion) {
      el.dataset.companion = '';
      facets.insertAdjacentHTML('beforeend', BoardGlyphs.companion);
    }
    // On a sign's plate, at its shoulder, where no name or card covers it; before a town's name.
    const plate = el.querySelector('i');
    if (plate) { plate.appendChild(facets); } else { el.prepend(facets); }
  }
  remember(key: string, marks: BoardMark[]): void {
    const before = BoardLabels.last.get(key), rank = ['unknown', 'heard', 'seen', 'visited'];
    BoardLabels.last.set(key, new Map(marks.map(m => [m.id, m.state])));
    if (!before) { return; }
    this.fresh = new Set(marks.filter(m => !before.has(m.id)
      || rank.indexOf(m.state) > rank.indexOf(before.get(m.id)!)).map(m => m.id));
  }
  static afar(m: BoardMark): boolean { return m.state === 'heard' || m.state === 'unknown'; }
  // You, as a mark that says so: a plate over everything else on the map, the same size however near the view, a
  // short staff down to its shadow on the ground where you are; on the plate your face where there is one (a pin where
  // there is not, or it cannot be had); and the name or sign of where you are, saying so too.
  // at: a hex seen near, the place of it where you are.
  here(at: Vector3, cell: number, face?: string, place?: string): void {
    this.unhere();
    const el = document.createElement('span');
    el.className = 'board-you'; el.setAttribute('aria-current', 'location');
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'You are here');
    el.innerHTML = `<span class="you-plate you-dot">${BoardGlyphs.pin}</span><span class="you-staff"></span>`
      + '<span class="you-shadow"></span>'; this.layer.appendChild(el); this.you = { el, at, cell, place };
    if (face) { BoardLabels.face(el.querySelector('.you-plate')!, face); }
    for (const l of this.labels.filter(x => place === undefined ? x.cell === cell : x.id === place)) {
      l.el.setAttribute('aria-label', `${l.el.getAttribute('aria-label') ?? ''}, where you are`);
    }
  }
  // Your mark taken off (made again where you now are: see Board.update), and the labels it had said were yours.
  unhere(): void {
    const you = this.you;
    if (!you) { return; }
    you.el.remove(); this.you = undefined;
    for (const l of this.labels.filter(x => x.cell === you.cell)) {
      l.el.setAttribute('aria-label', (l.el.getAttribute('aria-label') ?? '').replace(/, where you are$/, ''));
    }
  }
  // Each place's label as it is drawn (see BoardModel.label), and the hex your mark is on.
  drawn(): { labels: Record<string, string>; here?: number } {
    return { labels: Object.fromEntries(this.labels.map(l => [l.id, BoardModel.label({ state: l.el.dataset.known as
      BoardMark['state'], visited: l.el.classList.contains('visited'), ...l.el.dataset.tone ? { tone: l.el.dataset.tone }
      : {}, companion: 'companion' in l.el.dataset })])), ...this.you ? { here: this.you.cell } : {} };
  }
  // Where your mark stands now, walking or not.
  at(): Vector3 | undefined { return this.you?.at; }
  // A place's label taken off, to be made again as it is now known.
  remove(id: string): void {
    for (const l of this.labels.filter(x => x.id === id)) {
      l.el.remove(); this.labels.splice(this.labels.indexOf(l), 1);
    }
  }
  // Your mark set walking along the way, a hex in about two thirds of a second, the whole in no less than a second
  // and a fifth and no more than six and a half (the page tells where it came to once it has: see ReaderApp.walk);
  // how long. A quarter of a second a hex had read as a jump, not a journey (the owner's play of 10 November).
  walk(way: Vector3[]): number {
    if (!this.you || way.length < 2) { return 0; }
    const ms = Math.min(6500, Math.max(1200, 650 * (way.length - 1)));
    this.walking = { way, from: performance.now(), ms };
    return ms;
  }
  // Your mark a step further along the way as the board is drawn; whether it is still walking.
  step(now: number): boolean {
    const w = this.walking, you = this.you;
    if (!w || !you) { return false; }
    const t = Math.min(1, Math.max(0, now - w.from) / w.ms), along = t * (w.way.length - 1);
    const i = Math.min(w.way.length - 2, Math.floor(along));
    you.at.lerpVectors(w.way[i]!, w.way[i + 1]!, along - i);
    if (t >= 1) { this.walking = undefined; }
    return true;
  }
  // A face on your plate in place of the pin, the pin again if the painting will not come.
  private static face(plate: Element, src: string): void {
    const img = document.createElement('img'), pin = plate.innerHTML;
    img.src = src; img.alt = ''; img.decoding = 'async'; img.draggable = false;
    img.addEventListener('error', () => { plate.classList.remove('faced'); plate.innerHTML = pin; });
    plate.classList.add('faced'); plate.replaceChildren(img);
  }
  // The place whose name or sign something on the page is (or is within), if it is one.
  of(target: EventTarget | null): { id: string; cell: number } | undefined {
    return target instanceof Node ? this.labels.find(l => l.el.contains(target)) : undefined;
  }
  // Each kept over its place on the land (moved as a picture already drawn, its shadows not drawn again at every step
  // of the view), rising with its hex as it comes to be known; a name only when its place is pointed at, chosen, bound
  // for or has the keys' focus. You first, and nothing else over you; then towns' names, given up where they would
  // cover one another, or what is over the map; then the signs, each given up where its plate would cover what is
  // placed already, but for one only heard of; then the names beside them, each given up where it would cover a sign
  // or another name. What is chosen, bound for or has the keys' focus is never given up.
  place(camera: Camera, size: [number, number], [chosen, pointed, bound]: (string | number | undefined)[]): void {
    const taken: DOMRect[] = [...document.querySelectorAll(BoardCamera.covers)].map(e => e.getBoundingClientRect());
    const box = this.layer.getBoundingClientRect(), focused = document.activeElement, half = this.half;
    // Near, a little inside its frame, so that no name's first letter is cut by it (OR-11401).
    const safe = this.on.near ? new DOMRect(box.x + 8, box.y + 4, box.width - 16, box.height - 8) : BoardLabels.zone();
    const foot = this.placeYou(camera, size, box, taken), mine = this.on.near && foot ? this.you?.place : undefined;
    const named: [Label, DOMRect, boolean][] = [], held = new Set(this.labels.filter(l => l.id === chosen
      || l.id === bound || l.el === focused));
    for (const l of [...this.labels].sort((a, b) => BoardLabels.rank(a, held) - BoardLabels.rank(b, held))) {
      const p = this.screen(l, camera, size), on = held.has(l);
      l.el.classList.remove('left');
      l.el.classList.toggle('chosen', l.id === chosen); l.el.classList.toggle('bound', l.id === bound);
      l.el.classList.toggle('pointed', BoardLabels.at(l, pointed)); l.el.classList.toggle('off', !p);
      const pressed = String(l.id === chosen);
      if (l.el.getAttribute('aria-pressed') !== pressed) { l.el.setAttribute('aria-pressed', pressed); }
      if (!p) { continue; }
      if (l.name) { l.name.hidden = !on && !BoardLabels.at(l, pointed) && !l.told && !l.named; }
      // Within the safe zone: a label at the edge of the view is drawn just inside it, beside its hex, still to be
      // chosen (the owner, 11 November late: never a place made hard to reach by the edge of the screen).
      l.el.classList.toggle('mine', l.id === mine);
      if (l.id === mine) { taken.push(this.own(l, foot!, box)); continue; }
      const at = this.stood(l, p, { box, safe, taken }), r = at.r, q = [p[0] + at.dx, p[1] + at.dy];
      l.el.style.transform = `translate(${l.town ? '-50%, -100%' : `-${half}px, -50%`}) `
        + `translate3d(${q[0]!.toFixed(1)}px, ${q[1]!.toFixed(1)}px, 0)`;
      // A sign only heard of keeps its plate wherever it falls, being all the map shows of it (the owner: heard of
      // is a marker); a lone tower heard of had been given up beside the town's card (the playtest of 7 November).
      const clash = BoardLabels.clash(r, taken), kept = on || !!l.told;
      l.el.classList.toggle('away', clash && !kept);
      if (clash && !kept) { continue; }
      taken.push(r);
      // The name where it stands in its sign, as wide as it is now it is shown (a sign is measured with its name away).
      if (l.name && !l.name.hidden && !l.town) {
        const high = Math.max(l.h, l.name.offsetHeight);
        named.push([l, new DOMRect(r.left + l.name.offsetLeft, r.y + (l.h - high) / 2, l.name.offsetWidth, high), on]);
      }
    }
    for (const [l, r, on] of named) { this.name(l, r, on, { taken, safe }); }
  }
  // The names beside the signs after every sign: a name that would cover a sign or another label gives way to it, and
  // one that would run past the safe zone, its sign still there to choose (and named on its card when chosen). Near, a
  // name with no room to the right of its sign is said to the left of it.
  private name(l: Label, r: DOMRect, on: boolean, { taken, safe }: { taken: DOMRect[]; safe: DOMRect }): void {
    const { half } = this, by = l.name!.offsetLeft,
      left = new DOMRect(r.x - 2 * by + 2 * half - r.width, r.y, r.width, r.height);
    const at = (this.on.near ? [r, left] : [r]).find(b => b.right <= safe.right && (b === r || b.left >= safe.left)
      && (on || !BoardLabels.clash(b, taken)));
    if (!at) { l.name!.hidden = true; return; }
    taken.push(at);
    if (at === r) { return; }
    l.el.classList.add('left');
    l.el.style.transform = l.el.style.transform.replace(/^translate\([^)]*\)/, `translate(calc(-100% + ${half}px), -50%)`);
  }
  // The safe zone as the page lays it out (--safe-* in foundations.css), measured from an element set by it.
  private static measure?: HTMLElement;
  private static zone(): DOMRect {
    if (!BoardLabels.measure) {
      const m = BoardLabels.measure = document.createElement('div');
      m.setAttribute('aria-hidden', 'true');
      m.style.cssText = 'position:fixed;inset:var(--safe-t) var(--safe-r) var(--safe-b) var(--safe-l);visibility:hidden;'
        + 'pointer-events:none';
      document.body.appendChild(m);
    }
    return BoardLabels.measure.getBoundingClientRect();
  }
  // Near, the name of the place you are at, said under your mark, which stands for its sign; the room it takes.
  private own(l: Label, [x, y]: [number, number], box: DOMRect): DOMRect {
    if (l.name) { l.name.hidden = false; }
    l.el.style.transform = `translate(-50%, 0) translate3d(${x.toFixed(1)}px, ${(y + 5).toFixed(1)}px, 0)`;
    const { offsetWidth: w, offsetHeight: h } = l.el;
    return new DOMRect(box.left + x - w / 2, box.top + y + 5, w, h);
  }
  // Where a label is drawn, inside the safe zone. Near, places stand close about your mark: a sign it would cover is
  // drawn as near its place as it can be, beneath it, beside or over it.
  private stood(l: Label, [px, py]: [number, number],
    { box, safe, taken }: { box: DOMRect; safe: DOMRect; taken: DOMRect[] }) {
    const { half } = this, x = box.left + px, y = box.top + py,
      drawn = l.town ? new DOMRect(x - l.w / 2 - 3, y - l.h - 2, l.w + 6, l.h + 4)
        : new DOMRect(x - half, y - l.h / 2, half * 2, l.h);
    const tries = [[0, 0], ...this.on.near && !l.town ? BoardLabels.beside : []].map(([bx, by]) => {
      const at = BoardLabels.inside(new DOMRect(drawn.x + bx!, drawn.y + by!, drawn.width, drawn.height), safe);
      return { ...at, dx: at.dx + bx!, dy: at.dy + by! };
    });
    return tries.find(t => !BoardLabels.clash(t.r, taken)) ?? tries[0]!;
  }
  private static readonly beside = [[0, 22], [22, 0], [-22, 0], [0, -22], [32, 0], [-32, 0], [0, 36], [0, -36]];
  // A label's place moved just inside the zone, where it would cross it (and fits in it at all).
  private static inside(r: DOMRect, z: DOMRect): { r: DOMRect; dx: number; dy: number } {
    const dx = r.width > z.width ? 0 : Math.max(z.left - r.left, 0) - Math.max(r.right - z.right, 0);
    const dy = r.height > z.height ? 0 : Math.max(z.top - r.top, 0) - Math.max(r.bottom - z.bottom, 0);
    return { r: new DOMRect(r.x + dx, r.y + dy, r.width, r.height), dx, dy };
  }
  // Which labels are placed first: towns' names, what is chosen, bound for or has the keys' focus, what is only heard
  // of, then the rest.
  private static rank(l: Label, held: Set<Label>): number { return l.town ? 0 : held.has(l) ? 1 : l.told ? 2 : 3; }
  // Whether a label is what the pointer is over: any on its hex; of a hex seen near, the one place.
  private static at(l: Label, pointed?: string | number): boolean { return l.cell === pointed || l.id === pointed; }
  private static clash(r: DOMRect, taken: DOMRect[]): boolean {
    return taken.some(t => r.x < t.right && r.right > t.x && r.y < t.bottom && r.bottom > t.y);
  }
  // Your mark over the ground where you are, and the room it takes kept from everything else; where its foot is.
  private placeYou(camera: Camera, size: [number, number], box: DOMRect,
    taken: DOMRect[]): [number, number] | undefined {
    const you = this.you, y = you && this.screen(you, camera, size);
    if (!you) { return undefined; }
    you.el.style.visibility = y ? '' : 'hidden';
    if (!y) { return undefined; }
    const across = this.screen({ ...you, at: this.w.copy(you.at).setX(you.at.x + 0.5) }, camera, size);
    const half = across ? Math.hypot(across[0] - y[0], across[1] - y[1]) : 36;
    const px = Math.round(Math.min(this.on.near ? 34 : 120, Math.max(this.on.near ? 34 : 36, half)));
    you.el.style.setProperty('--you', `${px}px`);
    you.el.style.transform = 'translate(-50%, calc(-100% + 3px)) '
      + `translate3d(${y[0].toFixed(1)}px, ${y[1].toFixed(1)}px, 0)`;
    taken.push(new DOMRect(box.left + y[0] - px / 2 - 2, box.top + y[1] - px * 1.7, px + 4, px * 1.7 + 2));
    return y;
  }
  // Where a point over a hex is on the screen, the hex standing as far as it has come; nowhere while the hex has not
  // yet come most of the way up out of the mist (but for a place known only from afar, over the mist where the land
  // would be), or when the point is out of view.
  private screen({ at, cell, afar }: { at: Vector3; cell: number; afar?: boolean }, camera: Camera,
    [width, height]: [number, number]): [number, number] | undefined {
    const [lift, shown] = this.on.up(cell);
    if (!shown && !afar) { return undefined; }
    this.v.copy(at).setY(at.y + (shown ? lift : 0)).project(camera);
    if (this.v.z > 1 || Math.abs(this.v.x) > 1.05 || Math.abs(this.v.y) > 1.05) { return undefined; }
    return [(this.v.x * 0.5 + 0.5) * width, (-this.v.y * 0.5 + 0.5) * height];
  }
  private button(m: BoardMark, cls: string): HTMLElement {
    const el = document.createElement(this.on.near ? 'span' : 'button');
    el.className = `${cls}${m.visited ? ' visited' : ''}`; el.dataset.id = m.id; el.dataset.known = m.state;
    if (el instanceof HTMLButtonElement) { this.pressed(el, m); }
    return el;
  }
  private pressed(el: HTMLButtonElement, m: BoardMark): void {
    el.type = 'button'; el.dataset.action = 'map-place';
    el.setAttribute('aria-label', m.name); el.setAttribute('aria-pressed', 'false');
    el.addEventListener('click', () => this.on.hooks.choose(m.id));
    el.addEventListener('focus', () => this.on.heed(m.cell));
    el.addEventListener('blur', () => this.on.heed());
    el.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') { return; }
      e.preventDefault(); e.stopPropagation(); this.on.hooks.choose(m.id, true);
    });
  }
  private add(l: Label): void {
    if (l.id && this.fresh.has(l.id)) { l.el.classList.add('found'); }
    this.layer.appendChild(l.el); l.w = l.el.offsetWidth; this.labels.push(l);
    // Near, a sign as high as its plate, whatever lines its name takes beside it.
    l.h = this.on.near && !l.town ? this.half * 2 : l.el.offsetHeight;
  }
}

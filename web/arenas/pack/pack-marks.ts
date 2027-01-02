// The small pictures of what is cast (OR-14389): one for each spell that the hall has a way for, and one for each
// charm.
// In all of them a ring is whoever plays, a dot is a foe, and a line is the way that something goes.
export class PackMarks {
  private static readonly space = 'http://www.w3.org/2000/svg';
  // What is solid begins with a full stop; all else is a line.
  private static readonly all: Readonly<Record<string, readonly string[]>> = {
    magic_missile: ['M4 23c5 0 8-2 11-6', 'M4 15c5 0 7-1 10-3', '.M15 12l9-5-3 10z', '.M27 5a2 2 0 1 0 .1 0z'],
    signature: ['M16 12a4 4 0 1 0 .1 0z', 'M16 8V2M16 24v6M8 16H2M24 16h6M10.3 10.3 6 6M21.7 10.3 26 6M10.3 21.7 6 26M21.7 21.7 26 26'],
    burning_hands: ['M7 13a3 3 0 1 0 .1 0z', 'M11 14 26 5M11 18l15 9M26 5c3 6 3 16 0 22', 'M15 16h6M19 11l4-2M19 21l4 2'],
    force_shield: ['M9 13a3 3 0 1 0 .1 0z', 'M18 4c7 6 7 18 0 24', 'M22 5c7 6 7 16 0 22', 'M18 4l4 1M18 28l4-1M23.2 12h4M23.2 20h4'],
    flaming_sphere: ['M18 7a8 8 0 1 0 .1 0z', 'M14 17c0-4 4-4 4-8 4 3 5 9 1 11', 'M3 12h4M2 17h5M3 22h4M10 28h18'],
    web: ['M16 3v26M5 9l22 14M27 9 5 23', 'M16 9l6 3.5v7L16 23l-6-3.5v-7z', 'M16 4l10.5 6v12L16 28 5.5 22V10z'],
    fireball: ['M16 11a5 5 0 1 0 .1 0z', 'M16 7V3M16 25v4M7 16H3M25 16h4M9.6 9.6 7 7M22.4 9.6 25 7M9.6 22.4 7 25M22.4 22.4 25 25', '.M16 14a2 2 0 1 0 .1 0z'],
    invulnerability: ['M16 4a12 12 0 1 0 .1 0z', 'M4 16h24M16 4c-6 6-6 18 0 24M16 4c6 6 6 18 0 24', '.M16 14a2 2 0 1 0 .1 0z'],
    protection_from_arrows: ['M8 13a3 3 0 1 0 .1 0z', 'M15 5l5 5v12l-5 5', 'M29 11h-6M29 16h-6M29 21h-6', 'M25 9l-2 2 2 2M25 14l-2 2 2 2M25 19l-2 2 2 2'],
    ray_of_frost: ['M3 24 21 11', 'M25 2v12M20 5l10 6M30 5l-10 6'],
    scorching_ray: ['M4 10h18M4 16h22M4 22h18', '.M27 9a2 2 0 1 0 .1 0z', '.M29 14.5a2 2 0 1 0 .1 0z', '.M27 20a2 2 0 1 0 .1 0z'],
    lightning_bolt: ['M19 3 9 17h7l-3 12 11-16h-7z'],
    ice_storm: ['M8 4l-3 9M17 4l-3 9M26 4l-3 9', '.M5 17a2 2 0 1 0 .1 0z', '.M14 20a2 2 0 1 0 .1 0z', '.M22 16a2 2 0 1 0 .1 0z', 'M4 28h24'],
    grease: ['M4 20c0-4 6-6 12-6s12 2 12 6-6 6-12 6-12-2-12-6z', 'M16 4c3 4 3 6 0 6s-3-2 0-6z'],
    gust_of_wind: ['M3 12h17a4 4 0 1 0-4-4M3 17h24M3 22h15a4 4 0 1 1-4 4'],
    cone_of_cold: ['M7 13a3 3 0 1 0 .1 0z', 'M11 14 26 5M11 18l15 9', 'M21 10v12M16 13l10 6M26 13l-10 6'],
    acid_arrow: ['M3 16h13M7 12l-4 4 4 4', 'M23 8c5 6 6 8 6 11a6 6 0 0 1-12 0c0-3 1-5 6-11z'],
    shatter: ['M12 24V7l12-3v17', '.M9 21a3.5 3 0 1 0 .1 0z', '.M21 18a3.5 3 0 1 0 .1 0z', 'M3 6l3 3M3 12h4'],
    fork: ['M16 29V17M16 17 7 6M16 17l9-11', 'M7 12V6h6M25 12V6h-6'],
    echo: ['.M8 14a2 2 0 1 0 .1 0z', 'M14 10c3 4 3 8 0 12M19 7c5 6 5 12 0 18M24 4c7 8 7 16 0 24'],
    chain: ['.M5 20a2 2 0 1 0 .1 0z', '.M16 20a2 2 0 1 0 .1 0z', '.M27 20a2 2 0 1 0 .1 0z', 'M5 18c2-9 9-9 11-1M16 18c2-9 9-9 11-1'],
    return: ['M5 9h15a6.5 6.5 0 0 1 0 13H8', 'M13 17l-5 5 5 5'],
    linger: ['M16 4a12 12 0 1 0 .1 0z', 'M16 9v7l5 3'],
    mirror: ['M16 3v26', 'M12 10 4 16l8 6zM20 10l8 6-8 6z'],
    widen: ['M3 16h9M29 16h-9', 'M8 11l-5 5 5 5M24 11l5 5-5 5', 'M16 6v20'],
    delay: ['M8 4h16M8 28h16M10 4c0 7 5 8 6 12 1-4 6-5 6-12M10 28c0-7 5-8 6-12 1 4 6 5 6 12'],
    set: ['M16 4l9 8-9 16-9-16zM7 12h18M16 4l-4 8 4 16 4-16z'],
    you: ['M16 5a4 4 0 1 0 .1 0z', 'M8 28c0-9 3-13 8-13s8 4 8 13z'],
    room: ['M16 6v20M6 16h20'],
    none: ['M9 23 23 9'],
  };
  static has(of: string): boolean { return of in this.all; }
  // That of one of them, by its name; in, which its colour is found by, is that name too.
  static of(of: string): SVGElement {
    const mark = document.createElementNS(this.space, 'svg');
    mark.setAttribute('viewBox', '0 0 32 32');
    mark.setAttribute('aria-hidden', 'true');
    mark.setAttribute('data-mark', of);
    for (const d of this.all[of] ?? []) {
      const path = document.createElementNS(this.space, 'path'), full = d.startsWith('.');
      path.setAttribute('d', full ? d.slice(1) : d);
      if (full) { path.setAttribute('class', 'full'); }
      mark.append(path);
    }
    return mark;
  }
}

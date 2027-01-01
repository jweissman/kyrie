// The small pictures of what is cast (OR-14378, OR-14389): one for each word of a slot's sentence, and one for each
// charm.
// In all of them a ring is whoever plays, a dot is a foe, and a line is the way that something goes.
export class PackMarks {
  private static readonly space = 'http://www.w3.org/2000/svg';
  // What is solid begins with a full stop; all else is a line.
  private static readonly all: Readonly<Record<string, readonly string[]>> = {
    // Each charm, and what was found and set; whoever has it; and a place that is free, and one with nothing in it.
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
    // Each word of a sentence (HallTerms).
    often: ['M6 9v14M13 9v14M20 9v14M27 9v14'],
    timer: ['M16 5a11 11 0 1 0 .1 0z', 'M16 10v6l4 3'],
    always: ['M16 16c-3-5-5-6-7-6a6 6 0 0 0 0 12c2 0 4-1 7-6 3-5 5-6 7-6a6 6 0 0 1 0 12c-2 0-4-1-7-6z'],
    struck: ['M10 12a5 5 0 1 0 .1 0z', 'M30 6l-8 5 3 2-8 4'],
    signed: ['M5 12h22v10H5z', 'M11 19h10v-2M11 19v-2'],
    again: ['M25 12a10 10 0 1 0 1 7', 'M26 6v7h-7'],
    later: ['M8 4h16M8 28h16M10 4c0 7 5 8 6 12 1-4 6-5 6-12M10 28c0-7 5-8 6-12 1 4 6 5 6 12'],
    double: ['M11 5.5a3.5 3.5 0 1 0 .1 0z', 'M4 27c0-8 3-12 7-12s7 4 7 12z', 'M20 6a3.5 3.5 0 1 1 1 6.5M20 15c5-1 8 4 8 12h-6'],
    likeness: ['M16 5a4 4 0 1 0 .1 0z', 'M8 28c0-9 3-13 8-13s8 4 8 13', 'M3 12v4M29 12v4M3 22v3M29 22v3'],
    dart: ['M4 23c5 0 8-2 11-6M4 15c5 0 7-1 10-3', '.M15 12l9-5-3 10z', '.M27 4a2 2 0 1 0 .1 0z'],
    ray: ['M4 16h24M4 13h15M4 19h15'],
    cone: ['M7 13a3 3 0 1 0 .1 0z', 'M11 14 26 5M11 18l15 9M26 5c3 6 3 16 0 22'],
    ball: ['M16 7a9 9 0 1 0 .1 0z', 'M11 14a6 6 0 0 1 5-4'],
    web: ['M16 3v26M5 9l22 14M27 9 5 23', 'M16 9l6 3.5v7L16 23l-6-3.5v-7z', 'M16 4l10.5 6v12L16 28 5.5 22V10z'],
    pane: ['M9 13a3 3 0 1 0 .1 0z', 'M18 4c7 6 7 18 0 24M22 5c7 6 7 16 0 22M18 4l4 1M18 28l4-1M23.2 12h4M23.2 20h4'],
    globe: ['M16 4a12 12 0 1 0 .1 0z', 'M4 16h24M16 4c-6 6-6 18 0 24M16 4c6 6 6 18 0 24'],
    pool: ['M4 20c0-4 6-6 12-6s12 2 12 6-6 6-12 6-12-2-12-6z', 'M16 4c3 4 3 6 0 6s-3-2 0-6z'],
    note: ['M12 24V7l12-3v17', '.M9 21a3.5 3 0 1 0 .1 0z', '.M21 18a3.5 3 0 1 0 .1 0z'],
    stroke: ['M19 3 9 17h7l-3 12 11-16h-7z'],
    hail: ['M8 4l-3 9M17 4l-3 9M26 4l-3 9', '.M5 17a2 2 0 1 0 .1 0z', '.M14 20a2 2 0 1 0 .1 0z', '.M22 16a2 2 0 1 0 .1 0z', '.M25 24a2 2 0 1 0 .1 0z'],
    after: ['M6 21a3 3 0 1 0 .1 0z', 'M9 22c2-12 9-15 15-14M20 4l5 4-4 4', '.M29 7a2 2 0 1 0 .1 0z'],
    straight: ['M4 16h21M19 10l6 6-6 6'],
    rolls: ['M3 26h26', 'M20 11a7 7 0 1 0 .1 0z', 'M3 18h6M3 13h8'],
    thrown: ['M5 25C9 7 22 6 26 20M21 18l5 3 3-6'],
    through: ['M3 16h25M23 11l5 5-5 5', '.M10 13a3 3 0 1 0 .1 0z', '.M18 13a3 3 0 1 0 .1 0z'],
    stone: ['M26 4v24', 'M4 6l21 10L6 26M7 20l-2 6 6 1'],
    parts: ['M16 29V17M16 17 7 6M16 17l9-11M7 12V6h6M25 12V6h-6'],
    leaps: ['.M5 20a2 2 0 1 0 .1 0z', '.M16 20a2 2 0 1 0 .1 0z', '.M27 20a2 2 0 1 0 .1 0z', 'M5 18c2-9 9-9 11-1M16 18c2-9 9-9 11-1'],
    back: ['M5 9h15a6.5 6.5 0 0 1 0 13H8M13 17l-5 5 5 5'],
    behind: ['M16 13a3 3 0 1 0 .1 0z', 'M21 13l7-4M21 19l7 4M11 13 4 9M11 19l-7 4'],
    above: ['M16 3v17M10 14l6 6 6-6', 'M5 27h22'],
    ring: ['M16 13a3 3 0 1 0 .1 0z', 'M16 4a12 12 0 1 0 .1 0z', 'M16 8V5M16 24v3M8 16H5M24 16h3'],
    each: ['.M6 22a2.5 2.5 0 1 0 .1 0z', '.M16 22a2.5 2.5 0 1 0 .1 0z', '.M26 22a2.5 2.5 0 1 0 .1 0z', 'M6 6v11M16 6v11M26 6v11M4 14l2 3 2-3M14 14l2 3 2-3M24 14l2 3 2-3'],
    fire: ['M17 3c1 7 8 8 8 16a9 9 0 0 1-18 0c0-4 3-6 4-10 2 2 3 3 3 6 3-3 4-7 3-12z'],
    cold: ['M16 3v26M5 9.5l22 13M27 9.5 5 22.5M12 5l4 4 4-4M12 27l4-4 4 4'],
    force: ['M16 3l4 9 9 4-9 4-4 9-4-9-9-4 9-4z'],
    acid: ['M16 4c6 8 8 11 8 15a8 8 0 0 1-16 0c0-4 2-7 8-15z', '.M13 17.5a1.5 1.5 0 1 0 .1 0z', '.M18 20.5a1.5 1.5 0 1 0 .1 0z'],
    lightning: ['M19 3 9 17h7l-3 12 11-16h-7z'],
    sonic: ['.M7 14a2 2 0 1 0 .1 0z', 'M12 11c3 3 3 7 0 10M17 7c5 5 5 13 0 18M22 3c8 8 8 18 0 26'],
    blunt: ['M6 5h13v9H6zM13 14v14M19 7h4v5h-4'],
    push: ['.M23 12a4 4 0 1 0 .1 0z', 'M3 16h11M10 11l5 5-5 5'],
    pull: ['M6 13a3 3 0 1 0 .1 0z', '.M25 12a4 4 0 1 0 .1 0z', 'M19 16h-7M16 12l-4 4 4 4'],
    hold: ['M10 15V9a6 6 0 0 1 12 0v6M7 15h18v13H7z'],
    slip: ['M4 27h24', 'M8 22l12-6 6 4', 'M6 14a3 3 0 1 0 .1 0z'],
    oiled: ['M16 4c6 8 8 11 8 15a8 8 0 0 1-16 0c0-4 2-7 8-15z', 'M12 20a4 4 0 0 0 4 4'],
    strung: ['M4 8c8 4 16 4 24 0M4 16c8 4 16 4 24 0M4 24c8 4 16 4 24 0M10 6v21M22 6v21'],
    rimed: ['M16 3l7 8-7 18-7-18zM9 11h14M16 3v26'],
    stops: ['M6 6h20v9c0 7-5 11-10 14C11 26 6 22 6 15z'],
    given: ['M8 13a3 3 0 1 0 .1 0z', 'M14 10h7a6 6 0 0 1 0 12h-7M25 8', 'M17 19l-4 3 4 3', 'M28 6l-6 4'],
    lets: ['M16 13a3 3 0 1 0 .1 0z', 'M16 8a8 8 0 1 0 .1 0z', 'M16 3a13 13 0 1 0 .1 0z'],
    hex: ['M16 5a11 11 0 1 0 .1 0z', 'M8 8l16 16'],
    shafts: ['M4 16h13M12 11v10M21 6v20M26 9v14'],
    lures: ['M7 6a3 3 0 1 0 .1 0z', '.M25 21a2 2 0 1 0 .1 0z', 'M22 20 13 12M18 12h-5v5'],
    bears: ['M16 11a5 5 0 1 0 .1 0z', 'M30 5l-9 7M30 12V5h-7'],
    nearest: ['M6 21a3 3 0 1 0 .1 0z', '.M14 14a3 3 0 1 0 .1 0z', 'M24 8a2 2 0 1 0 .1 0zM27 17a2 2 0 1 0 .1 0z'],
    strongest: ['.M16 8a7 7 0 1 0 .1 0z', 'M5 25a2 2 0 1 0 .1 0zM26 25a2 2 0 1 0 .1 0z'],
    thickest: ['.M12 11a2 2 0 1 0 .1 0z', '.M18 9a2 2 0 1 0 .1 0z', '.M16 15a2 2 0 1 0 .1 0z', '.M21 15a2 2 0 1 0 .1 0z', '.M13 19a2 2 0 1 0 .1 0z', 'M16 4a12 12 0 1 0 .1 0z'],
    ahead: ['M5 13a3 3 0 1 0 .1 0z', 'M10 13 27 5M10 19l17 8', '.M17 14a2 2 0 1 0 .1 0z', '.M23 10a2 2 0 1 0 .1 0z', '.M24 18a2 2 0 1 0 .1 0z'],
    line: ['.M7 22a2 2 0 1 0 .1 0z', '.M13 16a2 2 0 1 0 .1 0z', '.M19 10a2 2 0 1 0 .1 0z', '.M25 4a2 2 0 1 0 .1 0z', 'M3 28 29 2'],
    about: ['M16 13a3 3 0 1 0 .1 0z', '.M16 3a2 2 0 1 0 .1 0z', '.M26 9a2 2 0 1 0 .1 0z', '.M25 21a2 2 0 1 0 .1 0z', '.M14 25a2 2 0 1 0 .1 0z', '.M5 18a2 2 0 1 0 .1 0z', '.M7 7a2 2 0 1 0 .1 0z'],
    striker: ['M7 16a4 4 0 1 0 .1 0z', '.M24 5a4 4 0 1 0 .1 0z', 'M19 12l-7 5'],
    met: ['.M23 12a4 4 0 1 0 .1 0z', 'M3 16h13M12 12l4 4-4 4'],
    follows: ['M26 5a3 3 0 1 0 .1 0z', '.M6 22a2 2 0 1 0 .1 0z', '.M13 18a2 2 0 1 0 .1 0z', 'M17 16l5-4'],
    grease: ['M3 21c0-4 6-5 9-5 2-3 9-2 10 1 5 0 7 2 7 4 0 4-6 5-13 5S3 25 3 21z', 'M10 21h5'],
    webs: ['M4 26 28 26M8 26V12l8-6 8 6v14M8 12l16 14M24 12 8 26M16 6v20'],
    hailing: ['M8 4l-3 9M17 4l-3 9M26 4l-3 9M3 27h26'],
    longer: ['M14 6a10 10 0 1 0 .1 0z', 'M14 10v6l4 3M27 8v16'],
    circles: ['M16 13a3 3 0 1 0 .1 0z', 'M27 16a11 11 0 1 1-4-8.5', '.M26 6a3 3 0 1 0 .1 0z'],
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

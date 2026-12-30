import type { Box, Point } from '../plan-types';
import { InkPath } from './ink-path';
import { InkTones } from './ink-tones';

// What is drawn with a line about it: heavy, for the edge of a thing; thin, for what is on it; or none.
export type Line = 'heavy' | 'thin' | 'none';

// One mark at a time, in the drawing's units, about a middle of its own.
export class Pen {
  static stroke(line: Line): string {
    return line === 'none' ? '' : ` stroke="${line === 'heavy' ? InkTones.line : InkTones.thin}" stroke-width="${line === 'heavy' ? 0.9 : 0.6}"`;
  }
  static rect([x, y, w, h]: Box, fill: string, line: Line = 'heavy', round = 0): string {
    const [a, b, c, d] = [x, y, w, h].map(n => InkPath.say(n));
    return `<rect x="${a}" y="${b}" width="${c}" height="${d}"${round ? ` rx="${round}"` : ''} fill="${fill}"${this.stroke(line)}/>`;
  }
  static circle([x, y]: Point, r: number, fill: string, line: Line = 'heavy'): string {
    return `<circle cx="${InkPath.say(x)}" cy="${InkPath.say(y)}" r="${InkPath.say(r)}" fill="${fill}"${this.stroke(line)}/>`;
  }
  static path(d: string, fill = 'none', line: Line = 'thin'): string {
    return `<path d="${d}" fill="${fill}"${this.stroke(line)}/>`;
  }
  // A line of a colour and a thickness of its own.
  static drawn(d: string, colour: string, thick: number, more = ''): string {
    return d && `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${thick}"${more}/>`;
  }
  static many<T>(n: number, one: (i: number) => T): T[] { return Array.from({ length: Math.max(0, n) },
    (_, i) => one(i)); }
}

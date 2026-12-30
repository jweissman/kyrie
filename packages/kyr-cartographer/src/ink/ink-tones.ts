import type { Made } from '../plan-types';

// The colours of a drawing: stone and what is on it, on the dark. None of them is gold, which whoever lays the drawing
// on a page may want for a word of its own.
export interface Tone {
  // The walls: their tops, the line along them, their faces outside and in; the ground under the flags.
  top: string; edge: string; face: string; inner: string; bed: string;
  // The flags, the fourth of them the worn ones; and what is between them.
  flags: readonly string[]; join: string;
}
export class InkTones {
  static readonly made: Record<Made, Tone> = {
    built: { top: '#4A4A50', edge: '#96938F', face: '#2A2A2F', inner: '#383739', bed: '#272627',
      flags: ['#716D6A', '#7A7671', '#68645F', '#878179', '#605D5A'], join: '#201E1E' },
    cut: { top: '#47423F', edge: '#8D8377', face: '#292523', inner: '#38322E', bed: '#25211E',
      flags: ['#6B6158', '#74695F', '#625950', '#80756A', '#594F48'], join: '#1E1A17' },
    cave: { top: '#403D3B', edge: '#746C64', face: '#252221', inner: '#2F2B29', bed: '#4A443E',
      flags: ['#524B44', '#5B534A', '#4B453F', '#635A50', '#474039'], join: '#2B2723' } };
  static readonly line = '#17140F';
  static readonly thin = '#2B2723';
  static readonly stone = '#ABA49A';
  static readonly pale = '#C2BAAD';
  static readonly shade = '#6E675F';
  static readonly deep = '#3B3733';
  static readonly wood = '#8C6747';
  static readonly plank = '#5B432F';
  static readonly iron = '#5A5A5E';
  static readonly cloth = '#6E3F3C';
  static readonly linen = '#C6BBA6';
  static readonly flame = '#FF9E52';
  static readonly cap = '#B39B7C';
  static readonly water = '#1F4A5A';
  static readonly ripple = '#93BDC6';
  static readonly hole = '#0A0907';
  // The light a flame throws, and the one the company carries.
  static readonly glow = '#FFB070';
  static readonly lantern = '#FFF1DC';
}

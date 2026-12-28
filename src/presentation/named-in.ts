import { Typography } from './typography';
import { Words } from './words';

// Somebody's or something's name as a text says it: whole, in any case, with or without its article, and never in the
// name of what is theirs ("To Aiden's house" says nothing of Aiden).
export class NamedIn {
  static of(name: string): RegExp {
    const bare = Words.bare(Typography.curl(name)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?<![\\p{L}’-])${bare}(?![\\p{L}-]|’\\p{L})`, 'iu');
  }
}

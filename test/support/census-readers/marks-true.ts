import { MarkTruth } from '../mark-truth';
import { CensusReader, type Turn } from './census-reader';

// No mark without its witness row in every drawer, page and focus it opens (OR-302, OR-303, the owner's playtests of
// 23-24 November: "the gold was interrupted … the lens was advertising" what was then gone): every marked person's
// drawer on each of its pages, again once turned to, and the gold's act done, on copies of the game (MarkTruth).
export class MarksTrue extends CensusReader {
  override async read({ s, turn }: Turn) {
    this.looked++;
    this.wrong.push(...await MarkTruth.of(s, String(turn)));
  }
}

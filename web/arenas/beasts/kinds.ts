import type { V } from '../figure/space';

export type Colours = Partial<Record<'hide' | 'under' | 'bare' | 'mane' | 'horn' | 'eye' | 'wear', V>>;
// How it deals a blow with its own body: what of it goes forward, and how.
export type Blow = 'bite' | 'gore' | 'claw' | 'kick' | 'swing' | 'thrust';
// What every beast is told by, whatever its kind, in hundredths of a square, or in parts of 1 where it is so said.
// high:
// to its shoulder, or to its crown where it goes on two legs. girth, deep: of its chest, across and through. limb: how
// thick its legs are, 1 being a wolf's or a person's. neck, head, tail: how long. snout: how far its face stands out,
// in
// parts of its head; jaw: how heavy that is. ear: how long; horn: how long. stoop: how far its back is bent, by an
// angle.
export interface Measures { high: number; girth: number; deep: number; limb: number; neck: number; head: number;
  snout: number; jaw: number; ear: number; horn: number; tail: number; stoop: number }
// On four legs. long: from its hips to its shoulders. hump: how far its shoulders stand over the line of its back;
// broad:
// how wide its head is to either side, in parts of its length. croup: how high its hips are, and waist how deep it is
// before them,
// in parts of its shoulder; rise: how steep its neck goes up; droop: how far its head hangs down from that, both by an
// angle; mane: how long its hair stands along its neck; brush: how thick its tail is.
export interface Four extends Measures { kind: 'four'; long: number; hump: number; broad: number; croup: number; waist: number; rise: number; droop: number;
  mane: number; brush: number; foot: 'paw' | 'hoof'; horns?: 'antlers' | 'bull' | 'ram' | 'tusks'; ears: 'up' | 'round' | 'side';
  blow: Blow; colours: Colours }
// On two legs. wide: across its shoulders; hips, belly: across those, and how far that stands out; arm, leg: how long;
// bare: nothing but bones. holds: what it has in its right hand. wears: how it is clad.
export interface Two extends Measures { kind: 'two'; wide: number; hips: number; belly: number; arm: number; leg: number;
  bare?: true; holds?: 'club' | 'spear' | 'blade' | 'sling'; wears?: 'cloth' | 'coat'; shield?: true; ears: 'up' | 'side';
  blow: Blow; colours: Colours }
export type Beast = Four | Two;
// Every kind of body, drawn or not.
export type Bodies = Beast['kind'] | 'person' | 'bird' | 'bat' | 'serpent' | 'swimmer' | 'insect' | 'spider' | 'armed' | 'shapeless' | 'dragon' | 'swarm';

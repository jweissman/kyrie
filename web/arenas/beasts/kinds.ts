import type { V } from '../figure/space';
import type { Winged } from './wings';

export type Colours = Partial<Record<'hide' | 'under' | 'bare' | 'mane' | 'horn' | 'eye' | 'wear', V>>;
// How it deals a blow with its own body: what of it goes forward, and how.
export type Blow = 'bite' | 'gore' | 'claw' | 'kick' | 'swing' | 'thrust';
// What every beast is told by, whatever its kind, in hundredths of a square, or in parts of 1 where it is so said.
// high: to its shoulder, or to its crown where it goes on two legs. girth, deep: of its chest, across and through.
// limb: how thick its legs are, 1 being a wolf's or a person's. neck, head, tail: how long. snout: how far its face
// stands out, in parts of its head; jaw: how heavy that is. ear: how long; horn: how long. stoop: how far its back is
// bent, by an angle.
export interface Measures extends Winged { high: number; girth: number; deep: number; limb: number; neck: number;
  head: number; snout: number; jaw: number; ear: number; horn: number; tail: number; stoop: number }
// On four legs. long: from its hips to its shoulders. hump: how far its shoulders stand over the line of its back;
// broad and muzzle give half the width at the cheek and nose in parts of the head's length.
// croup: how high its hips are, and waist how
// deep it is before them, in parts of its shoulder; rise: how steep its neck goes up; droop: how far its head hangs
// down from that, both by an angle; mane: how long its hair stands along its neck; brush: how thick its tail is.
export interface Four extends Measures { kind: 'four'; muzzle?: number; long: number; hump: number;
  broad: number; croup: number; waist: number; rise: number; droop: number;
  mane: number; brush: number; foot: 'paw' | 'hoof' | 'pad'; trunk?: number; beak?: true; horns?: 'antlers' | 'bull' | 'ram' | 'tusks'; ears: 'up' | 'round' | 'side';
  blow: Blow; colours: Colours }
// On two legs. wide: across its shoulders; hips, belly: across those, and how far that stands out; arm, leg: how
// long; bare: nothing but bones. holds: what it has in its right hand, or a bow in its left. wears: how it is clad.
export interface Two extends Measures { kind: 'two'; wide: number; hips: number; belly: number; arm: number; leg: number;
  primate?: true; bare?: true; holds?: 'club' | 'spear' | 'blade' | 'sling' | 'staff' | 'bow'; wears?: 'cloth' | 'coat'; shield?: true; ears: 'up' | 'side';
  blow: Blow; colours: Colours }
// On two legs with its back level, as a bird goes, or a great lizard that runs. long: from its vent to its breast,
// and stoop how steep that goes up; leg: how high its hips are; beak: it has one; tails: a fan of feathers, or a
// length as another beast's; brush: how far a fan spreads to a side; arm: how long its arms are, where it has any;
// hovers: it is never on the floor.
export interface Bird extends Measures { kind: 'bird'; long: number; broad: number; leg: number; rise: number; droop: number; brush: number;
  tails: 'fan' | 'long'; beak?: true; arm?: number; hovers?: true; blow: Blow; colours: Colours }
// One long body. long: from its neck to the end of its tail; girth: how thick it is at its middle, across, and deep
// from back to belly; broad: its head, in parts of its length; rears: how much of its length it holds up at rest;
// hood: how far that spreads to a side; fin: how high one stands along its back; legs: how far a pair to each of its
// lengths reaches; maw: its head is all mouth; blunt: its tail is as thick as the rest; aloft: how high it flies.
export interface Snake extends Measures { kind: 'snake'; long: number; broad: number; rears: number; hood?: number; fin?: number;
  legs?: number; maw?: true; blunt?: true; aloft?: number; blow: Blow; colours: Colours }
export type Beast = Four | Two | Bird | Snake;
// Every kind of body, drawn or not.
export type Bodies = Beast['kind'] | 'person' | 'swimmer' | 'insect' | 'spider' | 'armed' | 'shapeless' | 'dragon'
  | 'swarm';

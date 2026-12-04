import type { Module } from './module';
import type { Field } from './module-made';
import type { DiscoveryDefinition } from './discovery';
import type { DeclarationSites } from './declaration-sites';

declare const phase: unique symbol;
type Brand<T, Name extends string> = T & { readonly [phase]: Name };

export type ParsedFields = { id: string; name: string; fields: Field[]; starts: number[]; text: string };
export type ParsedUnit = Brand<ParsedFields, 'parsed'>;
export type BoundUnit = Brand<{ parsed: ParsedUnit; module: Module; information: DiscoveryDefinition[];
  sites: DeclarationSites }, 'bound'>;
export type ConformedModule = Brand<Module, 'conformed'>;

export class ModulePhases {
  static parsed(fields: ParsedFields): ParsedUnit { return fields as ParsedUnit; }
  static bound(value: Omit<BoundUnit, typeof phase>): BoundUnit { return value as BoundUnit; }
  static conformed(bound: BoundUnit): ConformedModule { return bound.module as ConformedModule; }
  static cached(module: Module): ConformedModule { return module as ConformedModule; }
}
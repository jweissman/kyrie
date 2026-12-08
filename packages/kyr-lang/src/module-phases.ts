import type { Module } from './module';
import type { Field } from './module-made';
import type { DiscoveryDefinition } from './discovery';
import type { DeclarationSites } from './declaration-sites';
import { ActionIdentities, type BoundReferences } from './action-identity';

declare const phase: unique symbol;
type Brand<T, Name extends string> = T & { readonly [phase]: Name };

export type ParsedFields = { id: string; name: string; fields: Field[]; starts: number[]; text: string };
export type ParsedUnit = Brand<ParsedFields, 'parsed'>;
export type BoundUnit = Brand<{ parsed: ParsedUnit; module: Module; information: DiscoveryDefinition[];
  sites: DeclarationSites }, 'bound'>;
// Conformed: every Action and Topic with its one identity, and its references to acts bound or left for its
// installation to bind (OR-7968).
export type ConformedModule = Brand<Module & { bound: BoundReferences }, 'conformed'>;

export class ModulePhases {
  static parsed(fields: ParsedFields): ParsedUnit { return fields as ParsedUnit; }
  static bound(value: Omit<BoundUnit, typeof phase>): BoundUnit { return value as BoundUnit; }
  static conformed(bound: BoundUnit, references: BoundReferences): ConformedModule {
    ActionIdentities.declare(bound.module); bound.module.bound = references;
    return bound.module as ConformedModule;
  }
  static cached(module: Module): ConformedModule { return module as ConformedModule; }
}
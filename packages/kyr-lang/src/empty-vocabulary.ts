import type { CallingMade, KindMade, KindsMade, LocalCallingSpec, LocalKindSpec, LocalPeopleSpec, LocalSpeciesSpec,
  PeopleMade, SpeciesMade, Vocabulary } from './vocabulary';

export class EmptyVocabulary implements Vocabulary {
  readonly id = 'none';
  fork(): Vocabulary { return new EmptyVocabulary(); }
  fingerprint(): string { return ''; }
  kind(): undefined { return undefined; }
  item(_module: string, spec: LocalKindSpec): KindMade {
    throw new Error(`Kind ${spec.id}: no vocabulary context was supplied`);
  }
  species(_module: string, spec: LocalSpeciesSpec): SpeciesMade {
    throw new Error(`Species ${spec.id}: no vocabulary context was supplied`);
  }
  people(_module: string, spec: LocalPeopleSpec): PeopleMade {
    throw new Error(`People ${spec.id}: no vocabulary context was supplied`);
  }
  calling(_module: string, spec: LocalCallingSpec): CallingMade {
    throw new Error(`Calling ${spec.id}: no vocabulary context was supplied`);
  }
  install(catalog: KindsMade | undefined): void {
    if (catalog) { throw new Error('Cannot install local kinds without a vocabulary context'); }
  }
  signature(): undefined { return undefined; }
  ability(): undefined { return undefined; }
}

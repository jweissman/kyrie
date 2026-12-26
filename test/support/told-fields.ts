// The fields of a type, each under one verdict on who tells it (DressVerdicts): 'both' dresses, or which one and why,
// or neither, or that the engine makes others of it. A list that leaves a field out does not compile, and the error
// names the field as undecided.
export type Side = 'both' | `${'engine' | 'neither' | 'painted only' | 'spectrum only'}: ${string}`;
type Listed<T> = Partial<Record<Side, readonly (keyof Required<T>)[]>>;
type Told<V> = { [S in keyof V]: V[S] extends readonly (infer K)[] ? K : never }[keyof V];
type Whole<T, V> = [Exclude<keyof T, Told<V>>] extends [never] ? unknown : { undecided: Exclude<keyof T, Told<V>> };
export class ToldFields<T> {
  all<const V extends Listed<T>>(verdicts: V & Whole<T, V>): V { return verdicts; }
}

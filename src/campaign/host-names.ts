// The host's names as its own files wrote them: its scope taken off wherever it begins a name.
export class HostNames {
  private readonly pattern: RegExp; private readonly prefix: string;
  constructor(scope: string) { this.pattern = new RegExp(`\\b${scope}__`, 'g'); this.prefix = `${scope}__`; }
  owns(name: string): boolean { return name.startsWith(this.prefix); }
  name(name: string): string { return name.replace(this.pattern, ''); }
  of<T>(x: T): T { return JSON.parse(JSON.stringify(x).replace(this.pattern, '')) as T; }
}

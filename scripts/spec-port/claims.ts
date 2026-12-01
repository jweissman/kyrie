// What a TypeScript adventure spec's expectations say, in the spec dialect's words (scripts/spec-port.ts): a
// predicate of Kyr's, a measure, a choice or words told. Each reads one expect(…) as the old specs write them, through
// the helpers they share (City, Ds, Reach) and the ones a file defines for itself (inlined: see SpecPort.helpers);
// what it cannot read it says why, and the spec stays in test/.
import { Unsayable } from './unsayable';

// A helper's body: one expression, or (block) statements that begin a life and play it, an opening (OR-5760).
export interface Helper { params: { name: string; fallback?: string; rest?: boolean }[]; body: string; block?: boolean }
export class PortClaims {
  constructor(readonly helpers: Map<string, Helper>, readonly prefix: string) {}
  // An argument as the world names it: its module's prefix left off ('quittance__x', Q('x'), k('x') are x).
  arg(text: string): string {
    const t = text.trim();
    const quoted = /^(?:[A-Za-z]{1,2}\()?\s*['"`]([^'"`]+)['"`]\s*\)?$/.exec(t)?.[1];
    if (!quoted || /\$\{/.test(t)) { throw new Unsayable(`an argument not written out: ${t}`); }
    return quoted.replace(new RegExp(`^(${this.prefix}__|region__)`), '');
  }
  // A text without its line comments (a // within a string kept).
  static decomment(text: string): string {
    let out = '', quote = '';
    for (let i = 0; i < text.length; i++) {
      const c = text[i]!;
      if (quote) { out += c; if (c === '\\') { out += text[++i] ?? ''; } else if (c === quote) { quote = ''; } continue; }
      if (c === '\'' || c === '"' || c === '`') { quote = c; out += c; continue; }
      if (c === '/' && text[i + 1] === '/') { while (i < text.length && text[i] !== '\n') { i++; } out += '\n'; continue; }
      if (c === '/' && text[i + 1] !== '/' && /[(,=:&|!]\s*$/.test(out)) {
        const end = /^\/(?:\\.|\[(?:\\.|[^\]])*\]|[^/\\\n])+\/[a-z]*/.exec(text.slice(i))?.[0] ?? c;
        out += end; i += end.length - 1; continue;
      }
      out += c;
    }
    return out;
  }
  static split(text: string, by = ','): string[] {
    const out: string[] = [];
    let depth = 0, quote = '', cur = '';
    for (let i = 0; i < text.length; i++) {
      const c = text[i]!;
      if (quote) { cur += c; if (c === '\\') { cur += text[++i] ?? ''; } else if (c === quote) { quote = ''; } continue; }
      if (c === '\'' || c === '"' || c === '`') { quote = c; cur += c; continue; }
      if ('([{'.includes(c)) { depth++; } else if (')]}'.includes(c)) { depth--; }
      if (depth === 0 && text.startsWith(by, i)) { out.push(cur.trim()); cur = ''; i += by.length - 1; continue; }
      cur += c;
    }
    if (cur.trim()) { out.push(cur.trim()); }
    return out;
  }
  // A call: its callee and its arguments, or nothing if the text is not one call.
  static call(text: string): { callee: string; args: string[] } | undefined {
    const m = /^([\w.]+)\(([\s\S]*)\)$/.exec(text.trim());
    if (!m) { return undefined; }
    let depth = 0;
    for (const c of m[2]!) { depth += c === '(' ? 1 : c === ')' ? -1 : 0; if (depth < 0) { return undefined; } }
    return { callee: m[1]!, args: PortClaims.split(m[2]!) };
  }
  // A helper of the file's own, its parameters put in its body.
  // A block's rest parameter is an array, spread or not, as its statements use it.
  inline(callee: string, args: string[]): string | undefined {
    const h = this.helpers.get(callee);
    if (!h) { return undefined; }
    let body = h.body;
    h.params.forEach((p, i) => {
      const value = p.rest ? args.slice(i).join(', ') : args[i] ?? p.fallback ?? 'undefined';
      body = body.replace(new RegExp(`(\\.\\.\\.)?\\b${p.name}\\b(?!\\s*:)|(?<=\\?\\s*)\\b${p.name}\\b`, 'g'), (_m, spread: string | undefined) =>
        p.rest && h.block ? `${spread ?? ''}[${value}]` : p.rest ? value : `${spread ?? ''}${value}`);
    });
    return body;
  }
  // A truth about the world, as a Kyr predicate.
  predicate(expr: string): string {
    const e = this.bare(expr);
    const and = PortClaims.split(e, '&&');
    if (and.length > 1) { return and.map(x => this.predicate(x)).join(' and '); }
    if (e.startsWith('!')) { return `not ${this.predicate(e.slice(1))}`; }
    // The world asked directly (j.campaign.world.test({ kind: 'call', name: 'weary', args: ['party'] })).
    const asked = /^[\w.]+\.world\.test\(\{\s*kind:\s*'call',\s*name:\s*([^,]+),\s*args:\s*\[([^\]]*)\]\s*\}\)$/
      .exec(e);
    if (asked) {
      return `${this.arg(asked[1]!)}(${PortClaims.split(asked[2]!).map(a => a === "'party'" ? 'party' : this.arg(a)).join(', ')})`;
    }
    const c = PortClaims.call(e);
    if (!c) { throw new Unsayable(`not a truth of the world: ${e}`); }
    const args = c.args.slice(1);
    switch (PortClaims.supported(c.callee, c.args).replace(/^\w+\./, m => ['City.', 'Ds.'].includes(m) ? m : 'j.')) {
      case 'City.knows': case 'Ds.knows': return `knows(party, ${this.arg(args[0]!)})`;
      case 'j.knows': return `knows(party, ${this.arg(c.args[0]!)})`;
      case 'j.carries': return `carries(party, ${this.arg(c.args[0]!)})`;
      case 'City.state': return `state(${this.arg(args[0]!)}, ${this.arg(args[1]!)})`;
      case 'Ds.mood': return `state(ds_mood, ${this.arg(args[0]!)})`;
      case 'City.has': return `${this.arg(args[0]!)}(${args.slice(1).map(a => this.arg(a)).join(', ')})`;
      case 'Ds.rel': return `${this.arg(args[0]!)}(${['\'party\'', ...args.slice(1)].map(a => this.arg(a)).join(', ')})`;
      case 'j.holds': return `${this.arg(c.args[0]!)}(${c.args.slice(1).map(a => this.arg(a)).join(', ')})`;
    }
    const inlined = this.inline(c.callee, c.args);
    if (inlined !== undefined) { return this.predicate(inlined); }
    throw new Unsayable(`not a truth of the world: ${e}`);
  }
  // A measure and its arguments.
  measure(expr: string): string {
    const e = this.bare(expr), c = PortClaims.call(e);
    if (/^[\w.]+\.campaign\.state\.elapsed$/.test(e)) { return 'watch(clock)'; }
    if (/^\w+\.minutes\(\)$/.test(e)) { return 'minutes'; }
    if (/^\w+\.gold(\(\))?$/.test(e)) { return 'quantity(party, gold)'; }
    if (!c) { throw new Unsayable(`not a measure: ${e}`); }
    const args = c.args.slice(1), named = c.callee.replace(/^(?!City\.|Ds\.)\w+\.(?=measure$)/, 'j.');
    switch (named) {
      case 'City.regard': return `regard(${this.arg(args[0]!)})`;
      case 'City.arc': return `arc(${this.arg(args[0]!)})`;
      case 'City.gold': case 'Ds.gold': return 'quantity(party, gold)';
      case 'Ds.heat': return 'ds_heat(party)';
      case 'Ds.accord': return 'ds_accord(party)';
      case 'Ds.slight': return 'ds_slight(party)';
      case 'j.watch': return 'watch(clock)';
      case 'j.measure': return `${this.arg(c.args[0]!)}(${c.args.slice(1).map(a => this.arg(a)).join(', ')})`;
    }
    const inlined = this.inline(c.callee, c.args);
    if (inlined !== undefined) { return this.measure(inlined); }
    throw new Unsayable(`not a measure: ${e}`);
  }
  // A support's own helper given the journey first (Calamy.knows(j, 'x'), Bowl.state(j, 'gate', 'open')), read as
  // Quittance's City reads it.
  static supported(callee: string, args: string[]): string {
    const m = /^([A-Z]\w*)\.(knows|state|holds|has|said|pages|page)$/.exec(callee);
    if (!m || ['City', 'Ds'].includes(m[1]!) || !/^\w+$/.test(args[0]?.trim() ?? '')) { return callee; }
    return `City.${m[2] === 'holds' ? 'has' : m[2]}`;
  }
  // Words told: what the page or the module said, as one string a page must hold.
  words(matcher: string, value: string): string {
    if (matcher === 'toMatch') {
      const re = /^\/(.*)\/[a-z]*$/.exec(value.trim())?.[1];
      if (re === undefined) { throw new Unsayable(`a pattern not written out: ${value}`); }
      const plain = re.replace(/(\w)\.(\w)/g, '$1\'$2').replace(/\\(.)/g, '$1');
      // A character the pattern escapes is itself (\. is a full stop); one it does not is a pattern's.
      if (/[.*+?^${}()|[\]]/.test(re.replace(/(\w)\.(\w)/g, '$1$2').replace(/\\./g, ''))) {
        throw new Unsayable(`a pattern, not words: ${value}`);
      }
      return plain;
    }
    const s = /^(['"`])(.*)\1$/.exec(value.trim());
    if (!s || /\$\{/.test(s[2]!)) { throw new Unsayable(`words not written out: ${value}`); }
    return s[2]!.replace(/\\(.)/g, '$1');
  }
  // A text the page told: the module's words or the page's, of the whole life or its last step.
  text(expr: string): boolean {
    const e = this.bare(expr), c = PortClaims.call(e);
    if (/^\w+\.(page|latest)$/.test(e) || /^\w+\.taken\.at\(-1\)!?\.(told|page)$/.test(e)) { return true; }
    if (c && ['City.said', 'City.pages', 'City.page', 'j.seen'].includes(PortClaims.supported(c.callee, c.args).replace(/^\w+\.seen$/, 'j.seen'))) {
      // Since the start (0), or since a mark (a name: read as `told since` where it marks the page).
      if (c.args.length > 1 && !/^(0|\w+)$/.test(c.args[1]!.trim())) { throw new Unsayable(`words told since a step, not over the life: ${e}`); }
      return true;
    }
    const inlined = c && this.inline(c.callee, c.args);
    if (inlined) { return this.text(inlined.replace(/\s*\+\s*' '\s*\+\s*/g, ' + ').split(' + ')[0]!); }
    return false;
  }
  private bare(expr: string): string {
    // A support's journey is the journey (g.j.holds is g.holds).
    let e = expr.trim().replace(/^(\w+)\.j\.(?=\w+\()/, '$1.');
    while (e.startsWith('(') && e.endsWith(')') && PortClaims.call(`x${e}`)) { e = e.slice(1, -1).trim(); }
    return e.replace(/^await\s+/, '');
  }
}

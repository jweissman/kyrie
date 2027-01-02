import type { SolidPlace } from './solid-types';

interface Head { place: Omit<SolidPlace, 'solids' | 'airy'>; casting: number; blocks: SolidPlace['solids']['blocks'];
  stairs: SolidPlace['solids']['stairs']; many: readonly number[] }

// A great place as a file, so that its page has it at once and lays none of it: how long what is told of it is, that,
// and then its numbers, which are its corners, its faces, its leaves and its sheets of mist. What only the light is
// worked out from (Body) stays where that is done. It is packed small, to be sent, and unpacked beside the page.
export class SolidFile {
  static bytes({ solids: { floats, order, casting, blocks, stairs }, airy,
    ...place }: SolidPlace): Uint8Array<ArrayBuffer> {
    const parts = [floats, order, airy?.leaves ?? new Float32Array(), airy?.sheets ?? new Float32Array()];
    const head: Head = { place, casting, blocks, stairs, many: parts.map(p => p.length) };
    const told = new TextEncoder().encode(JSON.stringify(head, (_, v: unknown) => v === Infinity ? 'Infinity' : v));
    // The numbers begin where a number may.
    const from = 4 + Math.ceil(told.length / 4) * 4, out = new Uint8Array(from + parts.reduce((n,
      p) => n + p.byteLength, 0));
    out.fill(32, 4, from);
    out.set(told, 4);
    new DataView(out.buffer).setUint32(0, from, true);
    let at = from;
    for (const p of parts) { out.set(new Uint8Array(p.buffer, p.byteOffset, p.byteLength), at); at += p.byteLength; }
    return out;
  }
  static async unpacked(file: Response): Promise<SolidPlace> {
    return SolidFile.read(await new Response(file.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  }
  static read(file: ArrayBuffer): SolidPlace {
    const from = new DataView(file).getUint32(0, true);
    const told = new TextDecoder().decode(new Uint8Array(file, 4, from - 4));
    const { place, casting, blocks, stairs, many: [a, b, c, d] } = JSON.parse(told,
      (_, v: unknown) => v === 'Infinity' ? Infinity : v) as Omit<Head, 'many'> & { many: [number, number, number,
        number] };
    const leaves = new Float32Array(file, from + (a + b) * 4, c), sheets = new Float32Array(file,
      from + (a + b + c) * 4, d);
    return { ...place, solids: { floats: new Float32Array(file, from, a), order: new Uint32Array(file, from + a * 4,
      b), casting,
      blocks, bodies: [], stairs }, ...(c > 0 || d > 0) && { airy: { leaves, sheets } } };
  }
}

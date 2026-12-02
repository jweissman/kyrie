// What the page's bundles are given for node:crypto (SiteBuild.webCrypto, OR-7110): the browser's own. Deem's command
// line, which the setting's tables are built by (buildSetting), names randomUUID from node:crypto, and the bundler's
// stand-in for the module was the whole of crypto-browserify (elliptic curves, RSA, ASN.1, half a megabyte), every part
// of it begun as each script ran.
class WebCrypto {
  static randomUUID(this: void): string {
    if (typeof crypto.randomUUID === 'function') { return crypto.randomUUID(); }
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6]! & 0x0f) | 0x40; b[8] = (b[8]! & 0x3f) | 0x80;
    const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  static getRandomValues<T extends ArrayBufferView | null>(this: void, array: T): T {
    return crypto.getRandomValues(array as unknown as Uint8Array) as unknown as T;
  }
}
export const { randomUUID, getRandomValues } = WebCrypto;
export default WebCrypto;

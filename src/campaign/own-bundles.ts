import type { BundleSource } from './bundle-source';

// The source a process has of its own, where whoever starts a world names none: the disk's, given by the Node boot
// (src/boot/node-boot.ts). A page has none.
export class OwnBundles {
  static given?: BundleSource;
  static get need(): BundleSource {
    if (!this.given) { throw new Error('No source of bundles was given at boot, nor by whoever asked'); }
    return this.given;
  }
}

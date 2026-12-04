// Whether an act is one of a moment of the life's forming (form_<moment>_<answer>, data/origins/prologue.kyrt's
// formation): asked only by the opening (Prologue.moments), never a row of a place (PlayerView.list, for every
// client). The moments are the module's own `formation` entities, so that an author's act that happens to begin form_
// (Sallowfield's form_bucket_line) is never taken for one.
interface Formed { readonly entities: readonly { readonly id: string; readonly type: string }[] }
export class Forming {
  private static readonly kept = new WeakMap<Formed, readonly string[]>();
  static is(module: Formed, id: string): boolean {
    const act = id.replace(/\(.*$/, '');
    return this.moments(module).some(m => act.startsWith(`${m}_`));
  }
  private static moments(module: Formed): readonly string[] {
    let ids = this.kept.get(module);
    if (!ids) {
      ids = module.entities.filter(e => /(^|__)formation$/.test(e.type)).map(e => e.id);
      this.kept.set(module, ids);
    }
    return ids;
  }
}

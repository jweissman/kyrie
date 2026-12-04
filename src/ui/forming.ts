// Whether an act is one of a moment of the life's forming (form_<moment>_<answer>, data/origins/prologue.kyrt's
// formation): asked only by the opening (Prologue.moments), never a row of the place (ScreenModel).
export class Forming {
  static is(id: string): boolean { return /(^|__)form_[a-z]+_\w+/.test(id); }
}

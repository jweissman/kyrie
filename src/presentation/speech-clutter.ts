// Clutter and flotsam in what people say (OR-2502; the owner's play of 29 November: "avoid sentences with clutter and
// flotsam"): hedges, filler and stacked adverbs, words that stand between the speaker and what they mean, or soften it
// until it says nothing. The list is small and each word is here for a reason. A word that is the meaning of its
// sentence ("I can read a little of it") is not clutter, and only the forms listed are read. "You know" and "I mean"
// are left off: their filler use cannot be told by its words from "if you know how to look" and "I mean to do the
// same". A stacked adverb is found by its shape (two words in -ly together), less the words in -ly that are no adverb.
export class SpeechClutter {
  static readonly words: { word: string; why: string }[] = [
    { word: "just",
      why: "filler: almost always removable (\"just anyone\" is \"anyone\"), and the commonest tic of written speech" },
    { word: "really", why: "an intensifier that weakens what it intensifies" },
    { word: "very", why: "an intensifier: the stronger word is the better one (\"cold\" over \"very cool\")" },
    { word: "quite", why: "a hedge that can mean wholly or partly, so the listener cannot tell which" },
    { word: "rather",
      why: "a hedge before an adjective (\"rather old\"); its sense of preference (\"rather than\", \"I'd rather\") is not "
        + 'counted' },
    { word: "simply", why: "filler that claims a thing is easy without saying why" },
    { word: "actually", why: "filler: it marks a contradiction the sentence should make by itself" },
    { word: "basically", why: "filler that apologises for what follows" },
    { word: "literally", why: "an intensifier that is usually untrue" },
    { word: "certainly", why: "an assurance that weakens a plain statement" },
    { word: "somewhat", why: "a hedge that measures nothing" },
    { word: "sort of", why: "a hedge: the speaker will not name the thing" },
    { word: "kind of",
      why: "a hedge: the speaker will not name the thing (\"a kind of door\" names a kind, and is still vague)" },
    { word: "of course", why: "filler that tells the listener they should already know" },
    { word: "I suppose", why: "a hedge that withdraws the speaker from their own claim" },
    { word: "more or less", why: "a hedge that measures nothing" },
    { word: "all sorts of", why: "an inventory that names nothing in it" },
  ];
  static readonly notAdverbs = new Set(`only early family holy ugly likely
    lonely lovely silly belly fly july lily jolly bully folly hilly woolly curly
    surly burly daily nightly weekly yearly kindly friendly deadly costly elderly orderly unlikely ally rely reply
    supply apply italy sly ply wily oily chilly holly jelly bubbly comply rally tally sally dolly gully molly manly
    lowly comely homely ghastly beastly princely stately timely seemly unseemly worldly goodly godly ungodly
    heavenly melancholy monopoly anomaly assembly butterfly dragonfly firefly gadfly barfly mayfly emily lilly
    hadley ashly`.split(/\s+/));
}

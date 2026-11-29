// The words every sentence needs, which no census of overuse counts: the function words, the numbers, and the
// commonest verbs and pronouns of speech.
export class SpeechWords {
  // The rate past which a content word is overused: said more than ten times in 10,000 words said (29 November: about
  // twenty words, man, night, day, old, house and "I think" the commonest).
  static readonly rate = 10;
  static readonly common = new Set(`about above after again against also although always among another anyone anything
    around away back because been before behind being below beside besides between both came cannot come comes could
    does doing done down each either else even ever every from gave give given goes going gone good have having here
    hers herself himself into it's just know knows last least less like made make many might mine more most much must
    myself never next nobody none nothing once only other ours over own said same says should since some still such
    take taken tell than that that's their theirs them then there there's these they they're thing things this those
    though through till told too toward towards under until upon very want wants well went were what when where
    whether which while whom whose will with within without would year years you'd you'll you're your yours yourself
    i'll i'm i've don't didn't won't can't isn't wasn't aren't haven't hasn't couldn't wouldn't shouldn't let's here's
    what's who's he's she's we're we'll we've they'll they've where's ain't one's i'd we'd he'd she'd they'd
    the and you not for was one she has are who her say him out can his all had did see but off now let may its ask
    asked put way yes any our how why too own get got nor yet per shall can't i'll two three four five six seven eight
    nine ten eleven twelve twenty thirty forty fifty sixty hundred thousand`.split(/\s+/));
}

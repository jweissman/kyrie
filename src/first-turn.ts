// The first turn of a life, as a plan or a player names it (FirstTurns): which of the table's
// (data/origins/prologue.kyrt), and whoever and wherever it is about. What is left unsaid is drawn.
export interface FirstTurn {
  id: string;
  // Who wants something, by name, and what they are ("a lighthouse keeper"); and how they are spoken of.
  who?: string; role?: string; pronouns?: 'she' | 'he' | 'they';
  // Whom they want it for; what is the matter; and a place of the country it leads on to, by its name.
  other?: string; what?: string; where?: string;
  // In a plan's own words: what has just happened, as it is told to whoever plays; and what is really there, where it
  // leads, to be found.
  happened?: string; found?: string;
}

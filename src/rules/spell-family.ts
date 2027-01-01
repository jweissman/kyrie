// The families of spell (OR-14336, DR-725), by how one goes and not by what it does: a missile seeks somebody; a ball
// goes to a place and bursts there; a ray goes straight, through all in its line; a cone goes out of the hand; a field
// lies upon the floor; a ward stands about whoever casts it; a servant goes about by itself; a touch is laid on
// somebody; and a change is of whoever casts it, or of a friend.
export const familyNames = ['missile', 'ball', 'ray', 'cone', 'field', 'ward', 'servant', 'touch', 'change'] as const;
export type Family = typeof familyNames[number];

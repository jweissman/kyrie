// The painting collection's creature concepts: a painting of one is a creature's (PaintingConcepts.of), and a creature
// is painted by one of them (CanonValidation.paintings). Kept in canon, beneath the paintings that read canon, so that
// canon's validation reads them without reaching up into the paintings folder (OR-8583's cycles-zero:
// test/small/cycles).
export class CreatureConcepts {
  static readonly all = ['angel', 'bear', 'chimera', 'cyclops', 'demon', 'dog', 'dragon', 'eagle', 'fox', 'goat',
    'gryphon', 'hare', 'harpy', 'horse', 'hydra', 'lamia', 'leopard', 'lich', 'lion', 'monkey', 'moloch', 'nymph', 'owl',
    'oxen', 'peacock', 'pegasus', 'python', 'satyr', 'sea-monster', 'siren', 'snake', 'sphinx', 'squirrel', 'tiger',
    'undine', 'unicorn', 'vampyre', 'whale', 'wolf', 'cthelll', 'sea-king', 'muse', 'goddess', 'novensides'];
}

// What a part of the tree cannot read of another by its declaration (scripts/typecheck.ts, OR-13822): a private
// member's type is left out of what its class declares. A type said through one (the parameters of
// `typeof Loader.loading`), and one reached by its name in quotes and brackets, would be any thing at all to every part
// above, and an error there let by until the night. So neither may be written: the member is opened, or its type given
// a name.
export class HiddenTypes {
  private static readonly hiding =
    /\bprivate (?:static )?(?:readonly )?(?:async )?(?:[gs]et )?\*?(\w+)\s*[(<:=;?!]/g;
  // Of the texts of every file by its path, and which are read by another part: each such place, as file: what is said.
  static found(texts: ReadonlyMap<string, string>, read: ReadonlySet<string>): string[] {
    const hidden = new Map([...texts].map(([f, text]) =>
      [f, new Set([...text.matchAll(this.hiding)].map(m => m[1]!))]));
    const owners = new Map<string, Set<string>>(), names = new Set([...hidden.values()].flatMap(s => [...s]));
    for (const [file, text] of texts) {
      for (const [, name] of text.matchAll(/\bclass (\w+)/g)) {
        owners.set(name!, new Set([...owners.get(name!) ?? [], ...hidden.get(file)!]));
      }
    }
    return [...texts].flatMap(([file, text]) => [...read.has(file) ? this.through(text, hidden.get(file)!) : [],
      ...this.quoted(text, hidden.get(file)!, owners, names)].map(said => `${file}: ${said}`));
  }
  // A type said through a private member of a class of the same file, but where the line is itself nobody else's.
  private static through(text: string, hidden: ReadonlySet<string>): string[] {
    return text.split('\n').filter(line => !/^\s*(?:private|\/\/|const|let|return)\b/.test(line))
      .flatMap(line => [...line.matchAll(/typeof ([A-Z]\w+)\.(\w+)|\b([A-Z]\w+)\['(\w+)'\]/g)])
      .filter(m => hidden.has((m[2] ?? m[4])!) && new RegExp(`class ${m[1] ?? m[3]}\\b`).test(text)).map(m => m[0]);
  }
  // Another file's private member by its name in quotes: by its class, in a type or a call; or by a value of it, whose
  // class is not said, and then by any private's name.
  private static quoted(text: string, own: ReadonlySet<string>, owners: ReadonlyMap<string, ReadonlySet<string>>,
    names: ReadonlySet<string>): string[] {
    return [...text.matchAll(/(?:\b([A-Z]\w*)\)?|\b[a-z]\w*[)!]?)\['(\w+)'\]/g)]
      .filter(([, owner, name]) => !own.has(name!) && (owner ? owners.get(owner)?.has(name!) : names.has(name!)))
      .filter(([, owner]) => !owner || !new RegExp(`\\b(?:interface|type) ${owner}\\b`).test(text)).map(m => m[0]);
  }
}

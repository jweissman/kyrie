import ts from 'typescript';

// One named thing of a file: said is its first line, without its body; over, where the comment over it begins.
export interface Named { name: string; said: string; line: number; over: number; end: number; depth: number }
// What a script declares, in its order: its classes and their members, what stands beside them, and a spec's cases by
// their titles. Nothing declared within a body is said (scripts/code.ts).
export class CodeOutline {
  static of(file: string, text: string): Named[] {
    const read = new CodeOutline(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true));
    read.visit(read.source, '', 0);
    return read.found;
  }
  private readonly found: Named[] = [];
  private constructor(private readonly source: ts.SourceFile) {}
  private visit(node: ts.Node, within: string, depth: number): void {
    const spec = this.spec(node);
    if (spec) { this.add(node, spec.title, depth, `${spec.call} ${spec.title}`); }
    if (ts.isVariableStatement(node)) {
      if (node.parent !== this.source) { return; }
      for (const d of node.declarationList.declarations) { this.add(d, d.name.getText(this.source), depth); }
    } else if (ts.isClassElement(node) || CodeOutline.declares(node)) {
      const name = ts.isConstructorDeclaration(node) ? 'constructor' : node.name?.getText(this.source);
      if (name) { this.add(node, within + name, depth); }
      if (ts.isClassDeclaration(node)) { node.members.forEach(m => { this.visit(m, `${name}.`, depth + 1); }); }
    } else if (spec || CodeOutline.holds(node)) {
      ts.forEachChild(node, child => { this.visit(child, '', spec ? depth + 1 : depth); });
    }
  }
  private static declares(node: ts.Node): node is ts.DeclarationStatement {
    return ts.isClassDeclaration(node) || ts.isInterfaceDeclaration(node) || ts.isFunctionDeclaration(node)
      || ts.isTypeAliasDeclaration(node) || ts.isEnumDeclaration(node);
  }
  // What a case may stand in: the file, a describe's body, a loop over what it is said of.
  private static holds(node: ts.Node): boolean {
    return ts.isSourceFile(node) || ts.isExpressionStatement(node) || ts.isForOfStatement(node)
      || ts.isArrowFunction(node) || ts.isBlock(node);
  }
  // A spec's describe, it or test, by its title; it.each(…)(title) among them.
  private spec(node: ts.Node): { call: string; title: string } | undefined {
    const title = ts.isCallExpression(node) ? node.arguments[0] : undefined;
    if (!title || !ts.isStringLiteralLike(title)) { return undefined; }
    const call = /^(describe|it|test)\b/.exec((node as ts.CallExpression).expression.getText(this.source))?.[1];
    return call ? { call, title: title.text } : undefined;
  }
  private add(node: ts.Node, name: string, depth: number, said = this.head(node)): void {
    const start = node.getStart(this.source);
    const over = ts.getLeadingCommentRanges(this.source.text, node.getFullStart())?.[0]?.pos ?? start;
    this.found.push({ name, said, line: this.line(start), over: this.line(over), end: this.line(node.end), depth });
  }
  private line(at: number): number { return this.source.getLineAndCharacterOfPosition(at).line + 1; }
  // What a declaration says before its body or its value's, in a line.
  private head(node: ts.Node): string {
    const value = (node as { initializer?: ts.Node }).initializer;
    const body = (value && ts.isArrowFunction(value) ? value : node as { body?: ts.Node }).body;
    const members = ts.isClassDeclaration(node) || ts.isInterfaceDeclaration(node) ? node.members.pos : undefined;
    const said = this.source.text.slice(node.getStart(this.source), body?.getStart(this.source) ?? members ?? node.end)
      .replace(/\s+/g, ' ').replace(/ ?(?:\{|=>)? ?$/, '');
    return said.length > 110 ? `${said.slice(0, 109)}…` : said;
  }
}

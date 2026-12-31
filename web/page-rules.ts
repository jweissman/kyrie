declare const KYRIE_TABLES: string | undefined;

// The rules' tables, which a page needs once a world is told to it and its title does not (OR-14085): its rows say
// what a spell is of, whom a prayer can mend and how hard a trap would strike, and ask the rules for it. They are a
// script of their own beside the page's (tables-….js: src/cli/site-build.ts), fetched once the title is drawn and read
// when the page is idle; what the engine tells of a world waits for them (EngineClient.before), and so does a first
// frame kept.
export class PageRules {
  // What the engine is asked for from the title, and answers from no world: told at once.
  private static readonly plain = new Set(['catalog', 'seed', 'ahead', 'idle', 'receipts', 'health', 'about']);
  private static given = false;
  private static fetched?: Promise<void>;
  private static read?: Promise<void>;
  // Fetched, once the title is drawn, and read as soon as the page has nothing to do. (Fetched as the page's own script
  // began, it put the title off by three quarters of a second on a slow network, and brought no first frame sooner.)
  static begin(this: void): void {
    PageRules.fetch().then(PageRules.idle, PageRules.later);
  }
  private static idle(this: void): void {
    if ('requestIdleCallback' in globalThis) { requestIdleCallback(PageRules.early, { timeout: 1500 }); }
    else { setTimeout(PageRules.early, 50); }
  }
  private static early(this: void): void { PageRules.ready().catch(PageRules.later); }
  // Not had, or not read, before anything asks for it: whoever asks has it asked for again, and is told.
  private static later(this: void): void { /* nothing to tell yet */ }
  // Once the rules may be asked. A script that could not be had is asked for again the next time.
  static ready(): Promise<void> {
    return PageRules.read ??= PageRules.boot().catch((error: unknown) => { PageRules.read = undefined; throw error; });
  }
  // What the engine's answer to a request waits for; nothing, once the rules are read.
  static before(this: void, kind?: string): Promise<void> | undefined {
    return PageRules.given || (kind && PageRules.plain.has(kind)) ? undefined : PageRules.ready();
  }
  private static async boot(): Promise<void> {
    await PageRules.fetch();
    // Kyrie as the engine's worker boots it, but for what a country is made with (its realiser, and the readings of a
    // module or a world, which no page holds): those had been half of what the tables weigh.
    (await import('../src/Kyrie')).Kyrie.boot({ store: false });
    PageRules.given = true;
    // The tables are read; a grammar is read as it is first asked for (ScriptText.grammars).
    const kept = (globalThis as { kyrieTables?: Record<string, string> }).kyrieTables ?? {};
    for (const at of Object.keys(kept)) { if (!at.endsWith('.recipe.json')) { delete kept[at]; } }
  }
  // By a tag, as the page itself is had, so that it is had from file:// too. A script no build made has its tables in it.
  private static fetch(): Promise<void> {
    if (typeof KYRIE_TABLES !== 'string') { return Promise.resolve(); }
    return PageRules.fetched ??= new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = KYRIE_TABLES; tag.async = true;
      tag.addEventListener('load', () => { tag.remove(); resolve(); });
      tag.addEventListener('error', () => {
        tag.remove(); PageRules.fetched = undefined; reject(new Error('The rules could not be loaded'));
      });
      document.head.append(tag);
    });
  }
}

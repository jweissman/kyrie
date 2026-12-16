// The environment the engine runs in, read once, at boot (Kyrie.boot: OR-8326), never as a module loads (AGENTS.md):
// what shared code asks of it is asked here, and a spec or an agent gives its own to boot. Where nothing has booted
// (a page read from a file, a tool that hosts no engine), the defaults: nothing traced, nothing strict, the store kept.
export interface KyrieConfig {
  // NODE_ENV: `test` under `bun test`, where the play census is strict (PlayCensus.strictly).
  env?: string;
  // KYRIE_DEBUG: an act that could not be done says why, whole (the runner, the terminal).
  debug: boolean;
  // KYRIE_PARSE_STORE=0: nothing parsed is kept on disk (ParseStore.open).
  parseStore: boolean;
  // KYRIE_PARSE_DIR: where it is kept, in place of the checkout's (node_modules/.cache/kyrie-parse): a process of its
  // own starting from nothing parsed, as a new machine's or a first visit to the page (the experience gate's starts).
  parseDir?: string;
  // JOURNEY_TRACE: each step of a journey printed as the page told it; JOURNEY_STRICT: a journey refuses a step its
  // rules would not let through (Journey.of).
  journeyTrace: boolean;
  journeyStrict: boolean;
  // KYRIE_CHECK_GATES=1: every action a gate passes over grounded anyway, and its being possible an error (Operators).
  checkGates: boolean;
  // GITHUB_SHA: the commit a build is of, where CI gives it (SiteBuild.commit).
  commit?: string;
}
export class Config {
  static readonly defaults: KyrieConfig = { debug: false, parseStore: true, journeyTrace: false, journeyStrict: false,
    checkGates: false };
  private static given?: KyrieConfig;
  static get current(): KyrieConfig { return this.given ?? this.defaults; }
  // Read from an environment, at boot.
  static read(env: Record<string, string | undefined>): KyrieConfig {
    return { ...env.NODE_ENV ? { env: env.NODE_ENV } : {}, debug: !!env.KYRIE_DEBUG,
      parseStore: env.KYRIE_PARSE_STORE !== '0', journeyTrace: !!env.JOURNEY_TRACE, journeyStrict: !!env.JOURNEY_STRICT,
      checkGates: env.KYRIE_CHECK_GATES === '1', ...env.KYRIE_PARSE_DIR ? { parseDir: env.KYRIE_PARSE_DIR } : {},
      ...env.GITHUB_SHA ? { commit: env.GITHUB_SHA } : {} };
  }
  static give(config: KyrieConfig): void { this.given = config; }
}

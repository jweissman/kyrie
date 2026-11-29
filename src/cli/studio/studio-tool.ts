import { StudioMcp } from './studio-mcp';

// `kyrie studio`: the mono player's author's mode from the terminal (OR-3820, OR-3821; doc/authoring/studio.md).
//   bin/kyrie studio mcp [--session <name>] [--root <checkout>]   the MCP server, over stdio, for an agentic author
// The census of where a first hour's words were written is scripts/studio-census.ts.
export class StudioTool {
  static readonly usage = 'usage: kyrie studio mcp [--session <name>] [--root <checkout>]';
  static async main(args: string[]): Promise<number> {
    const [verb, ...rest] = args;
    if (verb === 'mcp') { return StudioMcp.main(rest); }
    console.error(this.usage);
    return 2;
  }
}

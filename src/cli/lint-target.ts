import { existsSync } from 'node:fs';

// What `kyrie lint` is asked of. A module is read with everything its campaign installs, so a file of an adventure is
// linted by the adventure's own campaign, or, of a situation or a going-on, refused with how it is tried; it had been
// taken for a campaign and answered with a JSON parse error (The Bumping at Fendley's friction, OR-12296).
export class LintTarget {
  static of(path: string): string {
    if (/\.campaign\.json$/.test(path)) { return this.there(path); }
    const [, root = '', id = path] = /^(.*?)data\/adventures\/([\w-]+)(?:\/.*)?$/.exec(path) ?? [];
    const campaign = this.campaign(id, root);
    if (campaign) { return campaign; }
    this.there(path);
    if (/\.(kyr|scene|persona)$|(^|\/)module\.json$/.test(path)) {
      throw new Error(`${path}: one file of a module, which is read with what installs it. Lint a campaign that does, `
        + '`bin/kyrie lint data/campaigns/<id>.campaign.json`, or a world, `bin/kyrie lint --world s0`; '
        + '`bin/kyrie scene play <brick>` plays a situation alone');
    }
    return path;
  }
  // The campaign of an adventure's id, which `kyrie play` takes as `kyrie lint` does.
  static campaign(id = '', root = ''): string | undefined {
    const file = `${root}data/campaigns/${id}.campaign.json`;
    return /^[\w-]+$/.test(id) && existsSync(file) ? file : undefined;
  }
  private static there(path: string): string {
    if (!existsSync(path)) { throw new Error(`${path}: there is no such file`); }
    return path;
  }
}

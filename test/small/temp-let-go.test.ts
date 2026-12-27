import { describe, expect, it } from 'bun:test';
import { existsSync, mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import { TempLetGo } from '../support/temp-let-go';

describe('what a spec writes for a while', () => {
  it('is kept in the spec process\'s own folder, which goes with it', () => {
    expect(tmpdir()).toBe(TempLetGo.folder);
    const made = mkdtempSync(join(tmpdir(), 'kyrie-made-'));
    expect(dirname(made)).toBe(TempLetGo.folder);
    expect(existsSync(made)).toBe(true);
  });
});

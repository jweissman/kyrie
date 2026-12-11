// Written by hs adopt provider: the native provider keeps hs's provider contract. Skipped where hs is not installed.
import { expect, test } from "bun:test";

const hs = (...args: string[]) => Bun.spawnSync(["hs", ...args], { stdout: "pipe", stderr: "pipe" });

function report(command: ReturnType<typeof hs>) {
  expect(command.exitCode, command.stderr.toString()).toBe(0);
  return JSON.parse(command.stdout.toString());
}

test.skipIf(!Bun.which("hs"))("the native provider holds hs's provider contract", () => {
  const result = report(hs("provider", "check", "--name", "native", "--no-worktree", "--json"));
  expect(result.checks.filter((c: { verdict: string }) => c.verdict === "fails")).toEqual([]);
}, 10_000);

test.skipIf(!Bun.which("hs") || !process.env.HS_ADOPTION_PARITY)("hs verify and the native gate agree on every mutation", () => {
  const result = report(hs("adopt", "parity", "--json"));
  expect(result.cases.filter((c: { verdict: string }) => c.verdict === "disagree")).toEqual([]);
}, 10_000);

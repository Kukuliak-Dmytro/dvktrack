import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { findGitPushes, runGit } from "./git-push.mjs";

const CHECK_SCRIPTS = ["lint", "typecheck", "test"];
const MAX_OUTPUT_LINES = 40;

function isDryRunOrHelp(flags) {
  return flags.some(
    (flag) => flag === "-n" || flag === "--dry-run" || flag === "-h" || flag === "--help",
  );
}

function tailOutput(text) {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length <= MAX_OUTPUT_LINES) return lines.join("\n");
  return `... (${lines.length - MAX_OUTPUT_LINES} lines omitted)\n${lines.slice(-MAX_OUTPUT_LINES).join("\n")}`;
}

function resolveYarnRunner() {
  const probe = spawnSync("yarn", ["--version"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    shell: process.platform === "win32",
  });
  if (probe.status === 0) {
    return { cmd: "yarn", prefixArgs: [] };
  }
  return { cmd: "npx", prefixArgs: ["--yes", "yarn"] };
}

function runPrePushChecks(gitCwd) {
  const repoRoot = runGit(["rev-parse", "--show-toplevel"], gitCwd) ?? gitCwd;
  const pkgPath = path.join(repoRoot, "package.json");
  if (!fs.existsSync(pkgPath)) return null;

  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  const scripts = pkg?.scripts ?? {};
  const toRun = CHECK_SCRIPTS.filter((name) => typeof scripts[name] === "string");
  const { cmd, prefixArgs } = resolveYarnRunner();

  for (const script of toRun) {
    const result = spawnSync(cmd, [...prefixArgs, script], {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      shell: process.platform === "win32",
    });

    if (result.status !== 0) {
      const combined = [result.stdout, result.stderr, result.error?.message]
        .filter(Boolean)
        .join("\n");
      return {
        decision: "deny",
        reason: `Pre-push check \`yarn ${script}\` failed. Fix the errors before pushing:\n\n${tailOutput(combined)}`,
      };
    }
  }

  return null;
}

try {
  const input = fs.readFileSync(0, "utf8");
  const payload = input.trim() ? JSON.parse(input) : {};
  const args = payload?.toolCall?.args ?? {};
  const command = args.CommandLine ?? args.command ?? "";
  const cwd = args.Cwd ?? args.cwd ?? payload?.cwd ?? process.cwd();

  const activePushes = findGitPushes(command, cwd).filter(
    (push) => !isDryRunOrHelp(push.flags),
  );

  if (activePushes.length === 0) {
    process.stdout.write('{"decision":"allow"}\n');
    process.exit(0);
  }

  const seenRoots = new Set();
  for (const push of activePushes) {
    const root = runGit(["rev-parse", "--show-toplevel"], push.gitCwd) ?? push.gitCwd;
    if (seenRoots.has(root)) continue;
    seenRoots.add(root);

    const failure = runPrePushChecks(root);
    if (failure) {
      process.stdout.write(`${JSON.stringify(failure)}\n`);
      process.exit(0);
    }
  }

  process.stdout.write('{"decision":"allow"}\n');
} catch {
  process.stdout.write('{"decision":"allow"}\n');
}

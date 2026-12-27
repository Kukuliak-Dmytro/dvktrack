import fs from "node:fs";
import { findGitPushes, runGit } from "./git-push.mjs";

const DENY_RESPONSE = JSON.stringify({
  decision: "deny",
  reason:
    "Direct pushes to `main` are forbidden. Push to `dev` and promote via PR using `/release`.",
});

function isMainRef(ref) {
  return ref === "main" || ref === "refs/heads/main";
}

function pushesToMain(push) {
  if (push.flags.includes("--all") || push.flags.includes("--mirror")) {
    return true;
  }

  let cachedBranch;
  const isOnMain = () => {
    if (cachedBranch === undefined) {
      cachedBranch = runGit(["rev-parse", "--abbrev-ref", "HEAD"], push.gitCwd);
    }
    return cachedBranch === "main";
  };

  if (push.refspecs.length === 0) {
    return isOnMain();
  }

  for (const rawSpec of push.refspecs) {
    const spec = rawSpec.replace(/^\+/, "");
    if (spec.includes(":")) {
      const dst = spec.slice(spec.indexOf(":") + 1);
      if (isMainRef(dst)) return true;
    } else if (isMainRef(spec) || (spec === "HEAD" && isOnMain())) {
      return true;
    }
  }

  return false;
}

try {
  const input = fs.readFileSync(0, "utf8");
  const payload = input.trim() ? JSON.parse(input) : {};
  const args = payload?.toolCall?.args ?? {};
  const command = args.CommandLine ?? args.command ?? "";
  const cwd = args.Cwd ?? args.cwd ?? payload?.cwd ?? process.cwd();

  const blocked = findGitPushes(command, cwd).some(pushesToMain);
  process.stdout.write(blocked ? `${DENY_RESPONSE}\n` : '{"decision":"allow"}\n');
} catch {
  process.stdout.write('{"decision":"allow"}\n');
}

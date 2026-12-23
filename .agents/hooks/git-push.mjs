import { execFileSync } from "node:child_process";

const GIT_FLAGS_WITH_VALUE = new Set([
  "-C",
  "-c",
  "--git-dir",
  "--work-tree",
  "--namespace",
  "--config-env",
]);

const PUSH_FLAGS_WITH_VALUE = new Set([
  "-o",
  "--push-option",
  "--repo",
  "--receive-pack",
  "--exec",
]);

export function splitSegments(command) {
  const segments = [];
  let current = "";
  let quote = null;

  for (let i = 0; i < command.length; i += 1) {
    const ch = command[i];
    const next = command[i + 1];

    if (quote) {
      if (ch === "\\" && quote === '"' && next) {
        current += ch + next;
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      current += ch;
      continue;
    }

    if (ch === "'" || ch === '"') {
      quote = ch;
      current += ch;
    } else if (ch === ";" || ch === "\n") {
      segments.push(current);
      current = "";
    } else if ((ch === "&" && next === "&") || (ch === "|" && next === "|")) {
      segments.push(current);
      current = "";
      i += 1;
    } else if (ch === "|") {
      segments.push(current);
      current = "";
    } else {
      current += ch;
    }
  }

  if (current.trim()) segments.push(current);
  return segments;
}

export function tokenize(segment) {
  const tokens = [];
  let current = "";
  let quote = null;

  for (let i = 0; i < segment.length; i += 1) {
    const ch = segment[i];
    const next = segment[i + 1];

    if (quote) {
      if (ch === "\\" && quote === '"' && next) {
        current += next;
        i += 1;
        continue;
      }
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }

    if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (current) {
        tokens.push(current);
        current = "";
      }
    } else {
      current += ch;
    }
  }

  if (current) tokens.push(current);
  return tokens;
}

export function parseGitPush(segment, defaultCwd) {
  const tokens = tokenize(segment);
  let i = 0;

  while (i < tokens.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[i])) {
    i += 1;
  }

  if (tokens[i] !== "git") return null;
  i += 1;

  let gitCwd = defaultCwd;
  while (i < tokens.length && tokens[i].startsWith("-")) {
    const flag = tokens[i];
    if (flag === "-C" && tokens[i + 1]) {
      gitCwd = tokens[i + 1];
      i += 2;
    } else if (flag.startsWith("-C") && flag.length > 2) {
      gitCwd = flag.slice(2);
      i += 1;
    } else if (GIT_FLAGS_WITH_VALUE.has(flag)) {
      i += 2;
    } else {
      i += 1;
    }
  }

  if (tokens[i] !== "push") return null;
  i += 1;

  const flags = [];
  const positionals = [];
  let endOfFlags = false;

  for (; i < tokens.length; i += 1) {
    const arg = tokens[i];

    if (!endOfFlags && arg === "--") {
      endOfFlags = true;
      continue;
    }

    if (!endOfFlags && arg.startsWith("-")) {
      flags.push(arg);
      if (PUSH_FLAGS_WITH_VALUE.has(arg)) i += 1;
      continue;
    }

    positionals.push(arg);
  }

  return {
    gitCwd,
    flags,
    remote: positionals[0] ?? null,
    refspecs: positionals.slice(1),
  };
}

export function findGitPushes(command, defaultCwd) {
  if (typeof command !== "string") return [];
  const pushes = [];
  for (const segment of splitSegments(command)) {
    const parsed = parseGitPush(segment, defaultCwd);
    if (parsed) pushes.push(parsed);
  }
  return pushes;
}

export function runGit(args, cwd) {
  try {
    return execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
}

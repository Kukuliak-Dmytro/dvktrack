---
name: release
description: >-
  Creates a pull request from dev into main, merges it to trigger the Cloudflare Workers CI/CD deployment, and verifies production health. Manual-only: invoke explicitly with /release.
disable-model-invocation: true
---

# Release (`dev` -> `main`)

Automates promoting `dev` into `main` via a GitHub Pull Request and monitoring the automated Cloudflare Workers deployment (`.github/workflows/deploy-cf.yml`).

## Prerequisites

- GitHub CLI (`gh`) authenticated with push/PR access to `Kukuliak-Dmytro/dvktrack`.
- Changes intended for release are already committed and pushed to `origin/dev`.

## Steps

### 1. Pre-flight Checks

1. Sync remote refs:
   ```bash
   git fetch origin dev main
   ```
2. Check if there are uncommitted local changes (`git status --short`). If the user is on `dev` with uncommitted or unpushed commits, stop and ask whether to commit/push them first before releasing.
3. Inspect the release diff:
   ```bash
   git log --oneline origin/main..origin/dev
   git diff --stat origin/main..origin/dev
   ```
   - If `origin/main..origin/dev` is empty, stop and report that `main` is already up to date with `dev`.
   - Note any new D1 SQL migrations under `apps/api/migrations/` so they are highlighted in the PR body.
4. Verify the target code passes all checks (matching CI):
   ```bash
   yarn --cwd apps/api db:generate && yarn lint && yarn typecheck && yarn test
   ```
   - If running from a branch other than `origin/dev`, check out or verify against `origin/dev` (or ensure the current working tree matches `origin/dev`) so checks validate what is actually being released. If any check fails, stop and report the errors without creating or merging the PR.

### 2. Create (or Reuse) the Pull Request

1. Check for an existing open PR from `dev` into `main`:
   ```bash
   gh pr list --base main --head dev --state open --json number,url,title
   ```
2. If no open PR exists, create one with a concise title and a structured summary derived from `origin/main..origin/dev` (grouped changes + D1 migration note if applicable):
   ```bash
   gh pr create \
     --base main \
     --head dev \
     --title "Release: <short summary>" \
     --body "<concise bullet summary of commits & migrations>"
   ```

### 3. Wait for PR CI & Merge into `main`

1. Verify the PR has no merge conflicts (`gh pr view <number> --json mergeable,mergeStateStatus`). If there are conflicts, stop and report them.
2. Wait for the required PR CI check (`Verify (lint, typecheck, test)` from `.github/workflows/ci.yml`) to pass:
   ```bash
   gh pr checks <number> --watch
   ```
   - If CI fails, stop and report the failing job/logs without merging.
3. Merge the PR into `main` **without deleting `dev`**:
   ```bash
   gh pr merge <number> --merge
   ```
   > Never pass `--delete-branch` — `dev` is a long-lived integration branch.

### 4. Monitor CI/CD Deployment & Verify Production

Merging into `main` triggers `.github/workflows/deploy-cf.yml` on `ubuntu-latest` whenever `apps/**`, `packages/**`, `package.json`, `yarn.lock`, `biome.json`, `vitest.config.mts`, or `.github/workflows/deploy-cf.yml` changed. CI runs:
`yarn install --frozen-lockfile` -> `db:generate` -> `yarn lint` -> `yarn typecheck` -> `yarn test` -> `db:migrate:remote` -> `apps/api deploy` -> `apps/web deploy`.

1. If deploy-triggering paths changed, find and watch the workflow run:
   ```bash
   gh run list --workflow deploy-cf.yml --branch main --limit 3
   gh run watch <run-id> --exit-status
   ```
   - If the run fails, fetch failed logs (`gh run view <run-id> --log-failed`) and report the exact failure.
2. Verify the live production endpoint (tests `dvktrack-web` -> Service Binding -> `dvktrack-api` -> D1):
   ```bash
   curl -fsS https://track.dvkpowered.org/api/health
   ```
3. Report the merged PR link, CI run status, and health check result to the user.

## Rollback Reference (If Production Regresses)

Only run if explicitly requested by the user:
```bash
# Instant rollback of API or Web worker (~1s)
npx --prefix apps/api wrangler rollback
npx --prefix apps/web wrangler rollback
```

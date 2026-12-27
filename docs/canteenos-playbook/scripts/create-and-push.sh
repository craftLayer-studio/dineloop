#!/usr/bin/env bash
set -euo pipefail

OWNER="Playlikemen"
REPO="${1:-canteenos-platform-playbook}"
FULL_NAME="${OWNER}/${REPO}"
REMOTE="https://github.com/${FULL_NAME}.git"

command -v gh >/dev/null 2>&1 || { echo "GitHub CLI (gh) is required: https://cli.github.com/" >&2; exit 1; }
command -v git >/dev/null 2>&1 || { echo "git is required" >&2; exit 1; }

gh auth status
gh repo view "$FULL_NAME" >/dev/null 2>&1 || {
  echo "Repository not found or not accessible: ${FULL_NAME}" >&2
  echo "Create it under the Playlikemen organization first, then rerun this script." >&2
  exit 1
}

if [ ! -d .git ]; then
  git init --initial-branch=main
fi

if ! git config user.name >/dev/null || ! git config user.email >/dev/null; then
  echo "Configure your Git commit identity first:" >&2
  echo '  git config --global user.name "Your Name"' >&2
  echo '  git config --global user.email "your-verified-github-email@example.com"' >&2
  exit 1
fi

if git remote get-url origin >/dev/null 2>&1; then
  CURRENT_REMOTE="$(git remote get-url origin)"
  if [ "$CURRENT_REMOTE" != "$REMOTE" ]; then
    echo "origin already points to ${CURRENT_REMOTE}; refusing to overwrite it." >&2
    exit 1
  fi
else
  git remote add origin "$REMOTE"
fi

git add -A
if ! git diff --cached --quiet; then
  git commit -m "docs: add CanteenOS product and operating handbook"
fi

git push -u origin main
echo "Published: https://github.com/${FULL_NAME}"

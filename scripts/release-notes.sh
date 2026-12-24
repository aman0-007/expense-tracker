#!/bin/sh
# Prints the text of a GitHub release: what changed since the last version tag, and how to install it.
last=$(git describe --tags --abbrev=0 --match 'v*' 2>/dev/null)

echo "## What changed"
echo
if [ -n "$last" ]; then
    git log --no-merges --reverse --format='- %s' "$last..HEAD" | sed -E 's/^- [a-z]+(\([^)]*\))?!?: /- /'
else
    echo "The first release. See the [README](https://github.com/aman0-007/expense-tracker#readme) for what the app does."
fi
cat <<'TEXT'

## Install

Needs Android 11 or newer. Download the APK below and open it. To update, install it over the version you have; your data stays.
TEXT

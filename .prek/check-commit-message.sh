#!/usr/bin/env bash

set -eu

message_file=$1
first_line=$(sed -n "1p" "$message_file")

if printf "%s\n" "$first_line" | grep -Eq '^(Merge .+|Revert ".+"|((build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test)(\([A-Za-z0-9._/-]+\))?(!)?: .+))$'; then
	exit 0
fi

cat <<'EOF'
Commit message must follow Conventional Commits:
  type(scope): subject
  type: subject
  type(scope)!: subject

Allowed types:
  build, chore, ci, docs, feat, fix, perf, refactor, revert, style, test
EOF

exit 1

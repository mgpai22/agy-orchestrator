#!/usr/bin/env bash

set -euo pipefail

if [[ $# -eq 0 ]]; then
	exit 0
fi

files=("$@")
declare -a before_hashes=()

for file in "${files[@]}"; do
	if [[ -f "$file" ]]; then
		before_hashes+=("$(git hash-object -- "$file")")
	else
		before_hashes+=("")
	fi
done

set +e
bunx biome check --write --no-errors-on-unmatched --diagnostic-level=error "${files[@]}"
biome_exit=$?
set -e

declare -a modified=()
idx=0
for file in "${files[@]}"; do
	before="${before_hashes[$idx]}"
	after=""
	if [[ -f "$file" ]]; then
		after="$(git hash-object -- "$file")"
	fi
	if [[ "$before" != "$after" ]]; then
		modified+=("$file")
	fi
	idx=$((idx + 1))
done

if [[ ${#modified[@]} -gt 0 ]]; then
	{
		printf "\n"
		printf "Biome auto-fixed %d file(s):\n" "${#modified[@]}"
		for file in "${modified[@]}"; do
			printf "  - %s\n" "$file"
		done
		printf "\n"
		printf "Stage the fixes and re-run the commit:\n"
		printf "  git add"
		for file in "${modified[@]}"; do
			printf " %s" "$file"
		done
		printf "\n"
	} >&2
	exit 1
fi

exit "$biome_exit"

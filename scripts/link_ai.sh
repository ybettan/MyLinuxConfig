#!/bin/bash

repo_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)" || exit 1
source "$repo_dir/scripts/print_summary.sh"

destination_dir="$HOME/.opencode/commands"
failedLinks=()
shopt -s nullglob

if [[ -L $destination_dir ]] || ! mkdir -p "$destination_dir"; then
    echo "Expected a directory at $destination_dir, not a file or symlink" >&2
    failedLinks+=("$destination_dir")
else
    for command in "$repo_dir"/ai/commands/*.md; do
        [[ -f $command ]] || continue
        destination="$destination_dir/${command##*/}"

        if [[ -L $destination && $(readlink "$destination") == "$command" ]]; then
            echo "already linked $destination"
        elif [[ -e $destination || -L $destination ]]; then
            echo "Move $destination aside before rerunning make link-ai" >&2
            failedLinks+=("$destination")
        elif ln -s "$command" "$destination"; then
            echo "linked $destination"
        else
            failedLinks+=("$destination")
        fi
    done
fi

print_summary "AI commands"

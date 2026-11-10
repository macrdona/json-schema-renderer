#!/usr/bin/env bash
set -euo pipefail

## Resolve paths relative to this script so it works from any working directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
TEMPLATE_DIR="$REPO_ROOT/docker-sandbox/templates/angular-sandbox"
KIT_DIR="$REPO_ROOT/docker-sandbox/kits/agent-setup"

## Create image with installed dependencies
## The `-t` flag is to specify a tag. 
## The second parameter is the path to the directory with the dockerfile.
docker build -t "ngsbx:jsr-1.0.0" "$TEMPLATE_DIR"

## Make image available to sandbox
TAR_FILE="$(mktemp -d)/angular-sandbox.tar"
trap 'rm -rf "$(dirname "$TAR_FILE")"' EXIT
docker image save "ngsbx:jsr-1.0.0" -o "$TAR_FILE"
sbx template load "$TAR_FILE"
sbx template ls

## Create sandbox from template
sbx create --clone --name jsr shell "$REPO_ROOT" \
--template "ngsbx:jsr-1.0.0" \
--kit "$KIT_DIR"


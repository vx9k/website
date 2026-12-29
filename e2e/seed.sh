#!/bin/sh
# Gives the local Worker what production has: the tables, GitHub's figures and two notes.
set -eu
cd "$(dirname "$0")/.."
wrangler d1 migrations apply website --local
wrangler d1 execute website --local --file e2e/fixtures/notes.sql
wrangler kv key put --local --binding GITHUB github:v2 --path e2e/fixtures/github.json

---
title: Hornero
owner: apexsur
repo: hornero
order: 5
description: "A modern modal code editor for the terminal, written in Zig. Kakoune-style selections, multiple cursors, no dependencies beyond mimalloc."
tags: [Zig, SIMD]
alt: "A clay oven built in courses like lines of code, with one selection in each, all starting in the same column."
---

Hornero is named after the bird that builds its nest of clay, one course at a time. It is a single binary, and it is early: syntax highlighting and configuration are not there yet.

## Select, then act

A selection comes first and a verb acts on it, so you always see what a command will change before it runs. Every motion and verb applies to all selections at once.

## Files are never lost

Saves are atomic, every edit can be undone, and a crash never cuts a file short. What a file contains is treated as untrusted: control bytes are shown, never sent to the terminal, so opening a file can't reprogram it.

## Speed with the checks on

It ships with bounds and overflow checks enabled. Counting newlines runs at 16.4 GiB/s with SIMD against 2.1 without. In the project's own comparison the first frame takes 0.99 ms, against 1.78 ms for Kakoune and 13.4 ms for Neovim, each without user configuration.

## Tests first

Every behaviour starts as a failing test, and each pull request brings at least three lines of tests for every line of code. Continuous integration counts them.

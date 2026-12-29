---
title: Tero
owner: apexsur
repo: tero
order: 3
description: "A Wayland compositor in strict C11, built on the development branch of wlroots."
tags: [C11, Wayland, wlroots]
alt: "Steel windows that wind inwards, each half the size of the one before, with one floating above the rest."
---

Tero shows the windows of apps side by side on every monitor. Each new window takes half of the longer side, and any of them can float above the others.

## Status

It is early. You can log in to it, copy and drag things between apps, and arrange everything from a 60% keyboard or with the mouse. A lock screen, bars and settings are still missing. The first release will be 0.1.0.

## Three small programs

`tero-session` owns the Wayland socket and does little, so that it has little to crash on. It runs `tero`, the compositor, and starts it again when it fails: at once the first time, after a second the next, and then in a safe mode with software rendering. A third program, `tero-x11`, looks after X11 apps, and `tero` works without it.

## Layers

Everything that decides, such as the layout and when to restart, is pure logic that knows nothing about Wayland or the screen. The code that talks to the system sits above it, and dependencies only point down.

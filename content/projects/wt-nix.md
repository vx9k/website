---
title: wt-nix
owner: vx9k
repo: wt-nix
order: 6
description: "War Thunder for NixOS: flake wrapping Gaijin's official Linux launcher (no redistribution)"
tags: [Nix, Shell]
alt: "A steel case cut in layers around the hollow, orange shape of a plane."
---

wt-nix runs War Thunder on NixOS without containing any of it. The flake builds only an environment with the libraries the game needs and a small script. On the first run the script downloads the official launcher from Gaijin's servers, and from then on the launcher installs and updates the game as it does on any other distribution.

## Using it

`nix run github:vx9k/wt-nix` is enough to try it. A NixOS module adds the menu entry and the graphics settings, and can open the firewall for faster downloads.

## Always the current launcher

Nothing about the launcher is pinned. Each start asks Gaijin which version is current and replaces the installed one when it differs, without touching the game's data. Offline, it starts the one you have.

## Checked downloads

Gaijin publishes no checksums, so wt-nix adds its own checks: HTTPS only, a list of allowed hosts, the hash of every launcher released so far, and a look inside the archive before anything is extracted. A daily job watches for new versions and fails loudly if a known one changes. The tests throw hostile archives and addresses at the script, offline.

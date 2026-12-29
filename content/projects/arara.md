---
title: Arara
owner: apexsur
repo: arara
order: 2
description: "A fast, hardware-accelerated terminal emulator written in Rust, with its own Vulkan renderer, escape-sequence parser, font engine and image decoders."
tags: [Rust, Vulkan, Metal]
alt: "A macaw feather made of short bars like lines of terminal text, in steel, blue, yellow and red, with an amber cursor beside it."
---

Arara is apex.sur's terminal. It runs on Linux, macOS, Windows and FreeBSD, on Linux phones, and on iPhone and iPad as a sideloaded app.

## Its own parts, end to end

The parser, the font engine, the image decoders and the renderers are written for it. On Linux and FreeBSD whole frames are drawn on the GPU through its own Vulkan bindings, on macOS through its own Metal renderer, and a software renderer stands in where neither works.

## Speed

It handles real-world output at 67 to 280 MB/s end to end on a low-power laptop CPU. On 13 of 17 workloads that is within 10% of what the kernel's own pseudo-terminal delivers. A SIMD tokenizer, a grid with 16-byte cells and redraws paced to the display do most of that work.

## What it speaks

Arara implements xterm's control sequences, except a short list it leaves out on purpose, and the modern protocols on top: Sixel and kitty graphics, the kitty keyboard protocol, synchronized output and shell integration for zsh, fish and bash.

## Look

It is drawn in Harpia, the same design language as this site, with 36 themes and a page to make your own. On Linux each tab's shell runs with a memory cap, so one runaway program can't take the others down.

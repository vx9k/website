---
title: Hemalith
owner: vx9k
repo: hemalith
order: 1
description: "A voxel sandbox written from scratch in C11 and Vulkan, with physics that tries to behave like the real world, a simulated human body instead of a health bar, and a renderer tuned for low-end hardware."
tags: [C11, Vulkan]
alt: "A block of a voxel world cut open: steel cubes on top, layers of rock below, a river, and a red heart glowing inside."
---

Hemalith is an infinite voxel world with one rule: things behave as they would outside. A block is a metre, the units are SI, and the simulation runs at a fixed 60 steps a second.

## Physics

Every block has a density, a friction, a hardness and a heat capacity, and it needs a load path to the ground. Knock out a support and everything it held falls as rigid bodies that tumble, bounce, shatter and settle where they land. Water keeps its volume: it falls, spreads and levels out, and never duplicates itself. Walking is limited by friction, so ice is slippery for the same reason it is in winter.

## A body instead of a health bar

The player is a 75 kg adult simulated in real time: circulation, breathing, temperature, water and energy. Injuries come from the physics, such as a hard landing or a falling block, and all of them can be treated. The display shows heart rate, blood pressure and oxygen, with a live ECG.

## Made for slow computers

The renderer needs nothing beyond Vulkan 1.0 and uses newer features where the driver has them. A vertex takes 4 bytes, what the camera can't see is never drawn, and every texture and sound is generated at start-up, so there are no asset files at all.

## Playing together

Up to 8 people play in one world. One of them hosts and the others type an address; there is no separate server. Every packet is encrypted, and chat is end to end.

About 2,400 checks cover the engine, the physics, heat, health and the interface, without a window or a GPU.

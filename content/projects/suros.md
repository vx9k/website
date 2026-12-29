---
title: surOS
owner: apexsur
repo: surOS
order: 4
description: "A microkernel operating system in C++23. Not Unix-like, not POSIX-compatible."
tags: [C++23, Microkernel]
alt: "A kernel in six steel segments, with spheres around it, each joined to it by its own line."
---

surOS is an operating system that starts over instead of following Unix. The design is accepted. The kernel is not written yet.

## The idea

A running program is a **Sphere**. It can only use what it holds a **Warrant** for. It talks to a service over a **Tether**, a private line on which sending never waits, and asks the kernel to act with an **Invocation**. Drivers are Spheres too, so they run outside the kernel, which has no heap and no locks.

## Messages

A client posts a request and carries on. The kernel copies it and keeps room for the reply before it accepts, so every accepted message finishes exactly once: replied, refused, withdrawn or broken.

## Design first

Each decision is written down with its evidence, from the choice of processors to revoking access and how faults are contained. Spin models check the kernel's protocols before there is code to run them, and example programs show how the API reads.

It is meant for x86-64, RISC-V and 64-bit ARM.

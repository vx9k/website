# The pictures

Every picture on the site is rendered by `render.cpp`, a small path tracer for reliefs seen from
above under one lamp in the upper left, as Harpia asks. Each scene is about what the project does.

| Scene | Picture |
|---|---|
| 0, kthread | Threads side by side, and one that changes lanes: a kthread is a kernel thread |
| 1, hemalith | A piece of the world cut open, with its rock layers, a river, loose blocks and a heart |
| 2, arara | A macaw feather made of lines of terminal text, with the amber cursor from its icon |
| 3, tero | Each new window takes half of the longer side, so they wind inwards; one floats |
| 4, suros | Spheres outside the kernel, each on its Tether, and the kernel in its six parts |
| 5, hornero | A clay oven whose courses are lines of code, with one selection in each |
| 6, wt-nix | A case cut in layers around a plane that isn't there: it wraps the game and contains none of it |

`art/render.sh` renders all of them, by night and by day, and writes `public/art` and
`src/assets/share`. It needs clang and Python with Pillow. The renders are committed, so a build
doesn't need either.

The home page lights its strands as the pointer moves. `src/lib/strands/` repeats the shapes of scene
0 for that, so a change to that scene has to be made there as well; `tests/strands.test.ts` holds the
two together.

AGPL-3.0-or-later, like the rest of the site.

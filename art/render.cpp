// SPDX-License-Identifier: AGPL-3.0-or-later
// A small path tracer for reliefs seen from above, lit the way Harpia asks: one lamp, from the upper left.
// clang++ -O3 -march=native -ffast-math -DSCENE=n [-DDAY=1] art.cpp ; ./a.out W H SPP THREADS out.ppm
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <thread>
#include <vector>
#ifndef DAY
#define DAY 0
#endif
typedef float f2 __attribute__((ext_vector_type(2)));
typedef float f3 __attribute__((ext_vector_type(3)));
#define I static inline __attribute__((always_inline))
I f2 v2(float x, float y) { return (f2){x, y}; }
I f3 v3(float x, float y, float z) { return (f3){x, y, z}; }
I f3 v3(float a) { return (f3){a, a, a}; }
I float dot(f2 a, f2 b) { return a.x * b.x + a.y * b.y; }
I float dot(f3 a, f3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
I float len(f2 a) { return sqrtf(dot(a, a)); }
I float len(f3 a) { return sqrtf(dot(a, a)); }
I f3 norm(f3 a) { return a / len(a); }
I f3 cross(f3 a, f3 b) { return v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
I float mn(float a, float b) { return a < b ? a : b; }
I float mx(float a, float b) { return a > b ? a : b; }
I float cl(float x, float a, float b) { return mn(mx(x, a), b); }
I float mix(float a, float b, float t) { return a + (b - a) * t; }
I f3 mix(f3 a, f3 b, float t) { return a + (b - a) * t; }
I float ss(float a, float b, float x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
I float fr(float x) { return x - floorf(x); }
I f3 refl(f3 d, f3 n) { return d - n * (2 * dot(d, n)); }
I float lum(f3 c) { return .2126f * c.x + .7152f * c.y + .0722f * c.z; }
static f3 rgb(int c) { auto g = [](int v) { return powf(v / 255.f, 2.2f); }; return v3(g(c >> 16 & 255), g(c >> 8 & 255), g(c & 255)); }
I uint32_t pcg(uint32_t &s) { s = s * 747796405u + 2891336453u; uint32_t w = ((s >> ((s >> 28) + 4u)) ^ s) * 277803737u; return (w >> 22) ^ w; }
I float rn(uint32_t &s) { return (pcg(s) >> 8) / 16777216.f; }
static float hs(int a, int b = 0, int c = 0) { uint32_t s = a * 73856093u ^ b * 19349663u ^ c * 83492791u; pcg(s); pcg(s); return rn(s); }
static float noise(float x, float y) {
  int i = floorf(x), j = floorf(y); float u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return mix(mix(hs(i, j), hs(i + 1, j), u), mix(hs(i, j + 1), hs(i + 1, j + 1), u), v);
}
I f2 ro(f2 p, float a) { float c = cosf(a), s = sinf(a); return v2(c * p.x + s * p.y, -s * p.x + c * p.y); }
I float box(f2 p, f2 b, float r) { float x = fabsf(p.x) - b.x + r, y = fabsf(p.y) - b.y + r; return len(v2(mx(x, 0), mx(y, 0))) + mn(mx(x, y), 0) - r; }
I float box(f3 p, f3 b, float r) { float x = fabsf(p.x) - b.x + r, y = fabsf(p.y) - b.y + r, z = fabsf(p.z) - b.z + r; return len(v3(mx(x, 0), mx(y, 0), mx(z, 0))) + mn(mx(x, mx(y, z)), 0) - r; }
// A flat shape at distance d, h high to each side of z = 0, with an edge of radius r.
I float slab(float d, float z, float h, float r) { float a = d + r, b = fabsf(z) - h + r; return mn(mx(a, b), 0) + len(v2(mx(a, 0), mx(b, 0))) - r; }
I float cap(f3 p, f3 a, f3 b, float r) { f3 q = p - a, e = b - a; return len(q - e * cl(dot(q, e) / dot(e, e), 0, 1)) - r; }
struct Mat { f3 alb, f0, em; float rough; bool metal; };
static Mat steel(f3 f0, float rough) { return {v3(0), f0, v3(0), rough, true}; }
static Mat matte(f3 alb, float rough, float f0 = .04f) { return {alb, v3(f0), v3(0), rough, false}; }
#define PUT(D, M) { float c_ = (D); if (c_ < d) { d = c_; m = (M); } }
static f3 S0, S1, S2, S3, FLOOR, AMBER; // steel from dark to bright
static f3 EYE; static float TOP = 1;

#if SCENE == 0 // kthread: threads running side by side, and one that changes lanes
static const float TH = .60f;
I float mid(float u) { return .34f * sinf(u * 1.25f + .5f); }
I float midd(float u) { return .34f * 1.25f * cosf(u * 1.25f + .5f); }
I float gap(float u) { return .118f + .028f * u; }
I float lane(float u) { return mix(-3.f, 3.f, ss(-1.05f, .95f, u)); }
static void init() { EYE = v3(-.6f, -.9f, 6.2f); TOP = .62f; }
static float solid(f3 p, int &m) {
  f2 q = ro(p.xy - v2(.78f, -.02f), TH); float u = q.x, g = gap(u), k = 1 / sqrtf(1 + midd(u) * midd(u)), y = q.y - mid(u);
  float d = p.z; m = 100; int n = (int)roundf(y / g);
  for (int i = n - 1; i <= n + 1; i++) { if (i < -7 || i > 7) continue; float r = g * .43f, z = r * 1.02f + .012f * sinf(u * 2.1f + i * 1.7f);
    PUT(len(v2((y - i * g) * k, p.z - z)) - r, i + 7) }
  { float r = g * .46f, a = lane(u), l = ss(-1.45f, -.75f, u) * (1 - ss(.65f, 1.35f, u)); PUT(len(v2((y - a * g) * k * .9f, p.z - mix(g * .5f, g * 1.36f, l))) - r, 50) }
  // Where the amber thread runs in a lane, that lane is its own.
  return d * .8f;
}
static Mat mat(int m, f3 p) {
  if (m == 50) return steel(AMBER, .22f);
  if (m == 100) return matte(FLOOR, .55f);
  float h = hs(m, 3); return steel(mix(S1, S3, h * h * .9f + .06f), .20f + .10f * hs(m, 9));
}
#elif SCENE == 1 // hemalith: a piece cut out of the world, with its layers showing and a heart inside
static const float C = .080f, TURN = .7853982f; static const int N = 11, NZ = 10; static uint8_t K[N][N][NZ]; static const f2 AT = v2(.0f, -.32f);
static const int NL = 9; static f3 LO[NL]; static float LA[NL], LB[NL];
static void init() {
  EYE = v3(-.3f, -5.2f, 5.6f); TOP = 1.12f;
  for (int i = 0; i < N; i++) for (int j = 0; j < N; j++) {
    float x = i / (N - 1.f), y = j / (N - 1.f), h = 3.9f + 3.3f * expf(-((x - .72f) * (x - .72f) + (y - .80f) * (y - .80f)) / .085f) + 1.5f * noise(i * .42f + 3, j * .42f + 8);
    float r = fabsf(j - (2.2f + .55f * (i - 5)) - 3.6f + .9f * sinf(i * .7f)); bool water = r < .95f && i < 8 && h < 6; int top = (int)cl(roundf(h), 3, NZ - 1); if (water) top = 3;
    for (int z = 0; z <= top; z++) K[i][j][z] = water && z == top ? 60 : z == top ? 12 : 1 + z; }
  // The corner that faces the viewer is open, in steps, and the heart is in it.
  for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) for (int z = 2; z < NZ; z++) if (i + j < 6 || z > 3) K[i][j][z] = 0;
  K[2][2][2] = 50;
  float X[NL] = {-.86f, -1.08f, .92f, .74f, 1.16f, -.66f, .42f, -1.32f, 1.40f}, Y[NL] = {-.50f, -.22f, -.42f, -.66f, -.16f, -.80f, -.86f, -.62f, -.58f}, Z[NL] = {0, .34f, .20f, 0, .52f, 0, 0, 0, 0};
  for (int k = 0; k < NL; k++) { LO[k] = v3(X[k], Y[k], C * .47f + Z[k]); LA[k] = 1.9f * hs(k, 5); LB[k] = Z[k] > 0 ? .3f + .8f * hs(k, 8) : 0; }
}
static float solid(f3 p, int &m) {
  float d = p.z; m = 100;
  for (int k = 0; k < NL; k++) { f3 q = p - LO[k]; float e = len(q) - .085f; if (e > .05f) { if (e < d) d = e; continue; } q.xy = ro(q.xy, LA[k]); f2 w = ro(q.xz, LB[k]); PUT(box(v3(w.x, q.y, w.y), v3(C * .47f), .010f), 20 + k) }
  f3 q = p; q.xy = ro(p.xy - AT, TURN) + v2(1, 1) * ((N - 1) * C / 2); q.z -= C / 2; f3 c = v3(1) * ((N - 1) * C / 2); c.z = (NZ - 1) * C / 2;
  float far = box(q - c, c + C * .5f, 0); if (far > .05f) return mn(d, far) * .95f;
  int a = (int)roundf(q.x / C), b = (int)roundf(q.y / C), e = (int)roundf(q.z / C); PUT(C * .6f, 0)
  for (int i = a - 1; i <= a + 1; i++) for (int j = b - 1; j <= b + 1; j++) for (int z = e - 1; z <= e + 1; z++) { if (i < 0 || j < 0 || z < 0 || i >= N || j >= N || z >= NZ || !K[i][j][z]) continue; int t = K[i][j][z];
    PUT(box(q - v3(i * C, j * C, z * C), v3(C * (t == 50 ? .48f : .495f)), t == 50 ? .018f : .0085f), t) }
  return d * .95f;
}
static Mat mat(int m, f3 p) {
  if (m == 100) return matte(FLOOR, .5f);
  if (m == 50) { Mat M = matte(rgb(0xe01528), .22f, .05f); M.em = rgb(0xff2430) * 1.7f; return M; }
  if (m == 60) return steel(rgb(DAY ? 0x5f9cc9 : 0x3a82b8), .08f); if (m >= 20) return steel(m % 3 ? S3 : S2, .22f);
  f2 q = ro(p.xy - AT, TURN); float h = hs((int)floorf(q.x / C + 50.5f), (int)floorf(q.y / C + 50.5f), m);
  if (m == 12) return steel((DAY ? mix(S2, S3, .35f) : S3) * (.80f + .22f * h), .24f);
  static const int L[10] = {0x2a323b, 0x3b4651, 0x5a4a3c, 0x6e7c89, 0x46525e, 0x8593a0, 0x75614c, 0x9aa7b3, 0xaab6c1, 0xb9c4ce}; return matte(rgb(L[(m - 1) % 10]) * (.85f + .35f * h) * (DAY ? 1.5f : 1.9f), .42f, .05f);
}
#elif SCENE == 2 // arara: a feather made of lines of text, and the cursor
struct Bar { float a, b; int tone; float z; }; static std::vector<Bar> R[40]; static const float P = .070f; static const f2 A0 = v2(-1.24f, -.84f), B0 = v2(1.16f, .84f);
static float along(f2 p) { f2 e = B0 - A0; return dot(p - A0, e) / dot(e, e); }
static float off(f2 p) { f2 e = B0 - A0; e /= len(e); f2 q = p - A0; return q.x * e.y - q.y * e.x; } // to the lower right is positive
static bool in(f2 p) {
  float t = along(p), o = off(p); if (t < .17f || t > 1.0f) return false; float s = (t - .17f) / .83f, w = .56f * powf(sinf(3.14159f * powf(s, .62f)), .72f);
  float n = o > 0 ? 1.f : -1.f; for (int k = 0; k < 2; k++) { float at = (n > 0 ? .34f : .44f) + k * .27f; float c = s - at - fabsf(o) * .55f; if (fabsf(c) < .032f * cl((fabsf(o) - .16f) * 5, 0, 1)) return false; }
  return fabsf(o) < w && fabsf(o + .02f * sinf(t * 3)) > .038f;
}
static void init() {
  EYE = v3(.2f, -1.1f, 6.0f); TOP = .5f;
  for (int r = 0; r < 30; r++) { float y = (r - 14.5f) * P, x = -1.75f; uint32_t s = r * 7919u + 11; pcg(s);
    while (x < 1.75f) { if (!in(v2(x, y))) { x += .004f; continue; } float e = x; while (e < 1.75f && in(v2(e, y))) e += .004f;
      while (e - x > .05f) { float w = .07f + .30f * rn(s) * rn(s) + .05f * rn(s); if (e - x - w < .11f) w = e - x; f2 c = v2(x + w / 2, y); float t = along(c); float pick = rn(s);
          int tone = pick < .36f ? 0 : t < .46f ? 3 : t < .70f ? 2 : 1; R[r].push_back({x, x + w, tone * 10 + (int)(rn(s) * 9), .060f + .075f * (1 - cl(fabsf(off(c)) / .5f, 0, 1))}); x += w + .030f; }
      x = e + .004f; } }
}
static float solid(f3 p, int &m) {
  float d = p.z; m = 100; int r = (int)floorf(p.y / P + 15);
  for (int k = r - 1; k <= r + 1; k++) { if (k < 0 || k >= 30) continue; float y = (k - 14.5f) * P; for (auto &b : R[k]) { float c = (b.a + b.b) / 2, h = (b.b - b.a) / 2; if (fabsf(p.x - c) - h > .2f) continue; PUT(slab(box(v2(p.x - c, p.y - y), v2(h, .0265f), .018f), p.z - b.z, .030f, .014f), b.tone) } }
  f2 e = B0 - A0; PUT(cap(p, v3(A0.x - .06f, A0.y - .045f, .10f), v3(A0.x + e.x * .97f, A0.y + e.y * .97f, .15f), .019f), 60)
  PUT(slab(box(p.xy - v2(1.06f, -.5f * P - 7 * P), v2(.120f, .0265f + P / 2), .020f), p.z - .07f, .036f, .014f), 50)
  return d * .85f;
}
static Mat mat(int m, f3 p) {
  if (m == 50) { Mat M = matte(rgb(0xffab1f), .30f); M.em = rgb(0xffa01a) * .35f; return M; }
  if (m == 60) return steel(S3, .20f); if (m == 100) return matte(FLOOR, .5f);
  float h = (m % 10) / 9.f; int t = m / 10; if (t == 0) return steel(mix(S2, S3, h), .26f);
  f3 c = t == 1 ? rgb(0xd62a2c) : t == 2 ? rgb(0xf5a81c) : rgb(0x2a6fd0); return steel(c * (.75f + .4f * h), .25f);
}
#elif SCENE == 3 // tero: each window takes half of the longer side, and one floats
struct Win { f2 c, b; float z; }; static std::vector<Win> W;
static void init() {
  EYE = v3(.6f, -1.9f, 5.4f); TOP = .72f; float x0 = -1.60f, x1 = 1.60f, y0 = -.86f, y1 = .86f; const float g = .020f;
  for (int i = 0; i < 7; i++) { bool wide = x1 - x0 > (y1 - y0) * 1.01f; float a = x0, b = x1, c = y0, e = y1;
    if (i < 6) { if (wide) { float h = (x0 + x1) / 2; if (i % 4 == 0) { b = h; x0 = h; } else { a = h; x1 = h; } } else { float h = (y0 + y1) / 2; if (i % 4 == 1) { c = h; y1 = h; } else { e = h; y0 = h; } } }
    W.push_back({v2((a + b) / 2, (c + e) / 2), v2((b - a) / 2 - g, (e - c) / 2 - g), .05f + .050f * i}); }
}
static float ribs(int i, f2 p) { // 0 to 1: how deep the surface is here
  const float W2 = 6.2831853f; auto c = [](float x) { return .5f - .5f * cosf(x); };
  switch (i) { case 0: return c(len(p - v2(-1.60f, -.86f)) * W2 / .098f); case 1: return c(p.x * W2 / .062f); case 2: return c((p.x + p.y) * W2 / .088f);
    case 3: { float a = c(p.x * W2 / .072f), b = c(p.y * W2 / .072f); return 1 - a * b; } case 4: return c(p.y * W2 / .050f); case 5: return c(len(p - W[5].c) * W2 / .055f); } return 0; }
static float solid(f3 p, int &m) {
  float d = p.z + .02f; m = 100;
  for (int i = 0; i < 7; i++) { float r = mn(.075f, mn(W[i].b.x, W[i].b.y) * .42f), q = box(p.xy - W[i].c, W[i].b, r), e = slab(q, p.z - W[i].z / 2, W[i].z / 2 + .02f, .011f);
    if (e < .03f && i < 6 && p.z > W[i].z) e += .0085f * ribs(i, p.xy) * ss(-.034f, -.052f, q); PUT(e, i) }
  { float q = box(p.xy - v2(-.72f, .0f), v2(.46f, .30f), .070f), e = slab(q, p.z - .43f, .020f, .010f); if (e < .03f && p.z > .43f) e += .010f * (1 - ss(.0035f, .0075f, fabsf(fr((q + .035f) / .030f + .5f) - .5f) * .030f)) * (q > -.140f ? 1 : 0) * ss(-.020f, -.026f, q); PUT(e, 40) }
  return d * .72f;
}
static Mat mat(int m, f3 p) {
  if (m == 100) return matte(FLOOR * .6f, .5f); if (m == 40) return steel(DAY ? S3 : S3 * .92f, .15f);
  if (m == 6) { Mat M = matte(rgb(0x17b39a), .28f); M.em = rgb(0x18c4a6) * .35f; return M; }
  return steel(mix(S1, S3, powf(m / 5.f, 1.2f) * .9f), .26f);
}
#elif SCENE == 4 // surOS: spheres outside the kernel, each on its tethers, and the kernel in six parts
struct Sp { f2 c; float r; int k; }; static const int NS = 9;
static const Sp B[NS] = {{{-1.18f, .42f}, .235f, 0}, {{-.62f, -.62f}, .150f, 1}, {{-.52f, .70f}, .105f, 2}, {{.30f, .74f}, .165f, 3}, {{1.12f, .50f}, .125f, 4}, {{.86f, -.30f}, .215f, 5}, {{.18f, -.74f}, .095f, 6}, {{-1.40f, -.44f}, .100f, 7}, {{1.46f, -.66f}, .140f, 8}};
static void init() { EYE = v3(.2f, -1.5f, 5.8f); TOP = .62f; }
static float solid(f3 p, int &m) {
  float r = len(p.xy), d = p.z; m = 100;
  { float w = 1e9; for (int k = 0; k < 5; k++) { float a = fabsf(r - (.62f + .24f * k)) - .0035f; w = mn(w, a); } d = mx(d, -slab(w, p.z, .010f, .002f)); }
  float a = atan2f(p.y, p.x) + .26f, s = 6.2831853f / 6, k = floorf(a / s); a = a - (k + .5f) * s; int id = ((int)k + 6) % 6;
  { float e = mx(fabsf(r - .300f) - .115f + .02f, (fabsf(a) - s / 2) * r + .012f + .02f) - .02f; PUT(slab(e, p.z - .10f, .10f, .016f), 10 + id) }
  PUT(slab(r - .150f, p.z - .035f, .035f, .010f), 30)
  for (int i = 0; i < NS; i++) { const Sp &b = B[i]; float l = len(b.c); f2 u = b.c / l; float z = b.r * .92f;
    PUT(len(p - v3(b.c.x, b.c.y, z)) - b.r, 40 + b.k) if (i == 7 || i == 8) continue;
    PUT(cap(p, v3(u.x * .40f, u.y * .40f, .10f), v3(b.c.x, b.c.y, z), .0125f), 60) }
  PUT(cap(p, v3(B[7].c.x, B[7].c.y, .092f), v3(B[0].c.x, B[0].c.y, .21f), .0125f), 60) PUT(cap(p, v3(B[8].c.x, B[8].c.y, .125f), v3(B[5].c.x, B[5].c.y, .20f), .0125f), 60)
  return d * .85f;
}
static Mat mat(int m, f3 p) {
  if (m == 100) return matte(FLOOR, .45f); if (m == 60) return steel(S3, .22f);
  if (m == 30) { Mat M = matte(rgb(0x2f7bff), .4f); M.em = rgb(0x3f8cff) * 2.2f; return M; }
  if (m >= 40) { if (m == 45) return steel(rgb(0x3b82f0), .16f); return steel(mix(S2, S3, .3f + .7f * hs(m, 2)), .13f); }
  return steel(mix(S1, S3, .25f + .5f * hs(m, 7)), .28f);
}
#elif SCENE == 5 // hornero: a nest built in courses, with one selection in every line
static const f2 O = v2(.10f, -.98f); static const float P = .172f, R0 = .42f; static const float SEL = 1.13f;
static int cnt(int k) { return (int)roundf(6.2831853f * (R0 + k * P) / .36f); }
static float edge(int k, int j) { int n = cnt(k); int w = ((j % n) + n) % n, c = (int)roundf(SEL * n / 6.2831853f); float e = (j + .62f * (hs(k, w, 4) - .5f)) * 6.2831853f / n; return w == c ? SEL + (j - w) * 6.2831853f / n : e; }
static void init() { EYE = v3(-.3f, -1.5f, 5.6f); TOP = .75f; }
static float solid(f3 p, int &m) {
  f2 q = p.xy - O; float r = len(q), a = atan2f(q.y, q.x), d = p.z; m = 100; if (a < -1.6f) a += 6.2831853f; int c = (int)roundf((r - R0) / P);
  { float w = r - (R0 - P * .5f) + .02f; d = mx(d, -slab(w, p.z, .30f, .02f)); }
  for (int k = c - 1; k <= c + 1; k++) { if (k < 0 || k > 11) continue; float rr = R0 + k * P; int n = cnt(k), j = (int)floorf(a * n / 6.2831853f);
    for (int i = j - 2; i <= j + 1; i++) { float e0 = edge(k, i), e1 = edge(k, i + 1), h = (e1 - e0) / 2 * rr - .011f, x = (a - (e0 + e1) / 2) * r;
      bool sel = fabsf(e1 - SEL) < 1e-4f && k >= 1 && k <= 6; float z = (sel ? .205f : .095f + .050f * hs(k, i, 1)) + .10f * expf(-k * .45f);
      PUT(slab(box(v2(x, r - rr), v2(h, P * .5f - .011f), .040f), p.z - z / 2, z / 2, sel ? .020f : .034f), sel ? 50 : 1 + (int)(hs(k, i, 2) * 8)) } }
  return d * .80f;
}
static Mat mat(int m, f3 p) {
  if (m == 100) return matte(rgb(0x3a2018) * .5f, .8f); if (m == 50) return steel(S3, .20f);
  float g = noise(p.x * 60, p.y * 60) * .5f + noise(p.x * 23, p.y * 23) * .5f; f3 c = mix(rgb(0x9a4a2a), rgb(0xcd7f4e), hs(m, 6)); return matte(c * (.80f + .35f * g), .75f, .03f);
}
#else // wt-nix: a case cut in layers around a plane that isn't there
static const int LAY = 7;
I float sminf(float a, float b, float k) { float h = mx(k - fabsf(a - b), 0) / k; return mn(a, b) - h * h * k * .25f; }
// Half of a wing: from the middle (front a, back b) to the tip (front c, back e), y long. The corners are rounded by r.
static float wing(f2 p, float a, float b, float c, float e, float y, float r) {
  const f2 P[4] = {v2(a, 0), v2(c, y), v2(e, y), v2(b, 0)}; float d = 1e9, sg = 1;
  for (int i = 0; i < 4; i++) { f2 u = P[i], v = P[(i + 1) & 3], g = v - u, w = p - u; if (i < 3) { f2 q = w - g * cl(dot(w, g) / dot(g, g), 0, 1); d = mn(d, dot(q, q)); }
    bool c1 = p.y >= u.y, c2 = p.y < v.y, c3 = g.x * w.y > g.y * w.x; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) sg = -sg; }
  return sg * sqrtf(d) - r;
}
I float cone(f2 p, float x0, float r0, float x1, float r1) { float t = cl((p.x - x0) / (x1 - x0), 0, 1); return len(v2(p.x - mix(x0, x1, t), p.y)) - mix(r0, r1, t); }
static float plane(f2 p) {
  p = ro(p - v2(.0f, .02f), .50f); p.y = fabsf(p.y); float body = sminf(cone(p, .30f, .086f, .68f, .042f), cone(p, .30f, .086f, -.66f, .026f), .04f);
  return sminf(sminf(body, wing(p, .245f, -.075f, .085f, -.005f, .70f, .040f), .07f), wing(p, -.485f, -.625f, -.545f, -.590f, .225f, .030f), .06f);
}
static const float STEP = .082f, RISE = .060f;
static void init() { EYE = v3(.3f, -1.3f, 5.8f); TOP = LAY * RISE + .01f; }
static float solid(f3 p, int &m) {
  float d = p.z + .10f, s = plane(p.xy); m = 50;
  for (int k = 0; k < LAY; k++) { float z = (k + 1) * RISE; PUT(slab(k * STEP * (1 + .05f * k) - s, p.z - (z - .20f), .20f, .010f), k) }
  return d * .92f;
}
static Mat mat(int m, f3 p) {
  if (m == 50) { Mat M = matte(rgb(0xff8a14) * .5f, .5f); M.em = rgb(0xff7608) * (.85f - .45f * ss(0, -.085f, plane(p.xy))); return M; }
  if (m == LAY - 1) return matte(FLOOR, .5f); float t = m / (LAY - 2.f); return steel(mix(S3, S1 * (DAY ? 1.f : .75f), powf(t, .75f)), .25f);
}
#endif

static const f3 LC = v3(-3.7f, 2.9f, 3.5f), LU = v3(.45f, 1.15f, 0), LV = v3(.62f, 0, .82f); static float LE = DAY ? 6.5f : 6.0f; static f3 LN, SKY, KEY, FILL, WARM;
static f3 env(f3 d) { // a dark studio: a wide soft box behind the lamp, and a little cool light from the far side
  float k = dot(d, KEY), f = dot(d, FILL); f3 c = SKY * (.55f + .45f * d.z);
  c += v3(.92f, .97f, 1.05f) * ((DAY ? .95f : .80f) * ss(.42f, 1.0f, k) + .35f * ss(.93f, .985f, k)); c += v3(.42f, .60f, .85f) * (.20f * ss(.35f, .98f, f)); return c;
}
static f3 normal(f3 p) { int m; const float e = .0007f; f3 a = v3(e, -e, -e), b = v3(-e, -e, e), c = v3(-e, e, -e), g = v3(e); return norm(a * solid(p + a, m) + b * solid(p + b, m) + c * solid(p + c, m) + g * solid(p + g, m)); }
static float march(f3 o, f3 d, float most, int &m) {
  float t = 0; if (o.z > TOP) { if (d.z >= 0) return -1; t = (TOP - o.z) / d.z; }
  for (int i = 0; i < 200; i++) { f3 p = o + d * t; if (d.z > 0 && p.z > TOP) return -1; float h = solid(p, m); if (h < .0004f) return t; t += h; if (t > most) return -1; }
  return -1;
}
static void onb(f3 n, f3 &a, f3 &b) { a = norm(fabsf(n.z) < .99f ? cross(n, v3(0, 0, 1)) : cross(n, v3(1, 0, 0))); b = cross(n, a); }
struct Aux { f3 n, c; float z; };
static f3 path(f3 o, f3 d, uint32_t &s, Aux &x) {
  f3 T = v3(1), L = v3(0); bool sharp = true; float area = len(cross(LU, LV)) * 4;
  for (int b = 0; b < 5; b++) {
    int m; float t = march(o, d, 20, m);
    if (b && sharp) { float dn = dot(d, LN), tl = dn != 0 ? dot(LC - o, LN) / dn : -1; if (tl > 0 && (t < 0 || tl < t)) { f3 q = o + d * tl - LC; if (fabsf(dot(q, LU)) < dot(LU, LU) && fabsf(dot(q, LV)) < dot(LV, LV)) { f3 g = T * LE; float k = mx(g.x, mx(g.y, g.z)), c = b > 1 ? 1.2f : 3.2f; L += k > c ? g * (c / k) : g; break; } } }
    if (t < 0) { L += T * env(d); break; }
    f3 p = o + d * t; Mat M = mat(m, p); f3 n = normal(p); if (dot(n, d) > 0) n = -n; L += T * M.em; if (!b) x = {n, M.metal ? M.f0 : M.alb + M.em, p.z};
    float nv = mx(dot(n, -d), .001f), f = powf(1 - nv, 5) * (1 - M.rough * .7f); f3 F = M.f0 + (v3(1) - M.f0) * f; o = p + n * .0018f;
    if (!M.metal) { f3 q = LC + LU * (rn(s) * 2 - 1) + LV * (rn(s) * 2 - 1), l = q - o; float D = len(l); l /= D; float nl = dot(n, l); int k; if (nl > 0 && march(o, l, D - .01f, k) < 0) L += T * M.alb * (v3(1) - F) * (LE * nl * fabsf(dot(LN, l)) * area / (3.14159f * D * D)); }
    float ps = M.metal ? 1 : cl(lum(F) / (lum(F) + lum(M.alb) + .001f), .12f, .88f); f3 A, B; onb(n, A, B); float u = rn(s), v = rn(s) * 6.2831853f;
    if (rn(s) < ps) { float a = M.rough * M.rough, ct = sqrtf((1 - u) / (1 + (a * a - 1) * u)), st = sqrtf(mx(0, 1 - ct * ct)); f3 h = A * (st * cosf(v)) + B * (st * sinf(v)) + n * ct; d = refl(d, h); if (dot(d, n) <= 0) break; T *= F / ps; sharp = true; }
    else { float r = sqrtf(u); d = norm(A * (r * cosf(v)) + B * (r * sinf(v)) + n * sqrtf(1 - u)); T *= M.alb * (v3(1) - F) / (1 - ps); sharp = false; }
    if (b > 1) { float q = cl(mx(T.x, mx(T.y, T.z)), .05f, 1); if (rn(s) > q) break; T /= q; }
  }
  return L;
}
static float film(float x) { x = cl((x * (2.51f * x + .03f)) / (x * (2.43f * x + .59f) + .14f), 0, 1); return x < .0031308f ? 12.92f * x : 1.055f * powf(x, 1 / 2.4f) - .055f; }
int main(int c, char **v) {
  int w = atoi(v[1]), h = atoi(v[2]), spp = atoi(v[3]), nt = atoi(v[4]);
  LN = norm(cross(LU, LV)); KEY = norm(v3(-.60f, .50f, .62f)); FILL = norm(v3(.80f, -.45f, .40f)); AMBER = rgb(0xffa62b);
  if (DAY) { S0 = rgb(0xb3bfca); S1 = rgb(0x8c9cab); S2 = rgb(0x5a6c7d); S3 = rgb(0x33414e); FLOOR = rgb(0xe3e8ed); SKY = v3(.62f, .66f, .71f); }
  else { S0 = rgb(0x20262c); S1 = rgb(0x3a4753); S2 = rgb(0x7f90a0); S3 = rgb(0xcfdae4); FLOOR = rgb(0x1b2026); SKY = v3(.050f, .060f, .072f); }
  init(); std::vector<f3> im(w * h); std::vector<Aux> ax(w * h); std::vector<uint8_t> out(w * h * 3); std::atomic<int> row{0}; std::vector<std::thread> th;
  for (int i = 0; i < nt; i++) th.emplace_back([&] { for (int y; (y = row++) < h;) for (int x = 0; x < w; x++) {
    f3 a = v3(0); Aux A = {v3(0), v3(0), 0}; uint32_t s = (x * 1973u + y * 9277u) | 1u; pcg(s); pcg(s);
    for (int k = 0; k < spp; k++) { Aux g = {v3(0), v3(0), 0}; float X = ((x + rn(s)) / w - .5f) * 2 * w / h, Y = (.5f - (y + rn(s)) / h) * 2; f3 q = path(EYE, norm(v3(X, Y, 0) - EYE), s, g); float e = mx(q.x, mx(q.y, q.z)); if (e > 4) q *= 4 / e; if (e == e) a += q; A.n += g.n; A.c += g.c; A.z += g.z; }
    im[y * w + x] = a / spp; ax[y * w + x] = {A.n / spp, A.c / spp, A.z / spp}; } });
  for (auto &t : th) t.join(); th.clear(); std::vector<f3> to(w * h); const float KN[3] = {.375f, .25f, .0625f}, noisy = 1.5f / sqrtf(spp);
  for (int it = 0; it < 4; it++) { int st = 1 << it; row = 0; float sc = noisy / (1 + .7f * it);
    for (int i = 0; i < nt; i++) th.emplace_back([&] { for (int y; (y = row++) < h;) for (int x = 0; x < w; x++) { int o = y * w + x; f3 sum = v3(0), c = im[o]; float ws = 0, lc = sqrtf(lum(c) + .002f);
      for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { int X = x + i * st, Y = y + j * st; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; int q = Y * w + X; f3 dn = ax[o].n - ax[q].n, dc = ax[o].c - ax[q].c; float dl = (sqrtf(lum(im[q]) + .002f) - lc) / sc, dz = (ax[o].z - ax[q].z) / .03f;
        float k = KN[abs(i)] * KN[abs(j)] * expf(-dot(dn, dn) * 160 - dot(dc, dc) * 400 - dz * dz - dl * dl); sum += im[q] * k; ws += k; } to[o] = sum / ws; } });
    for (auto &t : th) t.join(); th.clear(); im.swap(to); }
  uint32_t s = 7; float e = DAY ? .80f : 1.15f; for (int i = 0; i < w * h; i++) { f3 a = im[i]; float cc[3] = {film(a.x * e), film(a.y * e), film(a.z * e)}; for (int k = 0; k < 3; k++) out[i * 3 + k] = (uint8_t)cl(cc[k] * 255 + rn(s), 0, 255); }
  FILE *f = fopen(v[5], "wb"); fprintf(f, "P6\n%d %d\n255\n", w, h); fwrite(out.data(), 1, out.size(), f); fclose(f);
}

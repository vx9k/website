"use client";

import { useEffect, useRef } from "react";

// The sky over the facade: dark clouds drifting, lit along their edges,
// ordered-dithered into the page's two inks (void and limestone, as in
// globals.css) so it prints like a black-and-white photograph.
//
// Kept cheap: drawn at a third of the CSS pixels and scaled up without
// smoothing (the dither's grain), at most 20 frames a second (clouds move
// slowly), and only while it's on screen, the tab is visible and no dialog
// covers it. A system that asks for reduced motion gets one still sky. It's decoration: hidden
// from assistive technology, gone in forced colours, and without JavaScript
// or WebGL the sky is plain void.
const FRAGMENT = `precision mediump float;
uniform vec2 r; uniform float t;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float b8(vec2 a){return (b2(.25*a)*.0625+b2(.5*a)*.25+b2(a))/1.33;}
void main(){
  vec2 p=gl_FragCoord.xy; vec2 uv=p/r;
  // Stretched sideways: weather banks, wider than it is tall.
  vec2 q=vec2(uv.x*r.x/r.y*1.2,uv.y*3.);
  // Domain warping folds the noise into billows; the drift is slow.
  vec2 w=vec2(fbm(q+vec2(0.,t*.012)),fbm(q+vec2(5.2,1.3)-t*.01));
  float f=fbm(q+1.6*w+vec2(t*.008,0.));
  // Only the densest cloud catches light, and never fully: most of the sky
  // stays void, and the light thins out towards the horizon behind the block.
  float v=clamp((f-.42)*2.6,0.,1.);v=v*v*.7*smoothstep(-.1,.6,uv.y);
  // The floor keeps the faintest light from printing a grey screen of dots.
  float ink=step(b8(p)+.04,v);
  gl_FragColor=vec4(mix(vec3(.067,.067,.063),vec3(.863,.843,.804),ink),1.);
}`;
const VERTEX = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const SCALE = 3;
const FRAME_MS = 50;

export default function Sky() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl", { antialias: false, alpha: false, depth: false, powerPreference: "low-power" });
    if (!canvas || !gl) return;

    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const res = gl.getUniformLocation(program, "r");
    const time = gl.getUniformLocation(program, "t");

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    // Start somewhere in the drift, so the first frame isn't always the same.
    const start = performance.now() - 40000;
    let frame = 0;
    let last = 0;
    let visible = false;

    const draw = (now: number) => {
      const w = Math.max(1, Math.round(canvas.clientWidth / SCALE));
      const h = Math.max(1, Math.round(canvas.clientHeight / SCALE));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(res, w, h);
      gl.uniform1f(time, (now - start) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
    const tick = (now: number) => {
      // A modal dialog's backdrop all but hides the sky: hold it still.
      if (now - last >= FRAME_MS && !document.querySelector("dialog[open]")) {
        last = now;
        draw(now);
      }
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden) return;
      if (still.matches) draw(performance.now());
      else frame = requestAnimationFrame(tick);
    };

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    seen.observe(canvas);
    const sized = new ResizeObserver(update);
    sized.observe(canvas);
    document.addEventListener("visibilitychange", update);
    still.addEventListener("change", update);

    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      sized.disconnect();
      document.removeEventListener("visibilitychange", update);
      still.removeEventListener("change", update);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="sky" />;
}

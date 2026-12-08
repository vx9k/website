"use client";

import { useEffect, useRef } from "react";

// The copier pass behind the monolith: a light bar sweeps down the glass
// every fourteen seconds and leaves streaks and toner grit behind it,
// drawn at half resolution and ordered-dithered into the page's two inks
// (void and limestone, as in globals.css), so it prints like the rest.
//
// It's decoration: hidden from assistive technology, gone in forced
// colours (globals.css), and without JavaScript or WebGL the monolith is
// just void. A system that asks for reduced motion gets one still frame.
// It only runs while the monolith is on screen and the tab is visible.
const FRAGMENT = `precision mediump float;
uniform vec2 r; uniform float t;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float b8(vec2 a){return (b2(.25*a)*.0625+b2(.5*a)*.25+b2(a))/1.33;}
void main(){
  vec2 p=gl_FragCoord.xy; float y=1.-fract(t*.07); float d=p.y/r.y-y; float done=step(0.,d);
  float bar=exp(-abs(d)*60.)*.9;
  float streak=step(.985,h(vec2(p.y,floor(t*.07))))*.6*done;
  float grit=step(.97,h(p+floor(t*6.)))*.5*done;
  // The floor keeps the glow's long tail from lighting the lowest dither step
  // everywhere, which would print a grey screen of dots.
  float ink=step(b8(p)+.03,max(bar,max(streak,grit)));
  gl_FragColor=vec4(mix(vec3(.067,.067,.063),vec3(.863,.843,.804),ink),1.);
}`;
const VERTEX = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

export default function Copier() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl", { antialias: false, alpha: false });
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
    const start = performance.now();
    let frame = 0;
    let visible = false;

    const draw = () => {
      // Half the CSS pixels, scaled up without smoothing: the coarse dots
      // of a copy, at a quarter of the work.
      const w = Math.max(1, Math.round(canvas.clientWidth / 2));
      const h = Math.max(1, Math.round(canvas.clientHeight / 2));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(res, w, h);
      // The still frame catches the bar a third of the way down.
      gl.uniform1f(time, still.matches ? 4.8 : (performance.now() - start) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
    const tick = () => {
      draw();
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden && !still.matches) frame = requestAnimationFrame(tick);
      else draw();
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

  return <canvas ref={ref} aria-hidden className="copier" />;
}

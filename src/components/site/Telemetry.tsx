import type { CSSProperties } from "react";
import { day, github } from "@/app/github";

/** vx's GitHub contribution calendar as a strip of square cells, a week a
 *  column and the newest on the right, each in GitHub's own level for the
 *  day (0 to 4, from seam to bone). Narrow screens show as many weeks as
 *  fit. A few cells blink while motion is on. The caption says in words
 *  what the cells show; scripts/github.mjs refreshes it daily. */
export default function Telemetry() {
  const cal = github.calendar;
  if (!cal) return null;
  return (
    <figure className="telemetry">
      <div className="cells" aria-hidden>
        {cal.weeks.map((week, w) => (
          <div key={w} className="cell-week">
            {week.map((level, d) => {
              const n = w * 7 + d;
              const blink = level > 0 && n % 13 === 5;
              return (
                <span
                  key={d}
                  className={`cell c${level}${blink ? " blink" : ""}`}
                  style={blink ? ({ "--d": `${((n % 11) * 0.37).toFixed(2)}s` } as CSSProperties) : undefined}
                />
              );
            })}
          </div>
        ))}
      </div>
      <figcaption className="meta">
        <strong>{cal.total.toLocaleString("en-US")}</strong> contributions
        <br />
        Year to {day(cal.end)}
      </figcaption>
    </figure>
  );
}

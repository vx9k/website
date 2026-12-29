import { POINTS } from "./scene";
import { SIDES } from "./shading";

/** The triangles of one strand; every strand is the same tube, bent by the vertex shader. */
export function tubeIndices(): Uint16Array<ArrayBuffer> {
	const indices = new Uint16Array((POINTS - 1) * SIDES * 6);
	let i = 0;
	for (let k = 0; k < POINTS - 1; k++)
		for (let side = 0; side < SIDES; side++) {
			const a = k * (SIDES + 1) + side;
			const b = a + SIDES + 1;
			indices.set([a, a + 1, b, a + 1, b + 1, b], i);
			i += 6;
		}
	return indices;
}

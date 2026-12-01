type Bend = { z: number; direction: -1 | 1 };

// Same heading profile as the 3D river. Samples are relative to the boat's
// current heading so a new centreline starts straight after clearing a bend.
const interval = 4;
const origin = 16;
const samples = 55;

export function createChartCourse() {
  const shift = new Float64Array(samples);
  const sine = new Float64Array(samples);
  const cosine = new Float64Array(samples);
  let boatZ = 0, curved = false;

  function heading(z: number, bends: readonly Bend[]) {
    let angle = 0;
    for (const bend of bends) {
      const t = Math.min(1, Math.max(0, (z - bend.z + 60) / 120));
      angle += bend.direction * .94 * t * t * (3 - 2 * t);
    }
    return angle;
  }

  function update(distance: number, bends?: readonly Bend[]) {
    boatZ = distance;
    curved = !!bends?.some(bend => bend.z + 60 >= distance - 64 && bend.z - 60 <= distance + 152);
    if (!curved || !bends) return;
    const atBoat = heading(distance, bends);
    for (let i = 0; i < samples; i++) {
      const angle = heading(distance + (i - origin) * interval, bends) - atBoat;
      sine[i] = Math.sin(angle);
      cosine[i] = Math.cos(angle);
    }
    shift[origin] = 0;
    for (let i = origin + 1; i < samples; i++) {
      shift[i] = shift[i - 1] + (sine[i - 1] + sine[i]) * interval / 2;
    }
    for (let i = origin - 1; i >= 0; i--) {
      shift[i] = shift[i + 1] - (sine[i + 1] + sine[i]) * interval / 2;
    }
  }

  function point(x: number, z: number, width: number, unit: number) {
    if (!curved) return { x: width / 2 + x * unit, z };
    const index = Math.max(0, Math.min(samples - 1, origin + (z - boatZ) / interval));
    const a = Math.min(samples - 2, Math.floor(index)), t = index - a;
    const lateral = shift[a] + (shift[a + 1] - shift[a]) * t;
    const sin = sine[a] + (sine[a + 1] - sine[a]) * t;
    const cos = cosine[a] + (cosine[a + 1] - cosine[a]) * t;
    // Keep the far bank of a tight turn on a narrow chart. Lane widths stay
    // linear around the centreline and are measured along its local normal.
    const margin = width * .30;
    const centre = width / 2 + margin * Math.tanh(lateral * unit / margin);
    return { x: centre + x * cos * unit, z: z - x * sin };
  }

  return { update, point };
}

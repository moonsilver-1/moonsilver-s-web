import { stills } from "./chapters";
import { filmFraming } from "./framing";
import type { mountCinema } from "./cinema-camera";

type Bounds = {left: number; top: number; width: number; height: number};
const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

function photoBounds(index: number, width: number, height: number, zoom: number, panX: number, panY: number): Bounds {
  const src = filmFraming[index];
  const w = Math.max(width, height * 1920 / 817);
  const h = Math.max(height, width * 817 / 1920);
  const x = ((width - w) * src.gravity + w * src.hitX) / width;
  const y = ((height - h) / 2 + h * src.hitY) / height;
  const sizeX = src.hitWidth * w * zoom / width, sizeY = src.hitHeight * h * zoom / height;
  return {left: .5 + (x - .5) * zoom + panX - sizeX / 2, top: .5 + (y - .5) * zoom + panY - sizeY / 2, width: sizeX, height: sizeY};
}

function placeLink(link: HTMLElement, box: Bounds) {
  link.style.left = box.left * 100 + "%";
  link.style.top = box.top * 100 + "%";
  link.style.width = box.width * 100 + "%";
  link.style.height = box.height * 100 + "%";
  link.style.visibility = "visible";
}

// Each destination is a real section with its own native links and photograph.
// Move a single WebGL canvas between them as the reader walks down the page.
export function visitRiverbank(walk: HTMLElement) {
  const places = Array.from(walk.querySelectorAll<HTMLElement>(".river-place"), section => ({
    section, plate: section.querySelector<HTMLElement>(".shore-plate")!,
    surface: section.querySelector<HTMLElement>(".shore-surface")!, link: section.querySelector<HTMLElement>(".shore-object")!,
  }));
  const canvas = document.createElement("canvas");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  let camera: ReturnType<typeof mountCinema> | null = null;
  let request = 0, previous = -1, last = 0, movedAt = 0, alive = true, loading = false, unavailable = false;
  let aimX = 0, aimY = 0, lookX = 0, lookY = 0;
  function schedule() {
    if (alive && !document.hidden && !request) request = requestAnimationFrame(draw);
  }
  function makeCamera() {
    if (loading || camera || unavailable || motion.matches) return;
    loading = true;
    import("./cinema-camera").then(({mountCinema}) => {
      if (!alive || motion.matches) return;
      camera = mountCinema(canvas, stills); schedule();
    }).catch(() => { unavailable = true; }).finally(() => { loading = false; });
  }
  function draw(now: number) {
    request = 0;
    if (document.hidden || !alive) return;
    const rects = places.map(p => p.section.getBoundingClientRect());
    const screen = document.documentElement.clientHeight;
    let active = -1, most = 0;
    for (const [i, r] of rects.entries()) {
      const visible = Math.min(screen, r.bottom) - Math.max(0, r.top);
      if (visible > most) { most = visible; active = i; }
    }
    if (active < 0) { last = 0; return; }
    if (active !== previous) {
      previous = active; aimX = aimY = lookX = lookY = 0; movedAt = now;
      canvas.style.opacity = "0";
      places[active].surface.appendChild(canvas);
    }
    if (!motion.matches) makeCamera();
    const ease = motion.matches ? 1 : 1 - Math.exp(-Math.min(100, now - last) / 95);
    lookX += (aimX - lookX) * ease; lookY += (aimY - lookY) * ease; last = now;
    const arrival = motion.matches ? 0 : clamp((now - movedAt) / 1500);
    let cue: ReturnType<NonNullable<typeof camera>["projectCue"]> = null;
    for (const [i, r] of rects.entries()) {
      if (r.bottom <= 0 || r.top >= screen || !r.width || !r.height) continue;
      const selected = i === active;
      const progress = motion.matches ? 0 : clamp(-r.top / r.height * .75 + (selected ? (1 - (1 - arrival) ** 3) * .15 : 0));
      const x = selected && !motion.matches ? lookX : 0, y = selected && !motion.matches ? lookY : 0;
      const zoom = 1.072 + progress * .035;
      const panX = -x * .02, panY = -y * .016;
      const p = places[i];
      p.plate.style.transform = `translate(${panX * 100}%, ${panY * 100}%) scale(${zoom})`;
      if (selected && camera && !motion.matches) {
        camera.render({chapter: i, progress, lookX:x, lookY:y, dark: document.documentElement.dataset.theme === "dark"});
        cue = camera.projectCue();
        canvas.style.opacity = cue ? "1" : "0";
      }
      placeLink(p.link, (selected && cue?.bounds) || photoBounds(i, r.width, r.height, zoom, panX, panY));
    }
    if (!motion.matches && (arrival < 1 || Math.abs(aimX - lookX) + Math.abs(aimY - lookY) > .002)) schedule();
  }
  function pointer(e: PointerEvent) {
    if (motion.matches || !finePointer.matches || e.pointerType === "touch") return;
    const place = places[previous];
    if (!place) return;
    const r = place.section.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom) { aimX = aimY = 0; }
    else {
      aimX = clamp(((e.clientX - r.left) / r.width - .5) * .85, -.45, .45);
      aimY = clamp(((e.clientY - r.top) / r.height - .5) * -.55, -.3, .3);
    }
    schedule();
  }
  function recenter() { aimX = aimY = 0; schedule(); }
  function preference() {
    if (motion.matches) { camera?.dispose(); camera = null; canvas.style.opacity = "0"; }
    recenter();
  }
  function visibility() {
    if (document.hidden) { cancelAnimationFrame(request); request = 0; last = 0; }
    else schedule();
  }
  const size = new ResizeObserver(schedule);
  places.forEach(p => size.observe(p.section));
  const ready = new MutationObserver(schedule);
  ready.observe(canvas, {attributes: true, attributeFilter: ["data-film-ready"]});
  const theme = new MutationObserver(schedule);
  theme.observe(document.documentElement, {attributes: true, attributeFilter: ["data-theme"]});
  window.addEventListener("scroll", schedule, {passive: true});
  window.addEventListener("resize", schedule);
  window.addEventListener("pageshow", schedule);
  document.addEventListener("visibilitychange", visibility);
  walk.addEventListener("pointermove", pointer, {passive: true});
  walk.addEventListener("pointerleave", recenter);
  motion.addEventListener("change", preference);
  schedule();
  return () => {
    alive = false; cancelAnimationFrame(request);
    window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule);
    window.removeEventListener("pageshow", schedule);
    document.removeEventListener("visibilitychange", visibility);
    walk.removeEventListener("pointermove", pointer); walk.removeEventListener("pointerleave", recenter);
    motion.removeEventListener("change", preference);
    size.disconnect(); theme.disconnect(); ready.disconnect(); camera?.dispose(); canvas.remove();
  };
}

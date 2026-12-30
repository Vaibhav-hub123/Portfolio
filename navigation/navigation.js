const path = document.querySelector("#pulsePath"),
  mask = document.querySelector("#beamMaskPath"),
  pulse = document.querySelector("#energyPulse");
const stops = [...document.querySelectorAll("[data-planet]")];
const length = path.getTotalLength();
let distance = 0,
  frame,
  mode = "travel";
mask.style.strokeDasharray = length;
mask.style.strokeDashoffset = length;
export function highlight(name) {
  const index = stops.findIndex((b) => b.dataset.planet === name);
  stops.forEach((b, i) => b.classList.toggle("active", i === index));
  const end = [310, 500, 686, length][index] || 0,
    start = distance,
    now = performance.now();
  cancelAnimationFrame(frame);
  function move(time) {
    const t = document.documentElement.classList.contains("still")
      ? 1
      : Math.min(1, (time - now) / 580);
    distance = start + (end - start) * (1 - (1 - t) ** 3);
    mask.style.strokeDashoffset = length - distance;
    const point = path.getPointAtLength(distance);
    pulse.setAttribute("cx", point.x);
    pulse.setAttribute("cy", point.y);
    pulse.style.opacity = t < 1 ? 1 : 0;
    if (t < 1) frame = requestAnimationFrame(move);
  }
  frame = requestAnimationFrame(move);
}
export function initNavigator(select) {
  const modes = document.querySelectorAll("[data-mode]");
  modes.forEach((b) => {
    const activate = () => {
      mode = b.dataset.mode;
      modes.forEach((m) => m.setAttribute("aria-pressed", m === b));
    };
    // A touch drag can suppress the next compatibility click on mobile.
    b.onpointerup = (e) => {
      if (
        e.pointerType === "touch" &&
        document.elementFromPoint(e.clientX, e.clientY) === b
      )
        activate();
    };
    b.onclick = activate;
    b.setAttribute("aria-pressed", b.dataset.mode === mode);
  });
  stops.forEach((b) => (b.onclick = () => select(b.dataset.planet, mode)));
}

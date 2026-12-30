const stops = [...document.querySelectorAll("[data-planet]")];
export const chapters = stops.map((el) => el.dataset.planet);
const body = document.body;
export function go(name) {
  if (chapters.includes(name)) location.hash = "journey/" + name;
}

export function markChapter(name) {
  body.dataset.chapter = name;
  for (const stop of stops) {
    if (stop.dataset.planet === name) stop.setAttribute("aria-current", "step");
    else stop.removeAttribute("aria-current");
  }
  document.querySelector("#progress").textContent =
    "0" +
    (chapters.indexOf(name) + 1) +
    " / 04   ·   " +
    (name === "origin" ? "Scroll to explore ↓" : name);
}

export function initJourney() {
  const allowed = (e) =>
    body.classList.contains("guided") &&
    !document.querySelector("dialog[open],#options:not([hidden])") &&
    !e.target.closest("input,select,textarea,[contenteditable],dialog") &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey;
  const step = (dir) =>
    go(chapters[chapters.indexOf(body.dataset.chapter) + dir]);
  const canScroll = (box, dir) =>
    box &&
    (dir < 0
      ? box.scrollTop > 1
      : box.scrollTop + box.clientHeight < box.scrollHeight - 1);

  // Latch a wheel burst, including inertia after a nested scroller hits its edge.
  let last = -Infinity,
    sum = 0,
    locked = false,
    direction;
  window.addEventListener(
    "wheel",
    (e) => {
      if (!allowed(e) || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY)
        return;
      const dir = Math.sign(e.deltaY);
      if (e.timeStamp - last > 200 || dir !== direction) {
        sum = 0;
        locked = false;
      }
      direction = dir;
      last = e.timeStamp;
      if (canScroll(e.target.closest(".chapter,#identity"), dir)) locked = true;
      if (locked) return;
      sum +=
        Math.abs(e.deltaY) *
        (e.deltaMode === 1 ? 16 : e.deltaMode ? innerHeight : 1);
      if (sum >= 36) {
        locked = true;
        step(dir);
      }
    },
    { passive: true },
  );

  let swipe;
  window.addEventListener(
    "touchstart",
    (e) => {
      swipe = null;
      if (!allowed(e) || e.touches.length !== 1) return;
      const box = e.target.closest(".chapter,#identity");
      const { clientX: x, clientY: y } = e.touches[0];
      swipe = { x, y, up: canScroll(box, -1), down: canScroll(box, 1) };
    },
    { passive: true },
  );
  window.addEventListener("touchcancel", () => (swipe = null));
  window.addEventListener(
    "touchend",
    (e) => {
      const start = swipe;
      swipe = null;
      if (!start || !allowed(e)) return;
      const { clientX: x, clientY: y } = e.changedTouches[0];
      const dy = start.y - y;
      if (
        Math.abs(dy) > Math.max(48, Math.abs(x - start.x) * 1.3) &&
        !(dy > 0 ? start.down : start.up)
      )
        step(Math.sign(dy));
    },
    { passive: true },
  );

  window.addEventListener("keydown", (e) => {
    if (
      !allowed(e) ||
      e.defaultPrevented ||
      e.repeat ||
      (e.key === " " && e.target.closest("button,a"))
    )
      return;
    const dir = {
      ArrowDown: 1,
      ArrowRight: 1,
      PageDown: 1,
      ArrowUp: -1,
      ArrowLeft: -1,
      PageUp: -1,
      " ": e.shiftKey ? -1 : 1,
    }[e.key];
    if (!dir && !["Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const box = document.querySelector(
      ".chapter:not([inert]),#identity:not([inert])",
    );
    if (
      dir &&
      !["ArrowLeft", "ArrowRight"].includes(e.key) &&
      canScroll(box, dir)
    )
      box.scrollBy(
        0,
        dir * (e.key.startsWith("Arrow") ? 56 : box.clientHeight * 0.85),
      );
    else if (dir) step(dir);
    else go(e.key === "Home" ? "origin" : "skills");
  });
}

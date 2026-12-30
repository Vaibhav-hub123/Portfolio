import { syncPhotoTheme } from "../../Theme/themeManager.js";
import { mount } from "./registry.js";
const panel = document.querySelector("#infoPanel"),
  header = panel.querySelector(".info-panel-header"),
  body = panel.querySelector(".info-panel-body"),
  close = header.querySelector("button");
const titles = {
  origin: "Origin",
  about: "About",
  projects: "Mission Registry",
  skills: "Skill Atlas",
  contact: "Contact",
};
let controller, done, drag, opener;
function dismiss() {
  const callback = done;
  hideInfoPanel();
  callback?.();
}
close.onclick = dismiss;
panel.oncancel = (e) => {
  e.preventDefault();
  dismiss();
};
panel.onclick = (e) => {
  if (
    e.target === panel &&
    document.elementFromPoint(e.clientX, e.clientY) === panel
  ) {
    const r = panel.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dismiss();
  }
};
function position(x, y) {
  panel.style.margin = "0";
  panel.style.left =
    Math.max(0, Math.min(innerWidth - panel.offsetWidth, x)) + "px";
  panel.style.top =
    Math.max(0, Math.min(innerHeight - panel.offsetHeight, y)) + "px";
}
header.onpointerdown = (e) => {
  if (e.target.closest("button") || e.button || innerWidth < 761) return;
  const r = panel.getBoundingClientRect();
  drag = [e.clientX - r.x, e.clientY - r.y];
  header.setPointerCapture(e.pointerId);
};
header.onpointermove = (e) => {
  if (drag) position(e.clientX - drag[0], e.clientY - drag[1]);
};
header.onlostpointercapture = () => (drag = null);
window.addEventListener("resize", () => {
  panel.removeAttribute("style");
  drag = null;
});
export async function openInfoPanel(name, onClose, project) {
  if (!Object.hasOwn(titles, name)) return;
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;
  done = onClose;
  header.firstElementChild.textContent = titles[name];
  panel
    .querySelectorAll("nav a")
    .forEach((a) =>
      a.setAttribute("aria-current", a.hash === "#" + name ? "page" : "false"),
    );
  if (!panel.open) {
    opener = document.activeElement;
    panel.removeAttribute("style");
    panel.showModal();
  }
  close.focus();
  body.textContent = "Loading " + titles[name] + "…";
  body.setAttribute("aria-busy", "true");
  body.setAttribute("aria-label", titles[name]);
  const own = controller;
  const timeout = setTimeout(() => own.abort(), 12000);
  try {
    const res = await fetch("TAb_UI/panels/" + name + ".html", { signal });
    if (!res.ok) throw Error();
    const html = await res.text();
    if (signal.aborted || controller !== own) return;
    body.innerHTML = html;
    body.scrollTop = 0;
    syncPhotoTheme();
    mount(body, name, project);
  } catch {
    if (controller !== own) return;
    body.innerHTML =
      "<p>This section could not load. Check your connection and try again.</p><button>Retry</button>";
    body.querySelector("button").onclick = () =>
      openInfoPanel(name, onClose, project);
  } finally {
    clearTimeout(timeout);
    if (controller === own) body.removeAttribute("aria-busy");
  }
}
export function hideInfoPanel() {
  controller?.abort();
  controller = null;
  done = null;
  if (panel.open) {
    panel.close();
    opener?.focus?.();
  }
}

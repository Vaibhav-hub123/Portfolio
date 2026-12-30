import { applyTheme } from "../Theme/themeManager.js";
import {
  chapters,
  go,
  initJourney,
  markChapter,
} from "../navigation/journey.js";
import { showChapter } from "../navigation/content.js";
import { initNavigator, highlight } from "../navigation/navigation.js";
import { initRobo, setRoboExpression } from "../robo/robo.js";
import { openInfoPanel, hideInfoPanel } from "../TAb_UI/logic/infoPanel.js";
const $ = (s) => document.querySelector(s),
  body = document.body;
let scene,
  loading,
  unavailable = false,
  request = 0;
let previousControl,
  sceneHash = "",
  activeView;
const guided = () => body.classList.contains("guided");
initJourney();
$("#switchMode").onclick = () => {
  if (guided()) location.hash = "free/" + body.dataset.chapter;
  else go(body.dataset.chapter);
};
const motion = $("#motion"),
  options = $("#options");
motion.checked = matchMedia("(prefers-reduced-motion:reduce)").matches;
motion.onchange = () => {
  document.documentElement.classList.toggle("still", motion.checked);
  setRoboExpression("neutral");
};
motion.onchange();
const hideHelp = initRobo();
const theme = $("#theme");
theme.onchange = () => applyTheme(theme.value);
theme.onchange();
$("#quality").onchange = (e) => scene?.quality(e.target.value);
function settings(show) {
  options.hidden = !show;
  $("#settings").setAttribute("aria-expanded", show);
}
$("#settings").onclick = () => settings(options.hidden);
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#settings,#options")) settings(false);
  if (!e.target.closest("#companion")) hideHelp();
});
function failure(lost) {
  unavailable = lost;
  body.classList.toggle("offline", lost);
  $("#notice").textContent = lost
    ? "3D view unavailable. Use Quick Access to browse."
    : "";
  if (lost && !body.classList.contains("quick")) location.hash = "quick";
}
async function boot() {
  if (!loading)
    loading = import("./script.js")
      .then(({ startScene }) => {
        scene = startScene(failure);
        scene.quality($("#quality").value);
        theme.onchange();
      })
      .catch(() => failure(true));
  await loading;
  return scene;
}
function explore() {
  if (guided()) return;
  body.classList.remove("intro");
  hideHelp();
}
async function select(name, mode = "travel") {
  if (guided() && !unavailable) {
    if (name === body.dataset.chapter) {
      $(".chapter:not([inert]),#identity:not([inert])")?.scrollTo(0, 0);
      return;
    }
    return go(name);
  }
  if (mode === "open" || unavailable) {
    location.hash = name;
    return;
  }
  const id = ++request;
  explore();
  if (!scene) $("#route output").textContent = "Loading orbit…";
  const controller = await boot();
  if (controller && request === id && !body.classList.contains("quick"))
    controller.route(name, mode === "look");
}
initNavigator(select);
window.addEventListener("travel", (e) => select(e.detail));
$("#explore").onclick = () => {
  if (unavailable) location.hash = "quick";
  else if (guided()) go("about");
  else select("origin", "look");
};
$("#marker").onclick = () => select("origin");
$("#universe").addEventListener("pointerdown", (e) => {
  if (e.target.tagName === "CANVAS") explore();
});
$("#universe").addEventListener("wheel", explore);
function reset() {
  if (guided()) return go("origin");
  request++;
  hideInfoPanel();
  body.dataset.chapter = "origin";
  scene?.home();
  hideHelp();
}
$("#home").onclick = () =>
  body.classList.contains("quick") ? closeQuick() : go("origin");
$("#return").onclick = reset;
window.addEventListener(
  "flight",
  ({ detail: { state, name, looking, pending } }) => {
    if (guided()) return;
    if (name) body.dataset.chapter = name;
    const label = {
      idle: looking ? "Viewing" : "Free orbit",
      rotating: "Turning to",
      waiting: "Aligned with",
      travelling: "Flying to",
      focused: "At",
      returning: "Returning",
    }[state];
    $("#route output").textContent = pending
      ? "Next · " + pending
      : label + (name && state !== "returning" ? " · " + name : "");
    highlight(state === "returning" ? null : name);
    setRoboExpression(
      {
        rotating: "curious",
        waiting: "thinking",
        travelling: "shocked",
        focused: "happy",
        returning: "sleepy",
        idle: "neutral",
      }[state],
    );
    const tips = {
      about: "Browse my books and what I’m building.",
      origin: "Open my profile or start with the Mission Registry.",
      projects: "Filter the registry or pick a numbered orbit.",
      skills: "Choose a discipline to see where I’ve used it.",
    };
    $("#tip").textContent =
      tips[name] || "Drag to turn or choose a destination.";
    $("#help strong").textContent = name
      ? "Destination · " + name
      : "Welcome aboard!";
  },
);
function closeQuick() {
  history.replaceState(
    null,
    "",
    location.pathname + location.search + sceneHash,
  );
  route();
  (previousControl?.offsetWidth ? previousControl : $("#home")).focus({
    preventScroll: true,
  });
}
function route() {
  request++;
  const [key, project] = location.hash.slice(1).split("/");
  const section = key === "quick" ? "origin" : key;
  const quick = ["origin", "about", "projects", "skills", "contact"].includes(
    section,
  );
  if (quick && !body.classList.contains("quick")) {
    previousControl = document.activeElement;
    if (!guided() && $("dialog[open]")) scene?.home();
  }
  body.classList.toggle("quick", quick);
  settings(false);
  hideHelp();
  if (quick) {
    scene?.resume();
    openInfoPanel(section, closeQuick, project);
  } else {
    hideInfoPanel();
    sceneHash = location.hash;
    const free = key === "free";
    const name = chapters.includes(project) ? project : "origin";
    const view = (free ? "free/" : "journey/") + name;
    if (!unavailable) {
      if (activeView !== view) {
        activeView = view;
        body.classList.toggle("guided", !free);
        body.classList.toggle("intro", !free && name === "origin");
        markChapter(name);
        if (free) $("[aria-current=step]")?.removeAttribute("aria-current");
        showChapter(free ? null : name);
        highlight(name);
        const label = free ? "Guided Journey" : "Free Exploration";
        $("#switchMode").textContent = label;
        $("#switchMode").setAttribute("aria-label", "Switch to " + label);
        boot().then((controller) => {
          if (activeView === view) controller?.compose(free, name);
        });
      }
      scene?.resume();
    }
    if (unavailable && document.activeElement === body)
      $("#home").focus({ preventScroll: true });
  }
  setRoboExpression("happy");
}
window.addEventListener("hashchange", route);
window.addEventListener("keydown", (e) => {
  if ($("dialog[open]")) return;
  if (e.key === "Escape") {
    if (!options.hidden) settings(false);
    else if (!$("#help").hidden) hideHelp();
    else reset();
  } else if (
    ["a", "d", "ArrowLeft", "ArrowRight"].includes(e.key) &&
    !e.target.closest("select,input") &&
    !e.ctrlKey &&
    !e.metaKey
  )
    explore();
});
route();

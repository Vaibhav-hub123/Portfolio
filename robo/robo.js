const frames = new Map();
const robot = document.querySelector("#robotAssistant"),
  help = document.querySelector("#help"),
  toggle = document.querySelector("#assistant");
let timer,
  current = "happy";
function show(name) {
  if (!frames.has(name)) {
    const img = new Image();
    img.alt = "";
    img.src = "assets/robo/" + name + ".svg";
    img.onerror = () => {
      if (robot.contains(img)) robot.textContent = "?";
    };
    frames.set(name, img);
  }
  robot.replaceChildren(frames.get(name));
}
export function setRoboExpression(name) {
  current = name;
  clearTimeout(timer);
  if (
    !toggle.checked ||
    document.hidden ||
    document.body.classList.contains("quick")
  )
    return;
  show(name);
  if (!document.documentElement.classList.contains("still"))
    timer = setTimeout(() => {
      show(name + "Blink");
      timer = setTimeout(() => setRoboExpression(current), 145);
    }, 4700);
}
export function initRobo() {
  const expand = (value) => {
    help.hidden = !value;
    robot.setAttribute("aria-expanded", value);
  };
  robot.onclick = () => expand(help.hidden);
  toggle.onchange = () => {
    document.querySelector("#companion").hidden = !toggle.checked;
    expand(false);
    setRoboExpression(current);
  };
  document.querySelector("#dismiss").onclick = () => {
    toggle.checked = false;
    toggle.onchange();
  };
  document.addEventListener("visibilitychange", () =>
    setRoboExpression(current),
  );
  setRoboExpression("happy");
  return () => expand(false);
}

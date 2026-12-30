import { projects, disciplines } from "./projects.js";
export function mount(body, name, id) {
  if (name === "projects") registry(body, id);
  if (name === "skills") atlas(body);
}
function registry(body, id) {
  const detail = body.querySelector("#detail"),
    list = body.querySelector("#missions"),
    map = body.querySelector("#orbit"),
    filters = body.querySelector("#filters");
  function select(p, scroll) {
    body
      .querySelectorAll("[data-id]")
      .forEach((el) => el.setAttribute("aria-pressed", el.dataset.id === p.id));
    detail.innerHTML = `
 ${p.image ? `<img src="assets/${p.image}" alt="${p.alt}">` : ""}
 <small>${p.work ? "Featured · " : ""}${p.status}</small><h2>${p.name}</h2>
 <div class="tags">${p.stack.map((t) => "<span>" + t + "</span>").join("")}</div>
 <p>${p.problem}</p>
 ${p.work ? `<h3>My contribution</h3><p>${p.work}</p><h3>Engineering challenge</h3><p>${p.design}</p>` : ""}
 <div class="actions">${p.demo ? `<a class="primary" href="${p.demo}">Live demo ↗</a>` : ""}
 ${p.source !== false ? `<a href="https://github.com/Vaibhav-hub123/${p.id}">Source ↗</a>` : ""}</div>`;
    const img = detail.querySelector("img");
    if (img) img.onerror = () => (img.hidden = true);
    if (scroll) detail.scrollIntoView({ block: "start" });
  }
  function filter(category) {
    for (const el of filters.children)
      el.setAttribute("aria-pressed", el.textContent === category);
    const visible = projects.filter(
      (p) =>
        category === "All" ||
        (category === "Featured" ? p.work : p.category === category),
    );
    list.replaceChildren();
    map.replaceChildren();
    visible.forEach((p, i) => {
      const n = projects.indexOf(p) + 1;
      const angle = (i * 2 * Math.PI) / visible.length - 0.85;
      const button = document.createElement("button");
      button.dataset.id = p.id;
      button.innerHTML = "<em>0" + n + "</em>" + p.name;
      const node = button.cloneNode(false);
      node.textContent = n;
      node.title = p.name;
      node.setAttribute("aria-label", p.name);
      node.style.left = 50 + 40 * Math.cos(angle) + "%";
      node.style.top = 50 + 39 * Math.sin(angle) + "%";
      node.onclick = button.onclick = () => select(p, true);
      list.append(button);
      map.append(node);
    });
    select(visible.find((p) => p.id === id) || visible[0], false);
    id = null;
  }
  for (const category of [
    "All",
    "Featured",
    ...new Set(projects.map((p) => p.category)),
  ]) {
    const el = document.createElement("button");
    el.textContent = category;
    el.onclick = () => filter(category);
    filters.append(el);
  }
  filter("All");
}
function atlas(body) {
  const group = body.querySelector("#disciplines"),
    stack = body.querySelector("#stack");
  disciplines.forEach(([title, ...skills], i) => {
    const button = document.createElement("button");
    button.innerHTML = "<em>0" + (i + 1) + "</em>" + title;
    button.onclick = () => {
      for (const el of group.children)
        el.setAttribute("aria-pressed", el === button);
      const related = projects.filter((p) =>
        skills.some((t) => p.stack.includes(t)),
      );
      stack.innerHTML = `<div class="globe" aria-hidden="true"></div><h3>${title}</h3><p>${skills.join(" · ")}</p>
 ${i === 4 ? "<p>Integrating a model for room advice and image editing.</p>" : ""}
 <div class="actions">${related.map((p) => `<a href="#projects/${p.id}">${p.name} →</a>`).join("")}</div>`;
    };
    group.append(button);
  });
  group.firstChild.click();
}

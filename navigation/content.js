import { projects, disciplines } from "../TAb_UI/logic/projects.js";

const container = document.querySelector("#chapters");
const identity = document.querySelector("#identity");

function card(p) {
  return `<article>
    <a class="cover" href="#projects/${p.id}" aria-label="Details for ${p.name}">
      <img src="assets/${p.image}" alt="${p.alt}">
    </a>
    <div class="cardBody">
      <h3>${p.name}</h3>
      <p>${p.summary}</p>
      <div class="tech">${p.stack.join(" · ")}</div>
      <div class="links">
        <a href="#projects/${p.id}" aria-label="Read about ${p.name}">Details →</a>
        ${p.source !== false ? `<a aria-label="${p.name} on GitHub" href="https://github.com/Vaibhav-hub123/${p.id}">GitHub ↗</a>` : ""}
        ${p.demo ? `<a aria-label="${p.name} live demo" href="${p.demo}">Demo ↗</a>` : ""}
      </div>
    </div>
  </article>`;
}

async function biography(section) {
  const response = await fetch("TAb_UI/panels/about.html");
  if (!response.ok) throw Error();
  const source = new DOMParser().parseFromString(
    await response.text(),
    "text/html",
  );
  section.prepend(
    ...source.querySelectorAll(
      "body > small, body > h2, body > p, .columns section:first-child",
    ),
  );
}

function create(name) {
  const section = document.createElement("section");
  section.className = "chapter";
  section.id = "shot-" + name;
  section.tabIndex = 0;
  section.setAttribute("aria-label", name);
  if (name === "about") {
    section.innerHTML = '<a class="more" href="#about">More about me →</a>';
    biography(section).catch(() =>
      section.insertAdjacentHTML(
        "afterbegin",
        "<h2>About me</h2><p>Computer science student at KIET Group of Institutions. I started with games and now build web apps and 3D interfaces.</p>",
      ),
    );
  } else if (name === "projects") {
    section.innerHTML = `<div class="sectionHeading"><h2>Selected projects<span>.</span></h2>
      <a class="more" href="#projects">All projects →</a></div>
      <div class="featured">${projects
        .filter((p) => p.summary)
        .map(card)
        .join("")}</div>`;
  } else {
    section.innerHTML = `<small>Skills</small><h2>Technical toolkit<span>.</span></h2>
      <dl>${disciplines.map(([title, ...items]) => `<div><dt>${title}</dt><dd>${items.join(" · ")}</dd></div>`).join("")}</dl>
      <a class="more" href="#skills">Explore skills by project →</a>`;
  }
  container.append(section);
  return section;
}

export function showChapter(name) {
  const previous = document.querySelector(".chapter:not([inert])");
  const moveFocus =
    previous?.contains(document.activeElement) ||
    identity.contains(document.activeElement);
  identity.inert = name !== "origin";
  if (previous) previous.inert = true;
  if (name && name !== "origin") {
    const section = document.getElementById("shot-" + name) || create(name);
    section.inert = false;
    section.scrollTop = 0;
  }
  if (moveFocus)
    document
      .querySelector("[aria-current=step]")
      ?.focus({ preventScroll: true });
}

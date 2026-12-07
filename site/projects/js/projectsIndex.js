// Projects index (/projects/): a "top five" shelf and a tile grid of everything else.
//
// - Categories, with their colours, come from /projects/navigation.json.
// - Each category's entries come from its data/items.csv (the same file its own page uses).
// - The top five, in order, come from /projects/top5.txt. See that file for the format.
//
// Every project links to its category page with #<slug>, which opens that
// project's modal there (see openFromHash in loadPreviews.js).

document.addEventListener("DOMContentLoaded", async () => {
  const shelf = document.querySelector("#top-five");
  const grid = document.querySelector("#project-tiles");
  const filters = document.querySelector("#project-filters");
  if (!shelf || !grid || !filters) return;

  try {
    // Start the top-five list downloading alongside everything else.
    const topFiveText = fetchText("/projects/top5.txt");
    const navigation = await fetchJson("/projects/navigation.json");
    const categories = navigation.projects.categories
      .filter((category) => category.href.startsWith("/projects/"))
      .map((category) => ({ ...category, base: category.href.replace(/\/?$/, "/") }));

    const projects = (await Promise.all(categories.map(loadCategory))).flat();
    const picks = parseTopFive(await topFiveText, projects);
    const rest = projects.filter((project) => !picks.includes(project));

    renderShelf(picks);
    renderTiles(rest, categories);
  } catch (error) {
    console.error("Could not build the projects index:", error);
  }

  async function fetchJson(url) {
    return JSON.parse(await fetchText(url));
  }

  async function fetchText(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not load ${url}`);
    return response.text();
  }

  async function loadCategory(category) {
    let rows = [];
    try {
      const csv = await fetchText(`${category.base}data/items.csv`);
      rows = Papa.parse(csv, { header: true, skipEmptyLines: true }).data;
    } catch (error) {
      console.warn(error.message);
    }
    return rows
      .filter((row) => row.header && row.header.trim())
      .map((row) => {
        const { meta, text } = splitDescription(row.description);
        return {
          category,
          title: row.header.trim(),
          year: (row.year || "").trim(),
          image: imageOf(row, category),
          tags: (row.tags || "").split("|").map((tag) => tag.trim()).filter(Boolean),
          meta,
          blurb: excerpt(text),
          url: `${category.base}#${slugify(row.header)}`,
        };
      });
  }

  // top5.txt: "category / Project title" per line, optional "| blurb" at the end.
  function parseTopFive(text, projects) {
    const picks = [];
    text.split(/\r?\n/).forEach((rawLine) => {
      const line = rawLine.trim();
      if (!line || line.startsWith("#") || picks.length >= 5) return;

      const [entry, ...blurbParts] = line.split("|");
      const slash = entry.indexOf("/");
      if (slash < 0) {
        console.warn(`top5.txt: expected "category / title" but got "${line}"`);
        return;
      }
      const folder = entry.slice(0, slash).trim().toLowerCase();
      const title = entry.slice(slash + 1).trim().toLowerCase();
      const project = projects.find((p) =>
        p.category.base.toLowerCase() === `/projects/${folder}/` && p.title.toLowerCase() === title);

      if (!project) {
        console.warn(`top5.txt: no project "${entry.trim()}" was found in that category's items.csv`);
        return;
      }
      if (picks.includes(project)) return;
      const blurb = blurbParts.join("|").trim();
      if (blurb) project.blurb = blurb;
      picks.push(project);
    });
    return picks;
  }

  function imageOf(row, category) {
    const media = (row.mainMedia || "").trim();
    if (!media) return "";
    if ((row.mediaType || "").toLowerCase() === "youtube") {
      return `https://img.youtube.com/vi/${media.split("?")[0]}/hqdefault.jpg`;
    }
    return `${category.base}content/${media}/main.jpg`;
  }

  // Descriptions often open with an <em> line such as "In development · Solo project".
  // Use it as the status line and the rest as the write-up.
  function splitDescription(html) {
    const container = document.createElement("div");
    container.innerHTML = html || "";
    let meta = "";
    const first = Array.from(container.childNodes).find((node) => node.textContent.trim());
    if (first && first.nodeName === "EM") {
      meta = first.textContent.trim();
      first.remove();
    }
    container.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((heading) => heading.remove());
    container.querySelectorAll("br").forEach((lineBreak) => lineBreak.replaceWith(" "));
    return { meta, text: container.textContent.replace(/\s+/g, " ").trim() };
  }

  function excerpt(text, maxLength = 240) {
    if (text.length <= maxLength) return text;
    return `${text.slice(0, text.lastIndexOf(" ", maxLength))}…`;
  }

  function slugify(value) {
    return String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function background(node, image) {
    if (image) node.style.backgroundImage = `url("${image}")`;
  }

  // The shelf: #1 starts open; hovering or focusing another panel opens that
  // one, and leaving the shelf opens #1 again.
  function renderShelf(picks) {
    if (picks.length === 0) {
      shelf.closest("section").hidden = true;
      return;
    }

    const spines = picks.map((project, index) => {
      const spine = el("a", "spine");
      spine.href = project.url;
      spine.style.setProperty("--c", project.category.color || "var(--nav-link-active-color)");
      background(spine, project.image);

      spine.appendChild(el("span", "spine-num", String(index + 1).padStart(2, "0")));
      const text = el("div", "spine-text");
      text.appendChild(el("span", "category-label", withYear(project.category.label, project.year)));
      text.appendChild(el("h3", "", project.title));

      const extra = el("div", "spine-extra");
      if (project.blurb) extra.appendChild(el("p", "", project.blurb));
      if (project.meta) extra.appendChild(el("div", "spine-meta", project.meta));
      if (project.tags.length) extra.appendChild(tagList(project.tags));
      extra.appendChild(el("span", "spine-more", "View project →"));
      text.appendChild(extra);
      spine.appendChild(text);
      shelf.appendChild(spine);
      return spine;
    });

    const open = (target) => spines.forEach((spine) => spine.classList.toggle("open", spine === target));

    // Wait a moment before switching, so sweeping the mouse across the shelf
    // doesn't flick every panel open on the way past.
    let timer;
    const openSoon = (target, delay) => {
      clearTimeout(timer);
      timer = setTimeout(() => open(target), delay);
    };
    spines.forEach((spine) => {
      spine.addEventListener("mouseenter", () => openSoon(spine, 90));
      spine.addEventListener("focus", () => openSoon(spine, 0));
    });
    shelf.addEventListener("mouseleave", () => openSoon(spines[0], 300));
    open(spines[0]);
  }

  // "Software and Web · 2024", or just the category when there's no year.
  function withYear(label, year) {
    return year ? `${label} · ${year}` : label;
  }

  function tagList(tags) {
    const list = el("div", "project-tags");
    tags.forEach((tag) => list.appendChild(el("span", "", tag)));
    return list;
  }

  // Tiles with two filters: category buttons, then the tags used in the
  // selected category (hidden when there are none).
  function renderTiles(projects, categories) {
    if (projects.length === 0) {
      grid.closest("section").hidden = true;
      return;
    }

    let activeCategory = "";
    let activeTag = "";

    const categoryRow = el("div", "filter-categories");
    const tagRow = el("div", "filter-tags");
    filters.append(categoryRow, tagRow);

    const used = categories.filter((category) => projects.some((p) => p.category === category));
    [{ label: "All", base: "" }, ...used].forEach((category) => {
      const button = el("button", "", category.label);
      button.type = "button";
      button.dataset.category = category.base;
      button.style.setProperty("--c", category.color || "var(--nav-link-active-color)");
      button.addEventListener("click", () => {
        activeCategory = category.base;
        activeTag = "";
        update();
      });
      categoryRow.appendChild(button);
    });

    const tiles = projects.map((project) => {
      const tile = el("a", "project-tile");
      tile.href = project.url;
      tile.style.setProperty("--c", project.category.color || "var(--nav-link-active-color)");
      const image = el("div", "project-tile-image");
      background(image, project.image);
      const body = el("div", "project-tile-body");
      body.appendChild(el("span", "project-tile-category", withYear(project.category.label, project.year)));
      body.appendChild(el("h3", "", project.title));
      if (project.tags.length) body.appendChild(tagList(project.tags));
      tile.append(image, body);
      grid.appendChild(tile);
      return { tile, project };
    });

    function update() {
      const inCategory = projects.filter((p) => !activeCategory || p.category.base === activeCategory);
      const tags = [...new Set(inCategory.flatMap((p) => p.tags))].sort();

      categoryRow.querySelectorAll("button").forEach((button) =>
        button.setAttribute("aria-pressed", String(button.dataset.category === activeCategory)));

      tagRow.replaceChildren();
      tagRow.hidden = tags.length === 0;
      ["", ...tags].forEach((tag) => {
        const button = el("button", "", tag || "All tags");
        button.type = "button";
        button.setAttribute("aria-pressed", String(tag === activeTag));
        button.addEventListener("click", () => {
          activeTag = tag;
          update();
        });
        tagRow.appendChild(button);
      });

      tiles.forEach(({ tile, project }) => {
        tile.hidden = !inCategory.includes(project) || (activeTag && !project.tags.includes(activeTag));
      });
    }

    update();
  }
});

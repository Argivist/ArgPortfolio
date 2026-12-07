// Fills the Profile page's Path and Skills lists from plain text files, so they
// can be updated without touching the HTML.
//
//   <div data-list="path"   data-src="data/path.txt"></div>
//   <div data-list="skills" data-src="data/skills.txt"></div>
//
// path.txt:   dates | title | details      (details optional)
// skills.txt: group | item, item, item
// Blank lines and lines starting with # are ignored.

(function () {
  function parse(text) {
    return text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => line.split("|").map((part) => part.trim()));
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // Both lists share the same two-column row: a gold label, then the content.
  function row(label, main, sub) {
    const r = el("div", "row");
    r.appendChild(el("span", "when", label));
    const body = el("div", "role", main);
    if (sub) body.appendChild(el("span", "org", sub));
    r.appendChild(body);
    return r;
  }

  const render = {
    path: ([dates, title, details]) => row(dates, title, details),
    skills: ([group, items]) => row(group, (items || "").split(",").map((s) => s.trim()).join(", ")),
  };

  document.querySelectorAll("[data-list]").forEach(async (container) => {
    const kind = container.dataset.list;
    try {
      const response = await fetch(container.dataset.src);
      if (!response.ok) throw new Error(response.status);
      parse(await response.text()).forEach((parts) => container.appendChild(render[kind](parts)));
    } catch (error) {
      // Opening the page straight from disk (file://) blocks reading the file;
      // it works on the live site and through a local server.
      container.appendChild(el("p", "org", "Could not load " + container.dataset.src + "."));
      console.error("profile-data:", kind, error);
    }
  });
})();

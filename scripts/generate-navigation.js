// const fs = require("fs");
// const path = require("path");

// const root = path.resolve(__dirname, "..", "site");
// const navigation = JSON.parse(fs.readFileSync(path.join(root, "projects", "navigation.json"), "utf8"));

// for (const filePath of findHtmlFiles(root)) {
//   let html = fs.readFileSync(filePath, "utf8");
//   const pagePath = pageUrl(filePath);
//   const primaryMarkup = renderPrimaryNav(pagePath);
//   const projectMarkup = renderProjectNav(pagePath);

//   html = replaceNav(html, "primary-nav", primaryMarkup);
//   html = replaceNav(html, "section-nav", projectMarkup);
//   html = html.replace(/\s*<script src="\/projects\/js\/navItems\.js" defer><\/script>/g, "");
//   fs.writeFileSync(filePath, html);
//   console.log(`Generated navigation in ${path.relative(root, filePath)}`);
// }

// function findHtmlFiles(directory) {
//   const ignored = new Set([".git", ".history", "node_modules"]);
//   const files = [];

//   for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
//     if (entry.isDirectory()) {
//       if (!ignored.has(entry.name)) files.push(...findHtmlFiles(path.join(directory, entry.name)));
//     } else if (entry.isFile() && entry.name.endsWith(".html")) {
//       files.push(path.join(directory, entry.name));
//     }
//   }
//   return files;
// }

// function pageUrl(filePath) {
//   const relative = path.relative(root, filePath).replace(/\\/g, "/");
//   return normalisePath(`/${relative.replace(/index\.html$/, "")}`);
// }

// function replaceNav(html, attribute, content) {
//   const pattern = new RegExp(`(<nav\\b[^>]*\\b${attribute}\\b[^>]*>)[\\s\\S]*?(<\\/nav>)`, "g");
//   return html.replace(pattern, `$1\n${content}\n$2`);
// }

// function renderPrimaryNav(pagePath) {
//   const items = navigation.primaryItems.map((item) => renderLinkItem(item, pagePath));
//   items.push(renderDropdown(navigation.contact));

//   if (pagePath.startsWith("/projects/")) {
//     items.push(renderLinkItem(navigation.projects, pagePath));
//   } else {
//     items.push(renderDropdown({ ...navigation.projects, links: navigation.projects.categories }));
//   }
//   return `  <ul>\n${items.join("\n")}\n  </ul>`;
// }

// function renderProjectNav(pagePath) {
//   if (!pagePath.startsWith("/projects/")) return "";
//   const items = [renderLinkItem({ label: "All Projects", href: navigation.projects.href }, pagePath)];
//   items.push(...navigation.projects.categories.map((item) => renderLinkItem(item, pagePath)));
//   return `  <ul>\n${items.join("\n")}\n  </ul>`;
// }

// function renderLinkItem(item, pagePath) {
//   const active = isInternal(item.href) && normalisePath(item.href) === pagePath ? " active" : "";
//   return `    <li class="nav-content${active}"><a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a></li>`;
// }

// function renderDropdown(item) {
//   const links = item.links
//     .map((child) => `      <li><a href="${escapeHtml(child.href)}">${escapeHtml(child.label)}</a></li>`)
//     .join("\n");
//   return [
//     "    <li class=\"dropdown nav-content\">",
//     `      <a href="${escapeHtml(item.href || "#")}">${escapeHtml(item.label)}</a>`,
//     "      <ul class=\"dropdown-content\">",
//     links,
//     "      </ul>",
//     "    </li>",
//   ].join("\n");
// }

// function isInternal(href) {
//   return href.startsWith("/");
// }

// function normalisePath(pathname) {
//   const value = pathname.replace(/index\.html$/, "").replace(/\/+$/, "");
//   return value || "/";
// }

// function escapeHtml(value) {
//   return String(value)
//     .replace(/&/g, "&amp;")
//     .replace(/</g, "&lt;")
//     .replace(/>/g, "&gt;")
//     .replace(/"/g, "&quot;");
// }


const fs = require("fs");
const path = require("path");

// The served site lives in site/; scripts/ sits beside it.
const root = path.resolve(__dirname, "..", "site");

const navigation = JSON.parse(
  fs.readFileSync(
    path.join(root, "projects", "navigation.json"),
    "utf8"
  )
);

for (const filePath of findHtmlFiles(root)) {
  let html = fs.readFileSync(filePath, "utf8");

  const pagePath = pageUrl(filePath);

  const primaryMarkup = renderPrimaryNav(pagePath);
  const sectionMarkup = renderSectionNav(pagePath);

  html = replaceNav(html, "primary-nav", primaryMarkup);
  html = replaceNav(html, "section-nav", sectionMarkup);
  html = replaceFooter(html, renderFooter());

  // Remove old navigation JS if it exists
  html = html.replace(
    /\s*<script src="\/projects\/js\/navItems\.js" defer><\/script>/g,
    ""
  );

  fs.writeFileSync(filePath, html);

  console.log(
    `Generated navigation in ${path.relative(root, filePath)}`
  );
}


function findHtmlFiles(directory) {
  const ignored = new Set([
    ".git",
    ".history",
    "node_modules",
    "prototype" // local design mock-ups with their own switcher bars
  ]);

  const files = [];

  for (const entry of fs.readdirSync(directory, {
    withFileTypes: true
  })) {
    if (entry.isDirectory()) {
      if (!ignored.has(entry.name)) {
        files.push(
          ...findHtmlFiles(
            path.join(directory, entry.name)
          )
        );
      }
    } else if (
      entry.isFile() &&
      entry.name.endsWith(".html")
    ) {
      files.push(path.join(directory, entry.name));
    }
  }

  return files;
}


function pageUrl(filePath) {
  const relative = path
    .relative(root, filePath)
    .replace(/\\/g, "/");

  return normalisePath(
    `/${relative.replace(/index\.html$/, "")}`
  );
}


function replaceNav(html, className, content) {
  const pattern = new RegExp(
    `(<nav\\b[^>]*\\bclass=["'][^"']*\\b${className}\\b[^"']*["'][^>]*>)[\\s\\S]*?(<\\/nav>)`,
    "g"
  );

  return html.replace(
    pattern,
    `$1\n${content}\n$2`
  );
}


/*
 * FOOTER
 *
 * Fills every <footer class="site-footer"> from navigation.json's "footer"
 * entry, the same way the nav bars are filled. A page without that element
 * gets no footer; templates/project-category/index.html already has one.
 */
function replaceFooter(html, content) {
  if (!content) {
    return html;
  }

  const pattern =
    /(<footer\b[^>]*\bclass=["'][^"']*\bsite-footer\b[^"']*["'][^>]*>)[\s\S]*?(<\/footer>)/g;

  return html.replace(pattern, `$1\n${content}\n      $2`);
}


function renderFooter() {
  const footer = navigation.footer;
  if (!footer) {
    return "";
  }

  const link = (item) =>
    `<a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a>`;

  const main = (footer.links || [])
    .map((item) => `          ${link(item)}`)
    .join("\n");

  const sub = [
    footer.copyright ? `          <small>${escapeHtml(footer.copyright)}</small>` : "",
    ...(footer.subLinks || []).map((item) => `          ${link(item)}`)
  ]
    .filter(Boolean)
    .join("\n");

  return [
    `        <div class="footer-main">`,
    main,
    `        </div>`,
    `        <div class="footer-sub">`,
    sub,
    `        </div>`
  ].join("\n");
}


/*
 * PRIMARY NAVIGATION
 *
 * Always contains:
 * Home
 * Photography
 * Contact dropdown
 *
 * On project pages:
 * Projects becomes a normal link
 *
 * Everywhere else:
 * Projects becomes a dropdown
 */
function renderPrimaryNav(pagePath) {
  const items = navigation.primaryItems.map(
    (item) => renderLinkItem(item, pagePath)
  );

  if (pagePath.startsWith("/projects/")) {
    items.push(
      renderLinkItem(
        navigation.projects,
        pagePath
      )
    );
  } else {
    items.push(
      renderDropdown({
        ...navigation.projects,
        links: navigation.projects.categories
      })
    );
  }

  // Photography, then Contact, always come last.
  if (navigation.photography) {
    items.push(
      renderLinkItem(navigation.photography, pagePath)
    );
  }

  items.push(
    renderDropdown(navigation.contact, pagePath)
  );

  return `
  <ul>
${items.join("\n")}
  </ul>`;
}


/*
 * SECTION NAVIGATION
 *
 * Only generated for project pages.
 */
function renderSectionNav(pagePath) {
  if (!pagePath.startsWith("/projects")) {
    return "";
  }

  const items = [
    renderLinkItem(
      {
        label: "All Projects",
        href: navigation.projects.href
      },
      pagePath
    )
  ];

  items.push(
    ...navigation.projects.categories.map(
      (item) => renderLinkItem(item, pagePath)
    )
  );

  return `
  <ul>
${items.join("\n")}
  </ul>`;
}


function renderLinkItem(item, pagePath) {
  const isActive =
    isInternal(item.href) &&
    normalisePath(item.href) === pagePath;

  const classes = isActive
    ? "nav-content active active-text"
    : "nav-content";

  return `    <li class="${classes}">
      <a href="${escapeHtml(item.href)}">${escapeHtml(item.label)}</a>
    </li>`;
}


function renderDropdown(item, pagePath) {
  const isActive =
    Boolean(item.href) &&
    isInternal(item.href) &&
    normalisePath(item.href) === pagePath;

  const classes = isActive
    ? "dropdown nav-content active active-text"
    : "dropdown nav-content";

  const links = item.links
    .map(
      (child) => `        <li>
          <a href="${escapeHtml(child.href)}">${escapeHtml(child.label)}</a>
        </li>`
    )
    .join("\n");

  return `    <li class="${classes}">
      <a href="${escapeHtml(item.href || "#")}">${escapeHtml(item.label)}</a>
      <ul class="dropdown-content">
${links}
      </ul>
    </li>`;
}


function isInternal(href) {
  return href.startsWith("/");
}


function normalisePath(pathname) {
  const value = pathname
    .replace(/index\.html$/, "")
    .replace(/\/+$/, "");

  return value || "/";
}


function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
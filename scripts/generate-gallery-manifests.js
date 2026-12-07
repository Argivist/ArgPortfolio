const fs = require("fs");
const path = require("path");

// The served site lives in site/; scripts/ sits beside it.
const root = path.resolve(__dirname, "..", "site");
const projectsDirectory = path.join(root, "projects");

// Every project category, plus the research page, which uses the same layout.
const galleryRoots = fs
  .readdirSync(projectsDirectory, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== "js")
  .map((entry) => path.join(projectsDirectory, entry.name));
galleryRoots.push(path.join(root, "research"));

for (const projectPath of galleryRoots) {
  const contentPath = path.join(projectPath, "content");
  const dataPath = path.join(projectPath, "data");
  const galleries = {};

  if (fs.existsSync(contentPath)) {
    for (const folder of fs.readdirSync(contentPath, { withFileTypes: true })) {
      if (!folder.isDirectory()) {
        continue;
      }

      const folderPath = path.join(contentPath, folder.name);
      galleries[folder.name] = fs
        .readdirSync(folderPath, { withFileTypes: true })
        .filter((file) => file.isFile() && !/^main\./i.test(file.name))
        .map((file) => file.name)
        .sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));
    }
  }

  fs.mkdirSync(dataPath, { recursive: true });
  const manifestPath = path.join(dataPath, "galleries.json");
  fs.writeFileSync(manifestPath, `${JSON.stringify(galleries, null, 2)}\n`);
  console.log(`Generated ${path.relative(process.cwd(), manifestPath)}`);
}

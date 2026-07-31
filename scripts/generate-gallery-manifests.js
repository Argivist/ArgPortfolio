const fs = require("fs");
const path = require("path");

const projectsDirectory = path.resolve(__dirname, "..", "projects");
const projectDirectories = fs.readdirSync(projectsDirectory, { withFileTypes: true });

for (const project of projectDirectories) {
  if (!project.isDirectory() || project.name === "js") {
    continue;
  }

  const projectPath = path.join(projectsDirectory, project.name);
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

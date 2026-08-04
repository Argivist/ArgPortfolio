# Projects system

Each direct child folder of `projects/` is a project category. `game/` and `blender/` are examples. They share the gallery loader in `projects/js/loadPreviews.js`, but each category owns its own content, CSV data, theme, and gallery manifest.

## Folder layout

```text
projects/
  js/loadPreviews.js             Shared preview and modal behaviour
  blender/                       One project category
    index.html
    css/theme.css                Category palette and background
    data/items.csv               Project entries
    data/galleries.json          Generated list of additional images
    content/<project-name>/      Main and additional media
  template/                      Copy this to begin a new category
```

Every category has the same stylesheet layout: the shared site files come from
`/css`, and `css/theme.css` inside the category overrides the design tokens it
wants to change. See the root `README.md` for the full stylesheet order.

## Create a category

1. Copy `projects/template` and rename the copy, for example `projects/robotics`.
2. In its `index.html`, update the title, heading, and description. Leave the
   stylesheet links alone; they already point at the right files.
3. Set the category's colours and background image in its `css/theme.css`.
4. Add one row per project to `data/items.csv`.
5. For image projects, place the main image at `content/<project-name>/main.jpg`.
6. Put additional gallery images in the same folder with any filename except `main.*`.
7. Run `npm run generate:galleries` after adding, deleting, or renaming gallery images. Commit the resulting `data/galleries.json` file with the rest of the project.

## `items.csv` columns

| Column | Purpose |
| --- | --- |
| `mainMedia` | Folder name under `content/` for local images/videos, or the YouTube video ID. |
| `header` | Title shown on the project card and modal. |
| `description` | Modal description. HTML is supported. |
| `otherImagesFolder` | Folder under `content/` containing additional images. Leave blank for none. |
| `mediaType` | Leave blank for an image; use `video` or `youtube` when applicable. |
| `format` | Local video extension, such as `mp4`. |
| `customHtml` | Optional relative path to an HTML page to show in the modal instead of the standard media/details layout. |

When `customHtml` is blank, the standard modal is used. When it contains a path, for example `content/interactive-project/index.html`, that page is displayed in an iframe inside the modal.

## Gallery and modal behaviour

`galleries.json` is generated rather than maintained by hand. It prevents the browser from probing for a non-existent "next" image and avoids unnecessary 404 logs.

The main project modal has previous/next controls to move between project entries. Additional images open in a full-size viewer with previous/next controls and keyboard support: Left/Right arrows move between images and Escape closes the viewer.

## Navigation

Navigation is generated as static HTML from `projects/navigation.json`; it does not wait for browser JavaScript or a JSON fetch. Run `npm run generate:nav` after changing navigation data, or run `npm run generate` to update both galleries and navigation. The generator compares each item's URL to the page URL and applies the active style automatically. Do not add `active` classes manually.

To add a category, add an item to `projects.categories` in `navigation.json`:

```json
{ "label": "Robotics", "href": "/projects/robotics/" }
```

It will then appear in the Projects dropdown on non-project pages and in the category navigation on every project page. On project pages, Projects is shown as a normal active link because the category dropdown would be redundant. Custom labels are defined by `label`; folders and URL paths are defined by `href`.

The main navigation's regular pages and contact links are defined in the same file. Vercel serves the site from its domain root, which is why the links begin with `/`.

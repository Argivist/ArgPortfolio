document.addEventListener("DOMContentLoaded", () => {
  const previews = document.querySelector("#previews");

  if (!previews) {
    return;
  }

  const csvPath = previews.dataset.items || "data/items.csv";
  const contentRoot = previews.dataset.contentRoot || "content";
  const galleryManifestPath = previews.dataset.galleryManifest || "data/galleries.json";
  let galleries = {};
  let projects = [];

  Promise.all([
    fetch(csvPath).then((response) => {
      if (!response.ok) {
        throw new Error(`Could not load ${csvPath}`);
      }
      return response.text();
    }),
    fetch(galleryManifestPath).then((response) => {
      if (!response.ok) {
        throw new Error(`Could not load ${galleryManifestPath}`);
      }
      return response.json();
    }),
  ])
    .then(([csvText, galleryManifest]) => {
      galleries = galleryManifest;
      Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
        complete: ({ data }) => {
          projects = data;
          if (projects.length === 0) {
            showEmptyState();
            return;
          }
          projects.forEach(createPreview);
          createTagFilter();
          openFromHash();
        },
        error: (error) => console.error("Error parsing project data:", error),
      });
    })
    .catch((error) => console.error("Error loading project data:", error));

  // A category with no rows in items.csv yet.
  function showEmptyState() {
    const message = document.createElement("p");
    message.classList.add("previews-empty");
    message.textContent = "Projects are on the way. Check back soon.";
    previews.appendChild(message);
  }

  // A link such as /projects/game/#farmvet-working-title opens that project's
  // modal on arrival. The Projects index links to entries this way. The slug
  // is the header in lower case with runs of other characters turned into "-".
  function openFromHash() {
    const target = decodeURIComponent(window.location.hash.slice(1));
    if (!target) return;
    const index = projects.findIndex((row) => slugify(row.header) === target);
    if (index >= 0) openModal(index);
  }

  function slugify(value) {
    return String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  // Optional `tags` column: one or more labels separated by "|", e.g. Web or
  // Software|Web. Blank means no tags.
  function tagsOf(row) {
    return (row.tags || "").split("|").map((tag) => tag.trim()).filter(Boolean);
  }

  // When any entry has tags, show a row of tag buttons above the previews.
  // Picking a tag hides entries without it; "All" shows everything again.
  function createTagFilter() {
    const tags = [...new Set(projects.flatMap(tagsOf))].sort();
    if (tags.length === 0) {
      return;
    }

    const filter = document.createElement("div");
    filter.classList.add("tag-filter");
    filter.setAttribute("role", "group");
    filter.setAttribute("aria-label", "Filter projects by tag");

    const buttons = ["All", ...tags].map((tag) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = tag;
      button.dataset.tag = tag === "All" ? "" : tag;
      button.setAttribute("aria-pressed", String(tag === "All"));
      button.addEventListener("click", () => applyTag(button.dataset.tag));
      filter.appendChild(button);
      return button;
    });

    function applyTag(tag) {
      buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.tag === tag)));
      Array.from(previews.children).forEach((preview) => {
        if (!("tags" in preview.dataset)) return;
        preview.hidden = Boolean(tag) && !preview.dataset.tags.split("|").includes(tag);
      });
    }

    previews.before(filter);
  }

  function createPreview(row, projectIndex) {
    if (previews.dataset.layout === "list") {
      createListPreview(row, projectIndex);
      return;
    }

    const previewBox = document.createElement("div");
    previewBox.classList.add("preview-box");
    previewBox.dataset.tags = tagsOf(row).join("|");
    previewBox.appendChild(createPreviewMedia(row));

    const previewHeader = document.createElement("div");
    previewHeader.classList.add("preview-header");
    previewHeader.textContent = row.header;
    previewBox.appendChild(previewHeader);

    // Optional `year` column: a year, or a word such as Ongoing. Blank shows nothing.
    if (row.year && row.year.trim()) {
      const year = document.createElement("span");
      year.classList.add("preview-year");
      year.textContent = row.year.trim();
      previewBox.appendChild(year);
    }

    if (tagsOf(row).length) {
      const tagList = document.createElement("div");
      tagList.classList.add("preview-tags");
      tagsOf(row).forEach((tag) => {
        const label = document.createElement("span");
        label.textContent = tag;
        tagList.appendChild(label);
      });
      previewBox.appendChild(tagList);
    }

    previewBox.addEventListener("click", () => openModal(projectIndex));
    previews.appendChild(previewBox);
  }

  // List layout (data-layout="list"): one full-width row per entry, with the
  // thumbnail on the left and the title, byline, excerpt and link on the right.
  function createListPreview(row, projectIndex) {
    const item = document.createElement("article");
    item.classList.add("preview-row");
    item.dataset.tags = tagsOf(row).join("|");
    applyAccent(item, row);

    const thumbnail = document.createElement("div");
    thumbnail.classList.add("preview-row-thumbnail");
    thumbnail.appendChild(createPreviewMedia(row));
    item.appendChild(thumbnail);

    const body = document.createElement("div");
    body.classList.add("preview-row-body");

    const title = document.createElement("h2");
    title.classList.add("preview-row-title");
    title.textContent = row.header;
    body.appendChild(title);

    if (row.meta && row.meta.trim()) {
      const meta = document.createElement("p");
      meta.classList.add("preview-row-meta");
      meta.textContent = row.meta.trim();
      body.appendChild(meta);
    }

    const excerpt = document.createElement("p");
    excerpt.classList.add("preview-row-excerpt");
    excerpt.textContent = excerptOf(row.description);
    body.appendChild(excerpt);

    const actions = document.createElement("div");
    actions.classList.add("preview-row-actions");

    const details = document.createElement("button");
    details.type = "button";
    details.classList.add("preview-row-details");
    details.textContent = "Read more";
    actions.appendChild(details);

    if (row.link && row.link.trim()) {
      const link = document.createElement("a");
      link.classList.add("preview-row-link");
      link.href = row.link.trim();
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Full text ↗";
      // Follow the link without also opening the modal.
      link.addEventListener("click", (event) => event.stopPropagation());
      actions.appendChild(link);
    }

    body.appendChild(actions);
    item.appendChild(body);

    item.addEventListener("click", () => openModal(projectIndex));
    previews.appendChild(item);
  }

  // Plain-text opening of a description: headings dropped, trimmed to a word.
  function excerptOf(html, maxLength = 320) {
    const container = document.createElement("div");
    container.innerHTML = html || "";
    container.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((heading) => heading.remove());
    const text = container.textContent.replace(/\s+/g, " ").trim();
    if (text.length <= maxLength) {
      return text;
    }
    return `${text.slice(0, text.lastIndexOf(" ", maxLength))}…`;
  }

  function createPreviewMedia(row) {
    const mediaType = row.mediaType?.toLowerCase();

    // Entries without media (common for research papers) get a themed tile.
    if (!hasMedia(row)) {
      const placeholder = document.createElement("div");
      placeholder.classList.add("preview-placeholder");
      return placeholder;
    }

    if (mediaType === "youtube") {
      const image = document.createElement("img");
      image.classList.add("preview-video");
      image.src = `https://img.youtube.com/vi/${youtubeId(row.mainMedia)}/hqdefault.jpg`;
      image.alt = row.header;
      return image;
    }

    if (mediaType === "video") {
      const video = document.createElement("video");
      video.classList.add("preview-video");
      video.muted = true;
      video.loop = true;
      video.autoplay = true;
      video.playsInline = true;
      // Shown until the clip plays; add a main.jpg next to main.<format>.
      video.poster = `${contentRoot}/${row.mainMedia}/main.jpg`;
      video.appendChild(createSource(row));
      return video;
    }

    const image = document.createElement("img");
    image.classList.add("preview-image");
    image.src = `${contentRoot}/${row.mainMedia}/main.jpg`;
    image.alt = row.header;
    return image;
  }

  function openModal(projectIndex) {
    const row = projects[projectIndex];
    const modal = document.createElement("div");
    modal.classList.add("modal");

    const modalContent = document.createElement("div");
    modalContent.classList.add("modal-content");

    const closeButton = document.createElement("span");
    closeButton.classList.add("close");
    closeButton.innerHTML = "&times;";
    closeButton.addEventListener("click", closeModal);
    modalContent.appendChild(closeButton);

    if (projects.length > 1) {
      const previousButton = document.createElement("button");
      previousButton.classList.add("project-modal-nav", "project-modal-previous");
      previousButton.type = "button";
      previousButton.setAttribute("aria-label", "Previous project");
      previousButton.innerHTML = "&#8249;";
      previousButton.addEventListener("click", () => goToProject(projectIndex - 1));

      const nextButton = document.createElement("button");
      nextButton.classList.add("project-modal-nav", "project-modal-next");
      nextButton.type = "button";
      nextButton.setAttribute("aria-label", "Next project");
      nextButton.innerHTML = "&#8250;";
      nextButton.addEventListener("click", () => goToProject(projectIndex + 1));

      modal.append(previousButton, nextButton);
    }

    // Optional: provide a customHtml column in items.csv to show a complete
    // project-specific HTML page in place of the standard media/details layout.
    if (row.customHtml && row.customHtml.trim()) {
      const customFrame = document.createElement("iframe");
      customFrame.classList.add("custom-project-frame");
      customFrame.src = row.customHtml.trim();
      customFrame.title = row.header;
      modalContent.classList.add("custom-project-modal-content");
      modalContent.appendChild(customFrame);
      modal.appendChild(modalContent);
      modal.addEventListener("click", (event) => {
        if (event.target === modal) {
          closeModal();
        }
      });
      document.body.appendChild(modal);
      modal.style.display = "block";
      return;
    }

    // Article modal (data-modal="article"): a formal, paper-style reading view.
    if (previews.dataset.modal === "article") {
      modalContent.classList.add("modal-article");
      applyAccent(modalContent, row);
      modalContent.appendChild(createArticle(row));
      modal.appendChild(modalContent);
      modal.addEventListener("click", (event) => {
        if (event.target === modal) {
          closeModal();
        }
      });
      document.body.appendChild(modal);
      modal.style.display = "block";
      return;
    }

    if (hasMedia(row)) {
      const mediaContainer = document.createElement("div");
      mediaContainer.classList.add("modal-image-container");
      mediaContainer.appendChild(createModalMedia(row));
      modalContent.appendChild(mediaContainer);
    } else {
      modalContent.classList.add("modal-content-text-only");
    }

    const sidebar = document.createElement("div");
    sidebar.classList.add("modal-sidebar");

    const heading = document.createElement("h2");
    heading.textContent = row.header;
    sidebar.appendChild(heading);

    // Optional `meta` column: a byline such as "2026 · Venue · Co-authors".
    if (row.meta && row.meta.trim()) {
      const meta = document.createElement("p");
      meta.classList.add("modal-meta");
      meta.textContent = row.meta.trim();
      sidebar.appendChild(meta);
    }

    const description = document.createElement("div");
    description.classList.add("modal-description");
    description.innerHTML = `<p>${row.description || ""}</p>`;
    sidebar.appendChild(description);

    // Optional `link` column: the paper, PDF, DOI, or repository.
    if (row.link && row.link.trim()) {
      const link = document.createElement("a");
      link.classList.add("modal-link");
      link.href = row.link.trim();
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Read the full work ↗";
      sidebar.appendChild(link);
    }

    const extraImages = document.createElement("div");
    extraImages.classList.add("extra-images-container");
    loadExtraImages(row.otherImagesFolder, extraImages);
    sidebar.appendChild(extraImages);

    modalContent.appendChild(sidebar);
    modal.appendChild(modalContent);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) {
        closeModal();
      }
    });
    document.body.appendChild(modal);
    modal.style.display = "block";

    function closeModal() {
      modal.remove();
    }

    function goToProject(index) {
      modal.remove();
      openModal((index + projects.length) % projects.length);
    }
  }

  // Title block, cover figure, body text, then the remaining figures.
  function createArticle(row) {
    const article = document.createElement("article");

    const header = document.createElement("header");
    header.classList.add("article-header");

    if (row.classification && row.classification.trim()) {
      const kicker = document.createElement("p");
      kicker.classList.add("article-kicker");
      kicker.textContent = row.classification.trim();
      header.appendChild(kicker);
    }

    const title = document.createElement("h2");
    title.classList.add("article-title");
    title.textContent = row.header;
    header.appendChild(title);

    if (row.meta && row.meta.trim()) {
      const meta = document.createElement("p");
      meta.classList.add("article-meta");
      meta.textContent = row.meta.trim();
      header.appendChild(meta);
    }

    if (row.link && row.link.trim()) {
      const link = document.createElement("a");
      link.classList.add("article-link");
      link.href = row.link.trim();
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Read the full text ↗";
      header.appendChild(link);
    }

    article.appendChild(header);

    if (hasMedia(row)) {
      const cover = document.createElement("figure");
      cover.classList.add("article-cover");
      cover.appendChild(createModalMedia(row));
      article.appendChild(cover);
    }

    const body = document.createElement("div");
    body.classList.add("article-body");
    body.innerHTML = row.description || "";
    article.appendChild(body);

    if (row.otherImagesFolder && (galleries[row.otherImagesFolder] || []).length) {
      const figuresHeading = document.createElement("h3");
      figuresHeading.classList.add("article-figures-heading");
      figuresHeading.textContent = "Figures";
      article.appendChild(figuresHeading);

      const figures = document.createElement("div");
      figures.classList.add("extra-images-container", "article-figures");
      loadExtraImages(row.otherImagesFolder, figures);
      article.appendChild(figures);
    }

    return article;
  }

  function createModalMedia(row) {
    const mediaType = row.mediaType?.toLowerCase();

    if (mediaType === "youtube") {
      const iframe = document.createElement("iframe");
      iframe.classList.add("modal-video");
      iframe.src = `https://www.youtube.com/embed/${youtubeId(row.mainMedia)}?autoplay=1&controls=1&modestbranding=1`;
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      return iframe;
    }

    if (mediaType === "video") {
      const video = document.createElement("video");
      video.classList.add("modal-video");
      video.controls = true;
      video.appendChild(createSource(row));
      return video;
    }

    const image = document.createElement("img");
    image.classList.add("modal-image");
    image.src = `${contentRoot}/${row.mainMedia}/main.jpg`;
    image.alt = row.header;
    return image;
  }

  function createSource(row) {
    const source = document.createElement("source");
    const format = row.format || "mp4";
    source.src = `${contentRoot}/${row.mainMedia}/main.${format}`;
    source.type = `video/${format}`;
    return source;
  }

  function loadExtraImages(folder, container) {
    const imageFiles = galleries[folder] || [];

    imageFiles.forEach((fileName) => {
      const image = new Image();
      image.classList.add("extra-image");
      image.src = `${contentRoot}/${folder}/${fileName}`;
      image.alt = `Additional image: ${fileName}`;
      image.addEventListener("load", () => {
        container.appendChild(image);
        image.addEventListener("click", () => {
          const images = Array.from(container.querySelectorAll(".extra-image"));
          openImageModal(images, images.indexOf(image));
        });
      });
    });
  }

  // Optional `accent` column: a CSS colour for the entry's colour tab,
  // e.g. #e0b860. Blank falls back to the theme accent.
  function applyAccent(element, row) {
    if (row.accent && row.accent.trim()) {
      element.style.setProperty("--entry-accent", row.accent.trim());
    }
  }

  function hasMedia(row) {
    return Boolean(row.mainMedia && row.mainMedia.trim());
  }

  function youtubeId(value) {
    return value.split("?")[0];
  }

  function openImageModal(images, startIndex) {
    const imageModal = document.createElement("div");
    imageModal.classList.add("image-lightbox");

    const closeButton = document.createElement("button");
    closeButton.classList.add("image-lightbox-close");
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Close enlarged image");
    closeButton.innerHTML = "&times;";

    const previousButton = document.createElement("button");
    previousButton.classList.add("image-lightbox-nav", "image-lightbox-previous");
    previousButton.type = "button";
    previousButton.setAttribute("aria-label", "Previous image");
    previousButton.innerHTML = "&#8249;";

    const nextButton = document.createElement("button");
    nextButton.classList.add("image-lightbox-nav", "image-lightbox-next");
    nextButton.type = "button";
    nextButton.setAttribute("aria-label", "Next image");
    nextButton.innerHTML = "&#8250;";

    const image = document.createElement("img");
    let currentIndex = startIndex;

    const showImage = (index) => {
      currentIndex = (index + images.length) % images.length;
      image.src = images[currentIndex].src;
      image.alt = images[currentIndex].alt;
    };

    const closeImageModal = () => {
      document.removeEventListener("keydown", handleKeydown);
      imageModal.remove();
    };
    const handleKeydown = (event) => {
      if (event.key === "Escape") closeImageModal();
      if (event.key === "ArrowLeft" && images.length > 1) showImage(currentIndex - 1);
      if (event.key === "ArrowRight" && images.length > 1) showImage(currentIndex + 1);
    };

    closeButton.addEventListener("click", closeImageModal);
    previousButton.addEventListener("click", () => showImage(currentIndex - 1));
    nextButton.addEventListener("click", () => showImage(currentIndex + 1));
    imageModal.addEventListener("click", (event) => {
      if (event.target === imageModal) {
        closeImageModal();
      }
    });

    previousButton.hidden = images.length < 2;
    nextButton.hidden = images.length < 2;
    showImage(currentIndex);
    imageModal.append(closeButton, previousButton, image, nextButton);
    document.body.appendChild(imageModal);
    document.addEventListener("keydown", handleKeydown);
  }
});

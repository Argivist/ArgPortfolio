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
          projects.forEach(createPreview);
        },
        error: (error) => console.error("Error parsing project data:", error),
      });
    })
    .catch((error) => console.error("Error loading project data:", error));

  function createPreview(row, projectIndex) {
    const previewBox = document.createElement("div");
    previewBox.classList.add("preview-box");
    previewBox.appendChild(createPreviewMedia(row));

    const previewHeader = document.createElement("div");
    previewHeader.classList.add("preview-header");
    previewHeader.textContent = row.header;
    previewBox.appendChild(previewHeader);

    previewBox.addEventListener("click", () => openModal(projectIndex));
    previews.appendChild(previewBox);
  }

  function createPreviewMedia(row) {
    const mediaType = row.mediaType?.toLowerCase();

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

    const mediaContainer = document.createElement("div");
    mediaContainer.classList.add("modal-image-container");
    mediaContainer.appendChild(createModalMedia(row));
    modalContent.appendChild(mediaContainer);

    const sidebar = document.createElement("div");
    sidebar.classList.add("modal-sidebar");

    const heading = document.createElement("h2");
    heading.textContent = row.header;
    sidebar.appendChild(heading);

    const description = document.createElement("div");
    description.classList.add("modal-description");
    description.innerHTML = `<p>${row.description || ""}</p>`;
    sidebar.appendChild(description);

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

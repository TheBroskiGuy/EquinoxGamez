// Game 1 is Geometry Dash pointing to Gamez/gd.html
const games = [
  {
    name: "Geometry Dash",
    image: "https://i.ibb.co/whJH4hsG/Geometry-Dash-Icon.jpg",
    url: "Gamez/gd.html"
  },
  { name: "Game Two", image: "", url: "#game-2" },
  { name: "Game Three", image: "", url: "#game-3" },
  { name: "Game Four", image: "", url: "#game-4" },
  { name: "Game Five", image: "", url: "#game-5" },
  { name: "Game Six", image: "", url: "#game-6" },
  { name: "Game Seven", image: "", url: "#game-7" },
  { name: "Game Eight", image: "", url: "#game-8" },
  { name: "Game Nine", image: "", url: "#game-9" },
  { name: "Game Ten", image: "", url: "#game-10" }
];

// Resolves site root cleanly across custom domains, preview hosts, and subfolders
function getSiteBaseUrl() {
  const path = window.location.pathname;
  const gamezMatch = path.match(/^(.*?\/)Gamez\//i);
  if (gamezMatch) {
    return `${window.location.origin}${gamezMatch[1]}`;
  }
  const folderPath = path.endsWith("/") ? path : path.replace(/[^/]*$/, "");
  return `${window.location.origin}${folderPath}`;
}

function resolveSiteUrl(targetPath) {
  if (!targetPath || targetPath.startsWith("#") || /^https?:\/\//i.test(targetPath)) {
    return targetPath;
  }
  const cleanPath = targetPath.replace(/^\/+/, "");
  return new URL(cleanPath, getSiteBaseUrl()).toString();
}

// Injects the equinox top bar only when explicitly enabled or forced across all pages
function ensureTopBar() {
  const forceTopBarOnAllPages = false;
  const allowTopBar =
    forceTopBarOnAllPages ||
    window.EQUINOX_SHOW_TOPBAR === true ||
    document.body?.hasAttribute("data-show-topbar");

  if (!allowTopBar) return;

  let header = document.querySelector(".topbar");
  const homeUrl = resolveSiteUrl("index.html");

  if (!header) {
    header = document.createElement("header");
    header.className = "topbar";
    header.innerHTML = `
      <div class="topbar-inner">
        <a href="${homeUrl}" class="brand" id="brand-link">
          <img src="https://cdn.jsdelivr.net/gh/TheBroskiGuy/EquinoxGamez@main/equinoxlogo.png" alt="equinox logo">
        </a>

        <nav class="nav-links" aria-label="Main navigation">
          <a href="${homeUrl}#home" class="nav-item" data-view="home">Home</a>

          <div class="nav-dropdown" id="games-dropdown">
            <button type="button" class="nav-item" id="games-btn" aria-expanded="false" aria-controls="games-menu">
              Games
            </button>
            <div class="dropdown-menu" id="games-menu" role="menu"></div>
          </div>

          <a href="${homeUrl}#rankings" class="nav-item" data-view="rankings">Rankings</a>
          <a href="${homeUrl}#about" class="nav-item" data-view="about">About Me</a>
        </nav>
      </div>
    `;

    if (document.body) {
      document.body.prepend(header);
    }
  }

  header.style.order = "-1";
  header.style.flexShrink = "0";
  header.style.width = "100%";
  header.style.zIndex = "100";

  const syncTopBarHeight = () => {
    const height = header.getBoundingClientRect().height || 64;
    document.documentElement.style.setProperty("--topbar-height", `${height}px`);
  };

  syncTopBarHeight();
  window.addEventListener("resize", syncTopBarHeight);

  const logoImg = header.querySelector(".brand img");
  if (logoImg) {
    logoImg.addEventListener("load", syncTopBarHeight);
  }
}

// Resizes a game embed stage to fill available viewport height
function setupGameEmbedViewport() {
  const stage = document.querySelector("[data-game-stage], #game-stage, #gd-area");
  if (!stage) return;

  const rawEmbedUrl = stage.getAttribute("data-embed-url") || stage.getAttribute("data-src") || "";
  const embedUrl = rawEmbedUrl ? resolveSiteUrl(rawEmbedUrl) : "";

  document.documentElement.style.height = "100%";
  document.body.style.height = "100dvh";
  document.body.style.margin = "0";
  document.body.style.overflow = "hidden";
  document.body.style.display = "flex";
  document.body.style.flexDirection = "column";

  stage.style.flex = "1 1 auto";
  stage.style.width = "100%";
  stage.style.minHeight = "0";
  stage.style.position = "relative";
  stage.style.overflow = "hidden";

  let embedEl = stage.querySelector("iframe, embed, object, canvas");

  if (!embedEl && embedUrl) {
    embedEl = document.createElement("iframe");
    embedEl.src = embedUrl;
    embedEl.allowFullscreen = true;
    embedEl.setAttribute("allowfullscreen", "");
    stage.appendChild(embedEl);
  } else if (embedEl && embedUrl && embedEl.tagName === "IFRAME" && !embedEl.src) {
    embedEl.src = embedUrl;
  }

  const fitEmbed = () => {
    const topBar = document.querySelector(".topbar");
    const hasVisibleTopBar = topBar && topBar.getBoundingClientRect().height > 0 && getComputedStyle(topBar).display !== "none";
    const barHeight = hasVisibleTopBar ? topBar.getBoundingClientRect().height : 0;
    const availableHeight = Math.max(0, window.innerHeight - barHeight);

    document.documentElement.style.setProperty("--topbar-height", `${barHeight}px`);
    stage.style.height = `${availableHeight}px`;

    if (embedEl) {
      embedEl.style.width = "100%";
      embedEl.style.height = "100%";
      embedEl.style.maxWidth = "100%";
      embedEl.style.maxHeight = "100%";
      embedEl.style.border = "0";
      embedEl.style.display = "block";
    }
  };

  fitEmbed();
  window.addEventListener("resize", fitEmbed);
  window.addEventListener("load", fitEmbed);
}

// Fallback placeholder image when a game has no image set yet
function makePlaceholderImage(index) {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 400;
  const ctx = canvas.getContext("2d");

  const lightBottom = index % 2 === 1;
  ctx.fillStyle = lightBottom ? "#e8eef2" : "#12262e";
  ctx.fillRect(0, 0, 400, 400);

  return canvas.toDataURL("image/png");
}

// Samples the bottom ~22% of an image and returns "#000000" or "#ffffff"
function getBottomContrastColor(img, tileEl) {
  if (!img || !img.complete || img.naturalWidth === 0) {
    return "#ffffff";
  }

  try {
    const sampleWidth = 64;
    const sampleHeight = 16;
    const canvas = document.createElement("canvas");
    canvas.width = sampleWidth;
    canvas.height = sampleHeight;
    const ctx = canvas.getContext("2d");

    const cropY = Math.max(0, Math.floor(img.naturalHeight * 0.78));
    const cropHeight = Math.max(1, img.naturalHeight - cropY);

    ctx.drawImage(
      img,
      0,
      cropY,
      img.naturalWidth,
      cropHeight,
      0,
      0,
      sampleWidth,
      sampleHeight
    );

    const data = ctx.getImageData(0, 0, sampleWidth, sampleHeight).data;
    let totalLuminance = 0;
    let count = 0;

    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3] / 255;
      if (alpha === 0) continue;

      const r = (data[i] / 255) * alpha;
      const g = (data[i + 1] / 255) * alpha;
      const b = (data[i + 2] / 255) * alpha;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;

      totalLuminance += lum;
      count++;
    }

    if (count === 0) return "#ffffff";

    const avgLuminance = totalLuminance / count;
    if (tileEl) {
      tileEl.style.setProperty("--fallback-scrim", "transparent");
    }
    return avgLuminance > 0.45 ? "#000000" : "#ffffff";
  } catch (err) {
    if (tileEl) {
      tileEl.style.setProperty("--fallback-scrim", "rgba(0, 0, 0, 0.45)");
    }
    return "#ffffff";
  }
}

function initApp() {
  ensureTopBar();
  setupGameEmbedViewport();

  const tileGrid = document.getElementById("tile-grid");
  if (tileGrid) {
    games.forEach((game, idx) => {
      const tile = document.createElement("a");
      tile.className = "game-tile";
      tile.href = resolveSiteUrl(game.url) || "#";

      const img = document.createElement("img");
      img.alt = game.name;
      if (game.image && /^https?:\/\//i.test(game.image)) {
        img.crossOrigin = "anonymous";
      }
      img.src = game.image || makePlaceholderImage(idx);

      const label = document.createElement("span");
      label.className = "game-label";
      label.textContent = game.name;

      const updateContrast = () => {
        const chosenColor = getBottomContrastColor(img, tile);
        tile.style.setProperty("--label-color", chosenColor);
      };

      img.addEventListener("load", updateContrast);
      tile.addEventListener("mouseenter", updateContrast);
      tile.addEventListener("focus", updateContrast);

      if (img.complete) {
        updateContrast();
      }

      tile.appendChild(img);
      tile.appendChild(label);
      tileGrid.appendChild(tile);
    });
  }

  const navItems = document.querySelectorAll(".nav-item[data-view]");
  const views = document.querySelectorAll(".view");
  const gamesDropdown = document.getElementById("games-dropdown");
  const gamesBtn = document.getElementById("games-btn");
  const brandLink = document.getElementById("brand-link");

  function showView(viewName) {
    if (!views.length) return;

    views.forEach((v) => v.classList.remove("active"));
    navItems.forEach((b) => b.classList.remove("active"));

    const targetView = document.getElementById(`view-${viewName}`);
    if (targetView) {
      targetView.classList.add("active");
    }

    const activeBtn = document.querySelector(`.nav-item[data-view="${viewName}"]`);
    if (activeBtn) {
      activeBtn.classList.add("active");
    }
  }

  if (views.length) {
    const initialHash = window.location.hash.replace("#", "");
    if (["home", "rankings", "about"].includes(initialHash)) {
      showView(initialHash);
    }

    navItems.forEach((item) => {
      item.addEventListener("click", (e) => {
        const targetViewName = item.dataset.view;
        const href = item.getAttribute("href") || "";
        const isSamePageLink = !href || href.startsWith("#") || href.endsWith(`index.html#${targetViewName}`);

        if (isSamePageLink && document.getElementById(`view-${targetViewName}`)) {
          e.preventDefault();
          showView(targetViewName);
        }

        if (gamesDropdown && gamesBtn) {
          gamesDropdown.classList.remove("open");
          gamesBtn.setAttribute("aria-expanded", "false");
        }
      });
    });

    if (brandLink) {
      brandLink.addEventListener("click", (e) => {
        const href = brandLink.getAttribute("href") || "";
        if (href.startsWith("#") || href.endsWith("index.html")) {
          e.preventDefault();
          showView("home");
        }
        if (gamesDropdown && gamesBtn) {
          gamesDropdown.classList.remove("open");
          gamesBtn.setAttribute("aria-expanded", "false");
        }
      });
    }
  }

  if (gamesDropdown && gamesBtn) {
    gamesBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = gamesDropdown.classList.toggle("open");
      gamesBtn.setAttribute("aria-expanded", String(isOpen));
    });

    document.addEventListener("click", () => {
      gamesDropdown.classList.remove("open");
      gamesBtn.setAttribute("aria-expanded", "false");
    });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}

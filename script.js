// Add your games here; replace image paths with image URLs or data URLs
const games = [
  { name: "Game One", image: "", url: "#game-1" },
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

const tileGrid = document.getElementById("tile-grid");

games.forEach((game, idx) => {
  const tile = document.createElement("a");
  tile.className = "game-tile";
  tile.href = game.url || "#";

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

// Top bar navigation switching
const navButtons = document.querySelectorAll(".nav-item[data-view]");
const views = document.querySelectorAll(".view");
const gamesDropdown = document.getElementById("games-dropdown");
const gamesBtn = document.getElementById("games-btn");
const brandLink = document.getElementById("brand-link");

function showView(viewName) {
  views.forEach((v) => v.classList.remove("active"));
  navButtons.forEach((b) => b.classList.remove("active"));

  const targetView = document.getElementById(`view-${viewName}`);
  if (targetView) {
    targetView.classList.add("active");
  }

  const activeBtn = document.querySelector(`.nav-item[data-view="${viewName}"]`);
  if (activeBtn) {
    activeBtn.classList.add("active");
  }
}

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    gamesDropdown.classList.remove("open");
    gamesBtn.setAttribute("aria-expanded", "false");
    showView(btn.dataset.view);
  });
});

brandLink.addEventListener("click", (e) => {
  e.preventDefault();
  gamesDropdown.classList.remove("open");
  gamesBtn.setAttribute("aria-expanded", "false");
  showView("home");
});

// Empty Games dropdown toggle
gamesBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  const isOpen = gamesDropdown.classList.toggle("open");
  gamesBtn.setAttribute("aria-expanded", String(isOpen));
});

document.addEventListener("click", () => {
  gamesDropdown.classList.remove("open");
  gamesBtn.setAttribute("aria-expanded", "false");
});

/* =========================================================
   PROJECT BRIDGE — TRUE 3D CAMERA TUNNEL CONTROLLER
   ========================================================= */

let currentStage = 1;
const totalStages = 11;
const spacingZ = 2200; // Distance between cards along the Z tunnel
let isTransitioning = false;

const stageCounter = document.getElementById("stageCounter");
const worldCorridor = document.getElementById("worldCorridor");
const parallaxLayers = document.querySelectorAll(".parallax-layer");

const sessionData = {
  role: "Student",
  verdict: null,
  timestamp: null
};

// Initialize 3D positions of all cards along the Z tunnel
function initTunnel() {
  const cards = document.querySelectorAll(".card-3d");
  cards.forEach((card, index) => {
    const zPos = -index * spacingZ;
    card.style.transform = `translateZ(${zPos}px)`;
  });
  updateCamera();
}

function moveCamera(direction) {
  if (isTransitioning) return;
  const target = currentStage + direction;
  if (target < 1 || target > totalStages || target === currentStage) return;

  isTransitioning = true;
  currentStage = target;
  stageCounter.textContent = `${String(currentStage).padStart(2, '0')} / ${totalStages}`;

  updateCamera();

  setTimeout(() => {
    isTransitioning = false;
  }, 1300);
}

function updateCamera() {
  // Calculate camera translation along Z-axis
  const cameraZ = (currentStage - 1) * spacingZ;
  worldCorridor.style.transform = `translateZ(${cameraZ}px)`;

  // Update active status on cards
  document.querySelectorAll(".card-3d").forEach((card, index) => {
    if (index + 1 === currentStage) {
      card.classList.add("active");
    } else {
      card.classList.remove("active");
    }
  });

  // Parallax shift for atmosphere layers based on depth
  parallaxLayers.forEach(layer => {
    const depth = parseFloat(layer.getAttribute("data-depth"));
    const layerZ = cameraZ * depth;
    layer.style.transform = `translateZ(${layerZ}px) scale(${1 + (currentStage - 1) * 0.05})`;
  });
}

/* Theme Toggle */
document.getElementById("themeToggle").addEventListener("click", () => {
  const html = document.documentElement;
  const isNight = html.getAttribute("data-theme") === "night";
  if (isNight) {
    html.setAttribute("data-theme", "day");
    document.getElementById("themeIcon").textContent = "☀️";
    document.getElementById("themeLabel").textContent = "Day Atmosphere";
  } else {
    html.setAttribute("data-theme", "night");
    document.getElementById("themeIcon").textContent = "🌙";
    document.getElementById("themeLabel").textContent = "Night Forest";
  }
});

/* Role Selector & Verdict */
document.querySelectorAll("#roleGroup .pill").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#roleGroup .pill").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    sessionData.role = btn.getAttribute("data-role");
  });
});

function recordVerdict(isTrusted) {
  sessionData.verdict = isTrusted ? "Trusted" : "Reservations";
  sessionData.timestamp = new Date().toISOString();

  const receipt = document.getElementById("verdictReceipt");
  if (receipt) {
    receipt.textContent = `Logged: ${sessionData.verdict} as ${sessionData.role} — Thank you!`;
  }

  const logs = JSON.parse(localStorage.getItem("bridge_gic_logs") || "[]");
  logs.push({ ...sessionData });
  localStorage.setItem("bridge_gic_logs", JSON.stringify(logs));

  moveCamera(1);
}

function resetJourney() {
  currentStage = 1;
  updateCamera();
}

// Initialize tunnel on load
window.addEventListener("DOMContentLoaded", () => {
  initTunnel();
});

// Block manual scrolling to preserve immersive camera control
window.addEventListener("wheel", e => e.preventDefault(), { passive: false });

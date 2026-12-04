/* =========================================================
   PROJECT BRIDGE — 3D CINEMATIC JOURNEY CONTROLLER
   ========================================================= */

let currentStage = 1;
const totalStages = 11;

const surveyData = {
  role: "Student",
  trustDecision: null,
  timestamp: null
};

// DOM References
const cards = document.querySelectorAll(".cinematic-card");
const stepIndicator = document.getElementById("stepIndicator");
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const themeLabel = document.getElementById("themeLabel");
const farLayers = document.querySelectorAll(".layer-far");
const midLayers = document.querySelectorAll(".layer-mid");
const nearLayers = document.querySelectorAll(".layer-near");

/* ---------------------------------------------------------
   1. CINEMATIC 3D NAVIGATION & PARALLAX MOVEMENT
   --------------------------------------------------------- */
function goToStage(target) {
  if (target < 1 || target > totalStages) return;

  const currentEl = document.querySelector(`.cinematic-card[data-stage="${currentStage}"]`);
  const nextEl = document.querySelector(`.cinematic-card[data-stage="${target}"]`);
  if (!nextEl) return;

  // Animate outgoing card into depth
  if (currentEl) {
    currentEl.classList.remove("active");
    if (target > currentStage) {
      currentEl.classList.add("exit-back");
      setTimeout(() => currentEl.classList.remove("exit-back"), 5000);
    }
  }

  // Bring in incoming card smoothly from 3D space
  nextEl.classList.add("active");
  currentStage = target;

  // Update HUD
  stepIndicator.textContent = `Stage ${target} of ${totalStages}`;

  // Update 3D parallax depth scaling
  updateParallaxDepth(target);
}

function nextStage() {
  goToStage(currentStage + 1);
}

function prevStage() {
  goToStage(currentStage - 1);
}

function updateParallaxDepth(stage) {
  const progress = (stage - 1) / (totalStages - 1);
  const farScale = 1 + progress * 0.15;
  const midScale = 1 + progress * 0.35;
  const nearScale = 1 + progress * 0.6;

  farLayers.forEach(img => img.style.transform = `translateX(-50%) scale(${farScale.toFixed(3)})`);
  midLayers.forEach(img => img.style.transform = `translateX(-50%) scale(${midScale.toFixed(3)})`);
  nearLayers.forEach(img => {
    img.style.transform = `translateX(-50%) scale(${nearScale.toFixed(3)})`;
    img.style.opacity = stage >= 10 ? "0.3" : "1"; // Clear trees slightly near final stages
  });
}

/* ---------------------------------------------------------
   2. DAY / NIGHT ATMOSPHERE SWITCHER
   --------------------------------------------------------- */
themeToggle.addEventListener("click", () => {
  const html = document.documentElement;
  const isNight = html.getAttribute("data-theme") === "night";

  if (isNight) {
    html.setAttribute("data-theme", "day");
    themeIcon.textContent = "☀️";
    themeLabel.textContent = "Day Sky";
  } else {
    html.setAttribute("data-theme", "night");
    themeIcon.textContent = "🌙";
    themeLabel.textContent = "Night Forest";
  }
});

/* ---------------------------------------------------------
   3. AUDIENCE ROLE & TRUST DATA RECORDING
   --------------------------------------------------------- */
document.querySelectorAll("#rolePills .pill").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#rolePills .pill").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    surveyData.role = btn.getAttribute("data-role");
  });
});

function recordTrust(trusted) {
  surveyData.trustDecision = trusted ? "Yes" : "Reservations";
  surveyData.timestamp = new Date().toISOString();

  const receipt = document.getElementById("voteReceipt");
  if (receipt) {
    receipt.textContent = `Recorded: ${surveyData.trustDecision} (${surveyData.role}) — Thank you!`;
  }

  // Save locally
  const existing = JSON.parse(localStorage.getItem("bridge_gic_data") || "[]");
  existing.push({ ...surveyData });
  localStorage.setItem("bridge_gic_data", JSON.stringify(existing));

  nextStage();
}

function restartJourney() {
  goToStage(1);
}

// Strictly prevent manual scrolling
window.addEventListener("wheel", e => e.preventDefault(), { passive: false });

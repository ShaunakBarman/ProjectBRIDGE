/* =========================================================
   PROJECT BRIDGE — REVERSED 3D CINEMATIC CONTROLLER
   ========================================================= */

let currentStage = 1;
const totalStages = 11;
let isAnimating = false;

const surveyData = {
  role: "Student",
  trustDecision: null,
  timestamp: null
};

// DOM References
const stepIndicator = document.getElementById("stepIndicator");
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const themeLabel = document.getElementById("themeLabel");
const farLayers = document.querySelectorAll(".layer-far");
const midLayers = document.querySelectorAll(".layer-mid");
const nearLayers = document.querySelectorAll(".layer-near");

function goToStage(target) {
  if (isAnimating || target < 1 || target > totalStages || target === currentStage) return;
  isAnimating = true;

  const currentEl = document.querySelector(`.cinematic-card[data-stage="${currentStage}"]`);
  const nextEl = document.querySelector(`.cinematic-card[data-stage="${target}"]`);
  if (!nextEl) {
    isAnimating = false;
    return;
  }

  // 1. Current card moves AWAY into depth (shrinks, rotates, exits backwards)
  if (currentEl) {
    currentEl.classList.remove("active");
    currentEl.classList.add("exit-away");
  }

  // 2. Next card rushes FORWARD from viewer (flying through the screen)
  nextEl.classList.add("active");
  currentStage = target;

  stepIndicator.textContent = `Stage ${target} of ${totalStages}`;
  updateParallaxDepth(target);

  // Clean up exit class after transition completes
  setTimeout(() => {
    if (currentEl) currentEl.classList.remove("exit-away");
    isAnimating = false;
  }, 1100);
}

function nextStage() {
  goToStage(currentStage + 1);
}

function prevStage() {
  goToStage(currentStage - 1);
}

function updateParallaxDepth(stage) {
  const progress = (stage - 1) / (totalStages - 1);
  const farScale = 1 + progress * 0.18;
  const midScale = 1 + progress * 0.4;
  const nearScale = 1 + progress * 0.65;

  farLayers.forEach(img => img.style.transform = `translateX(-50%) scale(${farScale.toFixed(3)})`);
  midLayers.forEach(img => img.style.transform = `translateX(-50%) scale(${midScale.toFixed(3)})`);
  nearLayers.forEach(img => {
    img.style.transform = `translateX(-50%) scale(${nearScale.toFixed(3)})`;
    img.style.opacity = stage >= 10 ? "0.25" : "1";
  });
}

/* Theme Toggle */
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

/* Role & Trust Tracking */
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

  const existing = JSON.parse(localStorage.getItem("bridge_gic_data") || "[]");
  existing.push({ ...surveyData });
  localStorage.setItem("bridge_gic_data", JSON.stringify(existing));

  nextStage();
}

function restartJourney() {
  goToStage(1);
}

// Block manual scrolling
window.addEventListener("wheel", e => e.preventDefault(), { passive: false });

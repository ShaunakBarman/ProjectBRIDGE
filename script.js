/* =========================================================
   PROJECT BRIDGE — 3D CAMERA & DEPTH CONTROLLER
   ========================================================= */

let currentIdx = 1;
const totalSlides = 11;
let isLocked = false;

const stageCounter = document.getElementById("stageCounter");
const worldContainer = document.getElementById("worldContainer");
const depthEnv = document.getElementById("depthEnvironment");

const sessionData = {
  role: "Student",
  verdict: null,
  timestamp: null
};

function advanceSlide(direction) {
  if (isLocked) return;
  const target = currentIdx + direction;
  if (target < 1 || target > totalSlides || target === currentIdx) return;
  
  isLocked = true;

  const currentCard = document.querySelector(`.card-3d[data-index="${currentIdx}"]`);
  const nextCard = document.querySelector(`.card-3d[data-index="${target}"]`);
  
  if (!nextCard) {
    isLocked = false;
    return;
  }

  // Set 3D depth direction for exit
  if (direction > 0) {
    currentCard.classList.remove("active");
    currentCard.classList.add("exit-back"); // Moves deep into the background away from viewer
  } else {
    currentCard.classList.remove("active");
    currentCard.classList.add("exit-front"); // Flies past the viewer forward
  }

  nextCard.classList.add("active");
  currentIdx = target;

  stageCounter.textContent = `${String(currentIdx).padStart(2, '0')} / ${totalSlides}`;
  updateEnvironmentDepth(currentIdx);

  setTimeout(() => {
    currentCard.classList.remove("exit-back", "exit-front");
    isLocked = false;
  }, 1200);
}

function updateEnvironmentDepth(idx) {
  const depthFactor = (idx - 1) / (totalSlides - 1);
  depthEnv.style.transform = `translateZ(${depthFactor * -400}px) scale(${1 + depthFactor * 0.3})`;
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

  advanceSlide(1);
}

function resetJourney() {
  location.reload();
}

// Prevent default scrolling to ensure pure 3D cinematic camera flow
window.addEventListener("wheel", e => e.preventDefault(), { passive: false });

/* =========================================================
   PROJECT BRIDGE — 3D WIND-TWIST CONTROLLER
   ========================================================= */

let currentCardIdx = 1;
const totalCards = 11;
let isAnimating = false;

const stageCounter = document.getElementById("stageCounter");
const windEnvironment = document.getElementById("windEnvironment");

const sessionData = {
  role: "Student",
  verdict: null,
  timestamp: null
};

function twistToCard(direction) {
  if (isAnimating) return;
  const targetIdx = currentCardIdx + direction;
  if (targetIdx < 1 || targetIdx > totalCards || targetIdx === currentCardIdx) return;

  isAnimating = true;

  const currentEl = document.querySelector(`.card-3d[data-index="${currentCardIdx}"]`);
  const nextEl = document.querySelector(`.card-3d[data-index="${targetIdx}"]`);

  if (!nextEl) {
    isAnimating = false;
    return;
  }

  // Current card twists and exits (forward if going back, backward if going next)
  currentEl.classList.remove("active");
  if (direction > 0) {
    currentEl.classList.add("exit-wind-backward"); // Recedes into depth twisting
  } else {
    currentEl.classList.add("exit-wind-forward");  // Flies forward past camera
  }

  // Next card surges in from deep 3D space
  nextEl.classList.add("active");
  currentCardIdx = targetIdx;

  stageCounter.textContent = `${String(currentCardIdx).padStart(2, '0')} / ${totalCards}`;
  updateWindParallax(currentCardIdx);

  setTimeout(() => {
    currentEl.classList.remove("exit-wind-forward", "exit-wind-backward");
    isAnimating = false;
  }, 1250);
}

function updateWindParallax(idx) {
  const factor = (idx - 1) / (totalCards - 1);
  windEnvironment.style.transform = `translateZ(${factor * -350}px) scale(${1 + factor * 0.25}) rotateZ(${factor * 5}deg)`;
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

  twistToCard(1);
}

function resetJourney() {
  location.reload();
}

// Block manual scrolling to lock the 3D cinematic camera
window.addEventListener("wheel", e => e.preventDefault(), { passive: false });

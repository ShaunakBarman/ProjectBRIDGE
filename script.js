/* =========================================================
   PROJECT BRIDGE — RANDOMIZED 3D EXIT ENGINE
   ========================================================= */

let currentSlideIdx = 1;
const totalSlideCount = 11;
let isBusy = false;

const stageCounter = document.getElementById("stageCounter");
const forestAtmosphere = document.getElementById("forestAtmosphere");

const sessionData = {
  role: "Student",
  verdict: null,
  timestamp: null
};

function triggerSlideTransition(direction) {
  if (isBusy) return;
  const targetIdx = currentSlideIdx + direction;
  if (targetIdx < 1 || targetIdx > totalSlideCount || targetIdx === currentSlideIdx) return;

  isBusy = true;

  const currentCard = document.querySelector(`.card-3d[data-index="${currentSlideIdx}"]`);
  const nextCard = document.querySelector(`.card-3d[data-index="${targetIdx}"]`);

  if (!nextCard) {
    isBusy = false;
    return;
  }

  // RANDOMIZED LEFT OR RIGHT 3D EXIT FOR CURRENT CARD
  const randomDirection = Math.random() < 0.5 ? -1 : 1;
  const exitX = randomDirection * 140; // percentage vw off screen
  const exitRotY = randomDirection * 45;
  const exitRotZ = randomDirection * 20;

  currentCard.classList.remove("active");
  currentCard.style.transform = `translateX(${exitX}vw) translateZ(-800px) rotateY(${exitRotY}deg) rotateZ(${exitRotZ}deg) scale(0.5)`;
  currentCard.style.opacity = "0";
  currentCard.style.filter = "blur(16px)";

  // Next card surges in from 3D depth smoothly
  nextCard.style.transform = "translateZ(0px) scale(1) rotateX(0deg) rotateY(0deg) rotateZ(0deg) translateX(0px)";
  nextCard.style.opacity = "1";
  nextCard.style.filter = "blur(0px)";
  nextCard.classList.add("active");

  currentSlideIdx = targetIdx;
  stageCounter.textContent = `${String(currentSlideIdx).padStart(2, '0')} / ${totalSlideCount}`;
  updateForestParallax(currentSlideIdx);

  setTimeout(() => {
    // Reset current card styles after transition finishes so it's clean for next time
    currentCard.style.transform = "";
    currentCard.style.opacity = "";
    currentCard.style.filter = "";
    isBusy = false;
  }, 1600); // Matches the 1.6s CSS transition
}

function updateForestParallax(idx) {
  const factor = (idx - 1) / (totalSlideCount - 1);
  const layers = document.querySelectorAll(".forest-layer");
  layers.forEach(layer => {
    const depth = parseFloat(layer.getAttribute("data-depth"));
    layer.style.transform = `translateZ(${factor * depth * -500}px) scale(${1 + factor * 0.2}) translateXi`;
  });
}

/* Theme Toggle */
document.getElementById("themeToggle").addEventListener("click", () => {
  const html = document.documentElement;
  const isNight = html.getAttribute("data-theme") === "night";
  if (isNight) {
    html.setAttribute("data-theme", "day");
    document.getElementById("themeIcon").textContent = "☀️";
    document.getElementById("themeLabel").textContent = "Day Sky";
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

  triggerSlideTransition(1);
}

function resetJourney() {
  location.reload();
}

// Lock scroll for cinematic control
window.addEventListener("wheel", e => e.preventDefault(), { passive: false });

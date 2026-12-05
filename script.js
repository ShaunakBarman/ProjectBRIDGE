/* =========================================================
   PROJECT BRIDGE — 4.5s PROPORTIONAL PARALLAX CONTROLLER
   ========================================================= */

let currentSlideIdx = 1;
const totalSlideCount = 11;
let isBusy = false;

const stageCounter = document.getElementById("stageCounter");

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

  // Randomized Left/Right exit for card
  const randomDir = Math.random() < 0.5 ? -1 : 1;
  const exitX = randomDir * 180; 
  const exitRotY = randomDir * 60;
  const exitRotZ = randomDir * 30;

  currentCard.classList.remove("active");
  currentCard.style.transform = `translateX(${exitX}vw) translateZ(-1400px) rotateY(${exitRotY}deg) rotateZ(${exitRotZ}deg) scale(0.3)`;
  currentCard.style.opacity = "0";
  currentCard.style.filter = "blur(20px)";

  nextCard.style.transform = "translateZ(0px) scale(1) rotateX(0deg) rotateY(0deg) rotateZ(0deg) translateX(0px)";
  nextCard.style.opacity = "1";
  nextCard.style.filter = "blur(0px)";
  nextCard.classList.add("active");

  currentSlideIdx = targetIdx;
  stageCounter.textContent = `${String(currentSlideIdx).padStart(2, '0')} / ${totalSlideCount}`;
  
  // Proportional Forest Parallax Gliding (Near 60%, Mid 40%, Far 10%)
  updateProportionalParallax(currentSlideIdx);

  setTimeout(() => {
    currentCard.style.transform = "";
    currentCard.style.opacity = "";
    currentCard.style.filter = "";
    isBusy = false;
  }, 4500); // Perfectly synced with 4.5s CSS transition
}

function updateProportionalParallax(idx) {
  const progress = (idx - 1) / (totalSlideCount - 1);
  const layers = document.querySelectorAll(".forest-layer");

  layers.forEach(layer => {
    const depthRatio = parseFloat(layer.getAttribute("data-parallax"));
    // Proportional horizontal glide + Z depth shift
    const xGlide = progress * depthRatio * -120; // percentage shift
    const zShift = progress * depthRatio * -900;
    
    layer.style.transform = `translateX(calc(-50% + ${xGlide}%)) translateZ(${zShift}px) scale(${1 + progress * 0.25})`;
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

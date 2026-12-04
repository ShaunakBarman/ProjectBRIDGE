/* =========================================================
   PROJECT BRIDGE — JOURNEY CONTROLLER & DATA TRACKER
   ========================================================= */

let currentSlide = 1;
const totalMainSteps = 10;

// Optional: Paste a Google Apps Script Web App URL or Formspree endpoint here
// to collect Saturday/Sunday magazine votes into a central spreadsheet.
const DATA_WEBHOOK_URL = "";

const surveyState = {
  role: "Student",
  initialTrust: null,   // "yes" | "no"
  followupTrust: null,  // "converted_yes" | "still_no" | null
  themeUsed: "night",
  timestamp: null
};

// DOM References
const slides = document.querySelectorAll(".slide");
const stepIndicator = document.getElementById("stepIndicator");
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const themeLabel = document.getElementById("themeLabel");

// Parallax Scenery References
const farLayers = document.querySelectorAll(".layer-far");
const midLayers = document.querySelectorAll(".layer-mid");
const nearLayers = document.querySelectorAll(".layer-near");

/* ---------------------------------------------------------
   1. SLIDE NAVIGATION & PARALLAX MOVEMENT
   --------------------------------------------------------- */
function goToSlide(targetSlide) {
  const prevSlideEl = document.querySelector(`.slide[data-slide="${currentSlide}"]`);
  const nextSlideEl = document.querySelector(`.slide[data-slide="${targetSlide}"]`);
  if (!nextSlideEl) return;

  // Animate outgoing slide
  if (prevSlideEl) {
    prevSlideEl.classList.remove("active");
    if (targetSlide > currentSlide) {
      prevSlideEl.classList.add("exit-forward");
      setTimeout(() => prevSlideEl.classList.remove("exit-forward"), 750);
    }
  }

  // Activate incoming slide
  nextSlideEl.classList.add("active");
  currentSlide = targetSlide;

  // Update HUD step text
  if (targetSlide === 10) {
    stepIndicator.textContent = "Deep Dive • Business Model";
  } else if (targetSlide === 11) {
    stepIndicator.textContent = "Journey Complete";
  } else {
    stepIndicator.textContent = `Step ${targetSlide} of ${totalMainSteps}`;
  }

  // Drive depth progression through the trees / clouds
  updateParallaxDepth(targetSlide);
}

function updateParallaxDepth(step) {
  const progress = (step - 1) / 10; // 0.0 -> 1.0
  const farScale = 1 + progress * 0.14;
  const midScale = 1 + progress * 0.32;
  const nearScale = 1 + progress * 0.58;

  farLayers.forEach(img => {
    img.style.transform = `translateX(-50%) scale(${farScale.toFixed(3)})`;
  });
  midLayers.forEach(img => {
    img.style.transform = `translateX(-50%) scale(${midScale.toFixed(3)})`;
  });
  nearLayers.forEach(img => {
    img.style.transform = `translateX(-50%) scale(${nearScale.toFixed(3)})`;
    // Near trees/clouds fade slightly near the end to reveal the open clearing
    img.style.opacity = step >= 9 ? "0.35" : "1";
  });
}

/* ---------------------------------------------------------
   2. DAY / NIGHT ATMOSPHERE SWITCHER
   --------------------------------------------------------- */
themeToggle.addEventListener("click", () => {
  const htmlEl = document.documentElement;
  const isNight = htmlEl.getAttribute("data-theme") === "night";

  if (isNight) {
    htmlEl.setAttribute("data-theme", "day");
    themeIcon.textContent = "☀️";
    themeLabel.textContent = "Day Sky";
    surveyState.themeUsed = "day";
  } else {
    htmlEl.setAttribute("data-theme", "night");
    themeIcon.textContent = "🌙";
    themeLabel.textContent = "Night Woods";
    surveyState.themeUsed = "night";
  }
});

/* ---------------------------------------------------------
   3. AUDIENCE ROLE & TRUST POLL BRANCHING
   --------------------------------------------------------- */
document.querySelectorAll("#rolePills .pill").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#rolePills .pill").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    surveyState.role = btn.getAttribute("data-role");
  });
});

function handleTrustVote(choice) {
  surveyState.initialTrust = choice;
  surveyState.timestamp = new Date().toISOString();

  if (choice === "yes") {
    // User trusts BRIDGE -> skip skeptic deep dive and go straight to Final Slide (11)
    logSurveyData();
    renderVoteReceipt("You voted: YES — I trust Project BRIDGE will work.");
    goToSlide(11);
  } else {
    // User is skeptical -> route to Business & Scalability Deep Dive (Slide 10)
    goToSlide(10);
  }
}

function handleFollowupVote(choice) {
  surveyState.followupTrust = choice;
  surveyState.timestamp = new Date().toISOString();
  logSurveyData();

  if (choice === "converted_yes") {
    renderVoteReceipt("You initially had doubts, then voted: YES — Convinced after seeing the full model.");
  } else {
    renderVoteReceipt("You voted: Still Skeptical — Thank you for your honest feedback.");
  }
  goToSlide(11);
}

function renderVoteReceipt(message) {
  const receiptEl = document.getElementById("voteReceipt");
  if (receiptEl) {
    receiptEl.textContent = `${message} (${surveyState.role})`;
  }
}

function logSurveyData() {
  // Save locally so repeat views on the same device are tracked
  const existing = JSON.parse(localStorage.getItem("bridge_gic_votes") || "[]");
  existing.push({ ...surveyState });
  localStorage.setItem("bridge_gic_votes", JSON.stringify(existing));

  // Send to external Google Sheet / Webhook if configured
  if (DATA_WEBHOOK_URL) {
    fetch(DATA_WEBHOOK_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(surveyState)
    }).catch(() => {});
  }
}

function restartJourney() {
  surveyState.initialTrust = null;
  surveyState.followupTrust = null;
  goToSlide(1);
}

// Block touchmove/wheel scrolling strictly
window.addEventListener("wheel", e => e.preventDefault(), { passive: false });

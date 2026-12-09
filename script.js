/* =========================================================
   THEME TOGGLE
   ========================================================= */
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");

themeToggle.addEventListener("click", () => {
  const html = document.documentElement;
  const nextTheme = html.getAttribute("data-theme") === "night" ? "day" : "night";
  html.setAttribute("data-theme", nextTheme);
  themeIcon.textContent = nextTheme === "day" ? "☀️" : "🌙";
});

/* =========================================================
   SCROLL LOCK BELOW ACTIVE SIMULATION
   ========================================================= */
let lockedSectionEl = null;
let scrollGuardTimer = null;

function lockBelowSection(sectionEl) {
  lockedSectionEl = sectionEl;
  const maxAllowedScroll = Math.max(
    0,
    sectionEl.offsetTop + sectionEl.offsetHeight - window.innerHeight
  );
  if (window.scrollY > maxAllowedScroll) {
    window.scrollTo({ top: maxAllowedScroll, behavior: "auto" });
  }
}

function unlockScrollGuard() {
  lockedSectionEl = null;
  if (scrollGuardTimer) {
    clearTimeout(scrollGuardTimer);
    scrollGuardTimer = null;
  }
}

window.addEventListener(
  "scroll",
  () => {
    if (!lockedSectionEl) return;
    const maxAllowedScroll = Math.max(
      0,
      lockedSectionEl.offsetTop + lockedSectionEl.offsetHeight - window.innerHeight
    );
    if (window.scrollY > maxAllowedScroll) {
      window.scrollTo({ top: maxAllowedScroll, behavior: "auto" });
    }
  },
  { passive: true }
);

/* =========================================================
   SCROLL PROGRESS BAR
   ========================================================= */
const scrollProgress = document.getElementById("scrollProgress");

function updateScrollProgress() {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
  scrollProgress.style.width = `${pct}%`;
}

window.addEventListener("scroll", updateScrollProgress, { passive: true });
updateScrollProgress();

/* =========================================================
   INTERSECTION REVEAL
   ========================================================= */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.1 }
);

document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

/* =========================================================
   SIMULATIONS: START IN CENTER -> PLAY -> 4s RAIN CALENDAR POP-UP
   ========================================================= */
const SIM_DATA = {
  ghana: {
    rainDays: [
      { day: "Day 1", icon: "🌧️", mm: "48 mm", lvl: "Heavy Rain" },
      { day: "Day 2", icon: "⛈️", mm: "64 mm", lvl: "Heavy Rain" },
      { day: "Day 3", icon: "🌧️", mm: "52 mm", lvl: "Heavy Rain" },
      { day: "Day 4", icon: "🌊", mm: "71 mm", lvl: "Downpour" },
      { day: "Day 5", icon: "🌧️", mm: "44 mm", lvl: "Heavy Rain" },
      { day: "Day 6", icon: "⛈️", mm: "58 mm", lvl: "Heavy Rain" },
      { day: "Day 7", icon: "🌧️", mm: "42 mm", lvl: "Heavy Rain" }
    ]
  },
  zimbabwe: {
    rainDays: [
      { day: "Day 1", icon: "🌧️", mm: "45 mm", lvl: "Heavy Rain" },
      { day: "Day 2", icon: "🌧️", mm: "55 mm", lvl: "Heavy Rain" },
      { day: "Day 3", icon: "⛈️", mm: "68 mm", lvl: "Downpour" },
      { day: "Day 4", icon: "🌊", mm: "74 mm", lvl: "Downpour" },
      { day: "Day 5", icon: "🌧️", mm: "50 mm", lvl: "Heavy Rain" },
      { day: "Day 6", icon: "⛈️", mm: "61 mm", lvl: "Heavy Rain" },
      { day: "Day 7", icon: "🌧️", mm: "46 mm", lvl: "Heavy Rain" }
    ]
  }
};

const controllers = {};

function initSimulation(id) {
  const sectionEl = document.getElementById(`sim-${id}`);
  const startBtn = document.getElementById(`${id}Start`);
  const resetBtn = document.getElementById(`${id}Reset`);
  const closePopupBtn = document.getElementById(`${id}ClosePopup`);
  const plantBtn = document.getElementById(`${id}Plant`);
  const waitBtn = document.getElementById(`${id}Wait`);
  const statusEl = document.getElementById(`${id}Status`);
  const actLabelEl = document.getElementById(`${id}ActLabel`);
  const clockEl = document.getElementById(`${id}Clock`);
  const placeholderEl = document.getElementById(`${id}Placeholder`);
  const actTitleEl = document.getElementById(`${id}ActTitle`);
  const rainPopupEl = document.getElementById(`${id}RainPopup`);
  const rainGridEl = document.getElementById(`${id}RainGrid`);
  const barEl = document.getElementById(`${id}ProgressBar`);
  const resultEl = document.getElementById(`${id}Result`);

  const videos = [
    document.getElementById(`${id}Video1`),
    document.getElementById(`${id}Video2`),
    document.getElementById(`${id}Video3`)
  ];
  const ready = [false, false, false];

  rainGridEl.innerHTML = SIM_DATA[id].rainDays
    .map(
      (item) => `
      <div class="rain-day-cell">
        <span class="rain-day-title">${item.day}</span>
        <span class="rain-day-icon">${item.icon}</span>
        <span class="rain-day-mm">${item.mm}</span>
        <span class="rain-day-lvl">${item.lvl}</span>
      </div>
    `
    )
    .join("");

  videos.forEach((v, idx) => {
    v.addEventListener("loadedmetadata", () => {
      ready[idx] = true;
    });
    v.addEventListener("error", () => {
      ready[idx] = false;
    });
  });

  let runId = 0;
  let rafId = null;
  let popupTimer = null;
  let lockTimer = null;
  let startMs = 0;
  let popupShown = false;

  function showClip(idx) {
    videos.forEach((v, i) => {
      if (i === idx && ready[i]) {
        v.classList.add("active-clip");
      } else {
        v.classList.remove("active-clip");
        v.pause();
      }
    });

    if (ready[idx]) {
      placeholderEl.classList.add("hidden");
      videos[idx].currentTime = 0;
      videos[idx].play().catch(() => {});
    } else {
      placeholderEl.classList.remove("hidden");
      actTitleEl.textContent = `Playing Clip ${idx + 1} (${id.toUpperCase()})`;
    }
  }

  function showRainCalendarPopup() {
    if (popupShown) return;
    popupShown = true;
    rainPopupEl.classList.add("visible");
    rainPopupEl.setAttribute("aria-hidden", "false");
    actLabelEl.textContent = "4s Reached — 7-Day Heavy Rainfall Calendar";
  }

  function hideRainCalendarPopup() {
    rainPopupEl.classList.remove("visible");
    rainPopupEl.setAttribute("aria-hidden", "true");
  }

  function stop(keepButtonHidden) {
    runId++;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (popupTimer) {
      clearTimeout(popupTimer);
      popupTimer = null;
    }
    if (lockTimer) {
      clearTimeout(lockTimer);
      lockTimer = null;
    }
    videos.forEach((v) => v.pause());
    unlockScrollGuard();
    if (!keepButtonHidden) {
      startBtn.classList.remove("hidden");
    }
  }

  function startSimulation() {
    Object.keys(controllers).forEach((other) => {
      if (other !== id) controllers[other].stop(false);
    });

    stop(true);
    const currentRun = ++runId;
    popupShown = false;
    hideRainCalendarPopup();

    // Hide the centered start button so the video is unobstructed
    startBtn.classList.add("hidden");
    statusEl.textContent = "Playing (Scroll Locked Below)";
    statusEl.classList.remove("done");
    statusEl.classList.add("running");
    actLabelEl.textContent = "Video Playing...";
    resultEl.textContent = "Simulation running — scrolling below this section is locked.";

    // Lock scrolling below this simulation section for 11 seconds
    lockBelowSection(sectionEl);
    lockTimer = setTimeout(() => {
      if (currentRun !== runId) return;
      unlockScrollGuard();
      statusEl.textContent = "Finished";
      statusEl.classList.remove("running");
      statusEl.classList.add("done");
      resultEl.textContent = "Simulation complete — you can now scroll down.";
    }, 11000);

    // Pop up the 7-day heavy rainfall calendar after 4 seconds
    popupTimer = setTimeout(() => {
      if (currentRun !== runId) return;
      showRainCalendarPopup();
    }, 4000);

    showClip(0);
    startMs = performance.now();

    function tick(now) {
      if (currentRun !== runId) return;
      const elapsed = (now - startMs) / 1000;
      const clamped = Math.min(11, elapsed);
      clockEl.textContent = `${clamped.toFixed(1)}s`;
      barEl.style.width = `${(clamped / 11) * 100}%`;

      if (elapsed >= 4 && elapsed < 8 && !videos[1].classList.contains("active-clip")) {
        showClip(1);
      } else if (elapsed >= 8 && !videos[2].classList.contains("active-clip")) {
        showClip(2);
      }

      if (elapsed < 11) {
        rafId = requestAnimationFrame(tick);
      } else {
        clockEl.textContent = "11.0s";
        barEl.style.width = "100%";
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  function resetSimulation() {
    stop(false);
    hideRainCalendarPopup();
    videos.forEach((v) => {
      v.currentTime = 0;
      v.classList.remove("active-clip");
    });
    placeholderEl.classList.remove("hidden");
    actTitleEl.textContent = `${id === "ghana" ? "Northern Ghana" : "Zimbabwe"} Field Video`;
    statusEl.textContent = "Idle";
    statusEl.classList.remove("running", "done");
    actLabelEl.textContent = "Press Start Simulation";
    clockEl.textContent = "0.0s";
    barEl.style.width = "0%";
    resultEl.textContent = "Click Start Simulation in the center to begin.";
  }

  startBtn.addEventListener("click", startSimulation);
  resetBtn.addEventListener("click", resetSimulation);
  closePopupBtn.addEventListener("click", hideRainCalendarPopup);

  plantBtn.addEventListener("click", () => {
    resultEl.innerHTML =
      "<strong>Choice Recorded: Plant Now.</strong> Heavy rainfall is forecast across the next 7 days—without field-level sensing, waterlogging and runoff risks go unmonitored.";
  });

  waitBtn.addEventListener("click", () => {
    resultEl.innerHTML =
      "<strong>Choice Recorded: Wait.</strong> Holding off avoids immediate heavy rain exposure while local ground conditions stay unmeasured.";
  });

  return { stop, resetSimulation };
}

controllers.ghana = initSimulation("ghana");
controllers.zimbabwe = initSimulation("zimbabwe");

/* =========================================================
   CHECKPOINT 1 & HARDWARE INSPECTOR
   ========================================================= */
const tabButtons = document.querySelectorAll(".tab-btn");
const proofPanels = document.querySelectorAll(".proof-panel");

function selectProofTab(num) {
  tabButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-proof") === String(num));
  });
  proofPanels.forEach((panel) => {
    panel.classList.toggle("active", panel.getAttribute("data-panel") === String(num));
  });
}

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => selectProofTab(btn.getAttribute("data-proof")));
});

document.getElementById("trustBtn").addEventListener("click", () => {
  document.getElementById("hardware").scrollIntoView({ behavior: "smooth" });
});

document.getElementById("skepticBtn").addEventListener("click", () => {
  selectProofTab(1);
  document.getElementById("proofSection").scrollIntoView({ behavior: "smooth" });
});

const specDetails = {
  micro: {
    title: "Micro:bit Controller Kit ($19 – $24)",
    desc: "Coordinates sensor polling, processes local threshold rules, and drives simple field alerts without needing complex software."
  },
  solar: {
    title: "Solar Power Panel ($14.00)",
    desc: "Keeps the field unit running off-grid with low-power electronics and zero recurring electricity bills."
  },
  wind: {
    title: "Anemometer — Wind Speed ($3.00)",
    desc: "Measures local gusts so farmers can avoid spraying or applying inputs right before strong winds hit."
  },
  lightning: {
    title: "Lightning Sensor ($3.00)",
    desc: "Detects nearby storm activity early to warn people working out in open fields."
  },
  soil: {
    title: "DS18B20 Soil Temp/Moisture Probe ($3.00)",
    desc: "Reads conditions directly in the root zone rather than guessing from coarse regional models."
  },
  baro: {
    title: "BMP280 Barometric Pressure Sensor ($1.50)",
    desc: "Tracks pressure shifts that signal approaching weather changes."
  },
  humid: {
    title: "DHT11 Air Humidity Sensor ($0.80)",
    desc: "Monitors ambient moisture near the crop canopy to support timely farm decisions."
  }
};

const inspectorBox = document.getElementById("specInspector");
document.querySelectorAll(".spec-item").forEach((item) => {
  item.addEventListener("click", () => {
    document.querySelectorAll(".spec-item").forEach((b) => b.classList.remove("active"));
    item.classList.add("active");
    const info = specDetails[item.getAttribute("data-detail")];
    if (info && inspectorBox) {
      inspectorBox.innerHTML = `<strong>${info.title}</strong><p>${info.desc}</p>`;
    }
  });
});

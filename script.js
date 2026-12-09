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
   SCROLL LOCK WHILE SIMULATION IS RUNNING
   ========================================================= */
let activeSimId = null;

function setScrollLock(locked) {
  document.body.classList.toggle("sim-locked", locked);
}

window.addEventListener(
  "wheel",
  (e) => {
    if (activeSimId) e.preventDefault();
  },
  { passive: false }
);

window.addEventListener(
  "touchmove",
  (e) => {
    if (activeSimId) e.preventDefault();
  },
  { passive: false }
);

window.addEventListener("keydown", (e) => {
  if (!activeSimId) return;
  const blockedKeys = ["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Space", " "];
  if (blockedKeys.includes(e.key)) {
    e.preventDefault();
  }
});

/* =========================================================
   SCROLL PROGRESS & PARALLAX
   ========================================================= */
const scrollProgress = document.getElementById("scrollProgress");
const parallaxItems = document.querySelectorAll("[data-parallax]");

function updateScrollEffects() {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
  scrollProgress.style.width = `${pct}%`;

  parallaxItems.forEach((el) => {
    const speed = parseFloat(el.getAttribute("data-parallax")) || 0.1;
    el.style.transform = `translate3d(0, ${Math.round(scrollTop * speed * 0.25)}px, 0)`;
  });
}

window.addEventListener("scroll", updateScrollEffects, { passive: true });
updateScrollEffects();

/* =========================================================
   INTERSECTION REVEAL & COUNTERS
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
  { threshold: 0.12 }
);

document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

const counterObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const raw = el.getAttribute("data-raw");
      const target = parseInt(el.getAttribute("data-count"), 10) || 0;
      const prefix = el.getAttribute("data-prefix") || "";
      const suffix = el.getAttribute("data-suffix") || "";
      const duration = 850;
      const start = performance.now();

      function tick(now) {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(eased * target);
        el.textContent = raw ? `${prefix}${current}` : `${prefix}${current}${suffix}`;
        if (progress < 1) requestAnimationFrame(tick);
      }

      requestAnimationFrame(tick);
      counterObserver.unobserve(el);
    });
  },
  { threshold: 0.4 }
);

document.querySelectorAll("[data-count]").forEach((el) => counterObserver.observe(el));

/* =========================================================
   11-SECOND VIDEO SIMULATIONS (GHANA FIRST, THEN ZIMBABWE)
   ========================================================= */
const SIM_CONFIG = {
  ghana: {
    duration: 11,
    days: [
      { day: "Day 1", icon: "🌦️", rain: "12 mm rain", temp: "31°C" },
      { day: "Day 2", icon: "⛅", rain: "8 mm rain", temp: "32°C" },
      { day: "Day 3", icon: "🌦️", rain: "10 mm rain", temp: "31°C" },
      { day: "Day 4", icon: "🌤️", rain: "Planting day", temp: "33°C" },
      { day: "Day 5", icon: "☀️", rain: "0 mm", temp: "36°C" },
      { day: "Day 6", icon: "🔥", rain: "0 mm", temp: "38°C" },
      { day: "Day 7", icon: "🌵", rain: "0 mm", temp: "39°C" }
    ],
    plantedText:
      "<strong>Ghana Outcome (Planted):</strong> Early showers dried fast in the topsoil, followed by sudden drought stress. Root-zone moisture sensing helps verify real soil readiness before sowing.",
    waitedText:
      "<strong>Ghana Outcome (Waited):</strong> Holding seeds avoided immediate drought loss, while highlighting how field-level soil data helps time the next safe planting window."
  },
  zimbabwe: {
    duration: 11,
    days: [
      { day: "Day 1", icon: "☀️", rain: "0 mm", temp: "27°C" },
      { day: "Day 2", icon: "🌤️", rain: "1 mm", temp: "28°C" },
      { day: "Day 3", icon: "☀️", rain: "0 mm", temp: "29°C" },
      { day: "Day 4", icon: "🌱", rain: "Planting day", temp: "28°C" },
      { day: "Day 5", icon: "⛅", rain: "4 mm", temp: "27°C" },
      { day: "Day 6", icon: "⛈️", rain: "65 mm burst", temp: "21°C" },
      { day: "Day 7", icon: "🌊", rain: "Runoff / wash", temp: "20°C" }
    ],
    plantedText:
      "<strong>Zimbabwe Outcome (Planted):</strong> Calm weather gave way to a sudden heavy storm after planting, risking seed washout. Local weather sensing flags fast shifts earlier.",
    waitedText:
      "<strong>Zimbabwe Outcome (Waited):</strong> Waiting avoided immediate storm washout, while showing how hyper-local weather signals support confident timing on the farm."
  }
};

const simControllers = {};

function createSimController(id) {
  const cfg = SIM_CONFIG[id];
  const forecastEl = document.getElementById(`${id}Forecast`);
  const statusEl = document.getElementById(`${id}Status`);
  const resetBtn = document.getElementById(`${id}Reset`);
  const plantBtn = document.getElementById(`${id}Plant`);
  const waitBtn = document.getElementById(`${id}Wait`);
  const actLabelEl = document.getElementById(`${id}ActLabel`);
  const clockEl = document.getElementById(`${id}Clock`);
  const videoEl = document.getElementById(`${id}Video`);
  const placeholderEl = document.getElementById(`${id}Placeholder`);
  const actTitleEl = document.getElementById(`${id}ActTitle`);
  const calEl = document.getElementById(`${id}Calendar`);
  const calCaptionEl = document.getElementById(`${id}CalCaption`);
  const twistEl = document.getElementById(`${id}Twist`);
  const barEl = document.getElementById(`${id}ProgressBar`);
  const resultEl = document.getElementById(`${id}Result`);

  let hasVideoFile = false;
  let rafId = null;
  let fallbackStart = 0;
  let chosePlant = true;

  // Render 7-day forecast cards
  forecastEl.innerHTML = cfg.days
    .map(
      (d) => `
      <div class="day-tile">
        <span class="day-name">${d.day}</span>
        <span class="day-emoji">${d.icon}</span>
        <span class="day-detail">${d.rain}</span>
        <span class="day-temp">${d.temp}</span>
      </div>
    `
    )
    .join("");

  videoEl.addEventListener("loadedmetadata", () => {
    hasVideoFile = true;
    videoEl.classList.add("has-source");
    placeholderEl.classList.add("hidden");
  });

  videoEl.addEventListener("error", () => {
    hasVideoFile = false;
    videoEl.classList.remove("has-source");
    placeholderEl.classList.remove("hidden");
  });

  function applyActAtTime(sec) {
    const clamped = Math.min(cfg.duration, Math.max(0, sec));
    clockEl.textContent = `${clamped.toFixed(1)}s / ${cfg.duration.toFixed(1)}s`;
    barEl.style.width = `${(clamped / cfg.duration) * 100}%`;

    // 0s - 4s: Thoughtful farmer
    // 4s - 8s: Calendar pop-up + sowing seeds
    // 8s - 11s: Sudden weather twist
    if (clamped < 4) {
      actLabelEl.textContent = "0s – 4s: Thoughtful Farmer";
      actTitleEl.textContent = "Thoughtful Farmer (0s – 4s)";
      calEl.classList.remove("visible");
      twistEl.classList.remove("visible");
    } else if (clamped < 8) {
      actLabelEl.textContent = "4s – 8s: Calendar & Sowing Seeds";
      actTitleEl.textContent = "Calendar Pop-Up & Sowing Seeds (4s – 8s)";
      calCaptionEl.textContent = chosePlant ? "Seeds Sown (4s–8s)" : "Held Seed (4s–8s)";
      calEl.classList.add("visible");
      twistEl.classList.remove("visible");
    } else {
      actLabelEl.textContent = "8s – 11s: Sudden Weather Shift";
      actTitleEl.textContent = "Sudden Weather Twist (8s – 11s)";
      calEl.classList.remove("visible");
      twistEl.classList.add("visible");
    }
  }

  function finishRun() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (hasVideoFile) {
      videoEl.pause();
    }

    if (activeSimId === id) {
      activeSimId = null;
      setScrollLock(false);
    }

    plantBtn.disabled = false;
    waitBtn.disabled = false;
    statusEl.textContent = "Completed";
    statusEl.classList.remove("running");
    statusEl.classList.add("done");
    actLabelEl.textContent = "Completed (11.0s)";
    clockEl.textContent = "11.0s / 11.0s";
    barEl.style.width = "100%";
    calEl.classList.remove("visible");
    twistEl.classList.add("visible");
    resultEl.innerHTML = chosePlant ? cfg.plantedText : cfg.waitedText;
  }

  function stepLoop(now) {
    let elapsedSec = 0;

    if (hasVideoFile && !videoEl.ended) {
      elapsedSec = videoEl.currentTime;
    } else if (hasVideoFile && videoEl.ended) {
      finishRun();
      return;
    } else {
      elapsedSec = (now - fallbackStart) / 1000;
    }

    applyActAtTime(elapsedSec);

    if (elapsedSec >= cfg.duration) {
      finishRun();
      return;
    }

    rafId = requestAnimationFrame(stepLoop);
  }

  function startRun(plantChoice) {
    // Stop any other running simulation first
    Object.keys(simControllers).forEach((otherId) => {
      if (otherId !== id) simControllers[otherId].stopOnly();
    });

    chosePlant = plantChoice;
    activeSimId = id;
    setScrollLock(true);

    plantBtn.disabled = true;
    waitBtn.disabled = true;
    statusEl.textContent = "Running (Scroll Locked)";
    statusEl.classList.remove("done");
    statusEl.classList.add("running");
    resultEl.textContent = "Simulation in progress... scrolling is locked until the 11-second sequence finishes.";

    if (rafId) cancelAnimationFrame(rafId);
    fallbackStart = performance.now();

    if (hasVideoFile) {
      videoEl.currentTime = 0;
      videoEl.play().catch(() => {
        hasVideoFile = false;
      });
    }

    rafId = requestAnimationFrame(stepLoop);
  }

  function stopOnly() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (hasVideoFile) {
      videoEl.pause();
    }
    plantBtn.disabled = false;
    waitBtn.disabled = false;
    if (activeSimId === id) {
      activeSimId = null;
      setScrollLock(false);
    }
  }

  function reset() {
    stopOnly();
    if (hasVideoFile) {
      videoEl.currentTime = 0;
    }
    statusEl.textContent = "Awaiting Decision";
    statusEl.classList.remove("running", "done");
    actLabelEl.textContent = "Ready (0.0s – 11.0s)";
    actTitleEl.textContent = "Thoughtful Farmer (0s – 4s)";
    clockEl.textContent = "0.0s / 11.0s";
    barEl.style.width = "0%";
    calEl.classList.remove("visible");
    twistEl.classList.remove("visible");
    resultEl.textContent =
      id === "ghana"
        ? "Choose Plant Now or Wait to run the 11-second Ghana sequence, then scroll down to the Zimbabwe simulation."
        : "Choose Plant Now or Wait to run the 11-second Zimbabwe sequence.";
  }

  plantBtn.addEventListener("click", () => startRun(true));
  waitBtn.addEventListener("click", () => startRun(false));
  resetBtn.addEventListener("click", reset);

  return { startRun, stopOnly, reset };
}

simControllers.ghana = createSimController("ghana");
simControllers.zimbabwe = createSimController("zimbabwe");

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

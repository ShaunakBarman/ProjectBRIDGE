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
   GHANA: 4s Nice Weather -> Apply Fertiliser -> After Few Days -> Washout -> Fungus
   ZIMBABWE: 4s Thought -> Calendar Pause -> Plant Now/Wait -> Planting -> After Few Days -> Drought
   ========================================================= */
const SIM_DATA = {
  ghana: {
    outcome:
      "<strong>Fertiliser Applied:</strong> Heavy rainfall washed the fertiliser away after a few days, leading to fungus inside the crops."
  },
  zimbabwe: {
    prevWeekRain: [
      { day: "Mon", icon: "🌧️", rain: "Rain" },
      { day: "Tue", icon: "🌧️", rain: "Rain" },
      { day: "Wed", icon: "🌧️", rain: "Rain" },
      { day: "Thu", icon: "🌧️", rain: "Rain" },
      { day: "Fri", icon: "🌧️", rain: "Rain" },
      { day: "Sat", icon: "🌧️", rain: "Rain" },
      { day: "Sun", icon: "🌧️", rain: "Rain" }
    ],
    plantedOutcome:
      "<strong>Planted:</strong> Previous week had everyday rain, you planted seeds, and after a few days sudden drought hit.",
    waitedOutcome:
      "<strong>Waited:</strong> Previous week had everyday rain, and after a few days sudden drought hit."
  }
};

const controllers = {};

function initGhanaSimulation() {
  const sectionEl = document.getElementById("sim-ghana");
  const startBtn = document.getElementById("ghanaStart");
  const resetBtn = document.getElementById("ghanaReset");
  const fertPopupEl = document.getElementById("ghanaFertiliserPopup");
  const applyFertBtn = document.getElementById("ghanaApplyFertBtn");
  const daysPopupEl = document.getElementById("ghanaDaysPopup");
  const statusEl = document.getElementById("ghanaStatus");
  const placeholderEl = document.getElementById("ghanaPlaceholder");
  const actTitleEl = document.getElementById("ghanaActTitle");
  const barEl = document.getElementById("ghanaProgressBar");
  const resultEl = document.getElementById("ghanaResult");

  const videos = [
    document.getElementById("ghanaVideo1"),
    document.getElementById("ghanaVideo2"),
    document.getElementById("ghanaVideo3")
  ];
  const ready = [false, false, false];

  videos.forEach((v, idx) => {
    v.addEventListener("loadedmetadata", () => {
      ready[idx] = true;
    });
    v.addEventListener("error", () => {
      ready[idx] = false;
    });
  });

  let runToken = 0;
  let timers = [];
  let waitingForFert = false;
  let resolveFert = null;

  function clearAllTimers() {
    timers.forEach((t) => clearTimeout(t));
    timers = [];
  }

  function hidePopups() {
    fertPopupEl.classList.remove("visible");
    fertPopupEl.setAttribute("aria-hidden", "true");
    daysPopupEl.classList.remove("visible");
    daysPopupEl.setAttribute("aria-hidden", "true");
  }

  function showClip(idx, fallbackLabel) {
    hidePopups();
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
      actTitleEl.textContent = fallbackLabel;
    }
  }

  function playClip(idx, maxSec, fallbackLabel, token) {
    return new Promise((resolve) => {
      if (token !== runToken) return;
      showClip(idx, fallbackLabel);

      const vid = videos[idx];
      let done = false;

      const finish = () => {
        if (done) return;
        done = true;
        vid.removeEventListener("ended", onEnded);
        clearTimeout(cap);
        if (token === runToken) resolve();
      };

      const onEnded = () => finish();
      const cap = setTimeout(finish, maxSec * 1000);
      timers.push(cap);

      if (ready[idx]) {
        vid.addEventListener("ended", onEnded);
      }
    });
  }

  function pauseForFertiliser(token) {
    return new Promise((resolve) => {
      if (token !== runToken) return;
      videos.forEach((v) => v.pause());
      waitingForFert = true;
      resolveFert = resolve;
      statusEl.textContent = "Paused — Apply Fertiliser";
      statusEl.classList.remove("running", "done");
      statusEl.classList.add("paused");
      fertPopupEl.classList.add("visible");
      fertPopupEl.setAttribute("aria-hidden", "false");
    });
  }

  function showAfterDaysPopup(token) {
    return new Promise((resolve) => {
      if (token !== runToken) return;
      videos.forEach((v) => v.pause());
      daysPopupEl.classList.add("visible");
      daysPopupEl.setAttribute("aria-hidden", "false");
      const t = setTimeout(() => {
        daysPopupEl.classList.remove("visible");
        daysPopupEl.setAttribute("aria-hidden", "true");
        if (token === runToken) resolve();
      }, 1800);
      timers.push(t);
    });
  }

  function stop(keepStartHidden) {
    runToken++;
    waitingForFert = false;
    resolveFert = null;
    clearAllTimers();
    hidePopups();
    videos.forEach((v) => v.pause());
    unlockScrollGuard();
    if (!keepStartHidden) {
      startBtn.classList.remove("hidden");
    }
  }

  async function startSimulation() {
    Object.keys(controllers).forEach((other) => {
      if (other !== "ghana") controllers[other].stop(false);
    });

    stop(true);
    const token = ++runToken;

    startBtn.classList.add("hidden");
    statusEl.textContent = "Playing";
    statusEl.classList.remove("done", "paused");
    statusEl.classList.add("running");
    barEl.style.width = "10%";
    resultEl.innerHTML = "";
    lockBelowSection(sectionEl);

    // 1. Nice weather clip (4s)
    await playClip(0, 4, "Clip 1: Nice Weather", token);
    if (token !== runToken) return;
    barEl.style.width = "30%";

    // 2. Pause and pop up Apply Fertiliser button
    await pauseForFertiliser(token);
    if (token !== runToken) return;

    // 3. After applying fertiliser, show "After a few days..."
    await showAfterDaysPopup(token);
    if (token !== runToken) return;
    barEl.style.width = "55%";

    // 4. Clip 2: Heavy rainfall washing away fertiliser
    await playClip(1, 4, "Clip 2: Heavy Rain Washing Away Fertiliser", token);
    if (token !== runToken) return;
    barEl.style.width = "80%";

    // 5. Clip 3: Fungus inside the crops
    await playClip(2, 4, "Clip 3: Fungus Inside Crops", token);
    if (token !== runToken) return;

    clearAllTimers();
    hidePopups();
    unlockScrollGuard();

    barEl.style.width = "100%";
    statusEl.textContent = "Done";
    statusEl.classList.remove("running", "paused");
    statusEl.classList.add("done");
    resultEl.innerHTML = SIM_DATA.ghana.outcome;
  }

  function resetSimulation() {
    stop(false);
    videos.forEach((v) => {
      v.currentTime = 0;
      v.classList.remove("active-clip");
    });
    placeholderEl.classList.remove("hidden");
    actTitleEl.textContent = "Ghana Fertiliser Scene";
    statusEl.textContent = "Idle";
    statusEl.classList.remove("running", "paused", "done");
    barEl.style.width = "0%";
    resultEl.innerHTML = "";
  }

  startBtn.addEventListener("click", startSimulation);
  resetBtn.addEventListener("click", resetSimulation);

  applyFertBtn.addEventListener("click", () => {
    if (!waitingForFert || !resolveFert) return;
    waitingForFert = false;
    fertPopupEl.classList.remove("visible");
    fertPopupEl.setAttribute("aria-hidden", "true");
    statusEl.textContent = "Playing";
    statusEl.classList.remove("paused", "done");
    statusEl.classList.add("running");
    const fn = resolveFert;
    resolveFert = null;
    fn();
  });

  return { stop, resetSimulation };
}

function initZimbabweSimulation() {
  const sectionEl = document.getElementById("sim-zimbabwe");
  const startBtn = document.getElementById("zimbabweStart");
  const resetBtn = document.getElementById("zimbabweReset");
  const plantBtn = document.getElementById("zimbabwePlant");
  const waitBtn = document.getElementById("zimbabweWait");
  const statusEl = document.getElementById("zimbabweStatus");
  const placeholderEl = document.getElementById("zimbabwePlaceholder");
  const actTitleEl = document.getElementById("zimbabweActTitle");
  const rainPopupEl = document.getElementById("zimbabweRainPopup");
  const rainGridEl = document.getElementById("zimbabweRainGrid");
  const daysPopupEl = document.getElementById("zimbabweDaysPopup");
  const barEl = document.getElementById("zimbabweProgressBar");
  const resultEl = document.getElementById("zimbabweResult");

  const videos = [
    document.getElementById("zimbabweVideo1"),
    document.getElementById("zimbabweVideo2"),
    document.getElementById("zimbabweVideo3")
  ];
  const ready = [false, false, false];

  rainGridEl.innerHTML = SIM_DATA.zimbabwe.prevWeekRain
    .map(
      (item) => `
      <div class="rain-day-cell">
        <span class="rain-day-title">${item.day}</span>
        <span class="rain-day-icon">${item.icon}</span>
        <span class="rain-day-mm">${item.rain}</span>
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

  let runToken = 0;
  let timers = [];
  let waitingForChoice = false;
  let resolveChoice = null;
  let chosePlant = true;

  function clearAllTimers() {
    timers.forEach((t) => clearTimeout(t));
    timers = [];
  }

  function hidePopups() {
    rainPopupEl.classList.remove("visible");
    rainPopupEl.setAttribute("aria-hidden", "true");
    daysPopupEl.classList.remove("visible");
    daysPopupEl.setAttribute("aria-hidden", "true");
  }

  function showClip(idx, fallbackLabel) {
    hidePopups();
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
      actTitleEl.textContent = fallbackLabel;
    }
  }

  function playClip(idx, maxSec, fallbackLabel, token) {
    return new Promise((resolve) => {
      if (token !== runToken) return;
      showClip(idx, fallbackLabel);

      const vid = videos[idx];
      let done = false;

      const finish = () => {
        if (done) return;
        done = true;
        vid.removeEventListener("ended", onEnded);
        clearTimeout(cap);
        if (token === runToken) resolve();
      };

      const onEnded = () => finish();
      const cap = setTimeout(finish, maxSec * 1000);
      timers.push(cap);

      if (ready[idx]) {
        vid.addEventListener("ended", onEnded);
      }
    });
  }

  function pauseForUserChoice(token) {
    return new Promise((resolve) => {
      if (token !== runToken) return;
      videos.forEach((v) => v.pause());
      waitingForChoice = true;
      resolveChoice = resolve;
      statusEl.textContent = "Paused — Choose Plant Now or Wait";
      statusEl.classList.remove("running", "done");
      statusEl.classList.add("paused");
      rainPopupEl.classList.add("visible");
      rainPopupEl.setAttribute("aria-hidden", "false");
    });
  }

  function resumeFromChoice(plantSelection) {
    if (!waitingForChoice || !resolveChoice) return;
    waitingForChoice = false;
    chosePlant = plantSelection;
    rainPopupEl.classList.remove("visible");
    rainPopupEl.setAttribute("aria-hidden", "true");
    statusEl.textContent = "Playing";
    statusEl.classList.remove("paused", "done");
    statusEl.classList.add("running");
    const fn = resolveChoice;
    resolveChoice = null;
    fn();
  }

  function showAfterDaysPopup(token) {
    return new Promise((resolve) => {
      if (token !== runToken) return;
      videos.forEach((v) => v.pause());
      daysPopupEl.classList.add("visible");
      daysPopupEl.setAttribute("aria-hidden", "false");
      const t = setTimeout(() => {
        daysPopupEl.classList.remove("visible");
        daysPopupEl.setAttribute("aria-hidden", "true");
        if (token === runToken) resolve();
      }, 1800);
      timers.push(t);
    });
  }

  function stop(keepStartHidden) {
    runToken++;
    waitingForChoice = false;
    resolveChoice = null;
    clearAllTimers();
    hidePopups();
    videos.forEach((v) => v.pause());
    unlockScrollGuard();
    if (!keepStartHidden) {
      startBtn.classList.remove("hidden");
    }
  }

  async function startSimulation() {
    Object.keys(controllers).forEach((other) => {
      if (other !== "zimbabwe") controllers[other].stop(false);
    });

    stop(true);
    const token = ++runToken;

    startBtn.classList.add("hidden");
    statusEl.textContent = "Playing";
    statusEl.classList.remove("done", "paused");
    statusEl.classList.add("running");
    barEl.style.width = "10%";
    resultEl.innerHTML = "";
    lockBelowSection(sectionEl);

    await playClip(0, 4, "Clip 1: Farmer in Thought", token);
    if (token !== runToken) return;
    barEl.style.width = "35%";

    await pauseForUserChoice(token);
    if (token !== runToken) return;

    await playClip(1, 4, "Clip 2: Farmer Plants Seeds", token);
    if (token !== runToken) return;
    barEl.style.width = "70%";

    await showAfterDaysPopup(token);
    if (token !== runToken) return;
    barEl.style.width = "82%";

    await playClip(2, 3, "Clip 3: Sudden Drought", token);
    if (token !== runToken) return;

    clearAllTimers();
    hidePopups();
    unlockScrollGuard();

    barEl.style.width = "100%";
    statusEl.textContent = "Done";
    statusEl.classList.remove("running", "paused");
    statusEl.classList.add("done");
    resultEl.innerHTML = chosePlant
      ? SIM_DATA.zimbabwe.plantedOutcome
      : SIM_DATA.zimbabwe.waitedOutcome;
  }

  function resetSimulation() {
    stop(false);
    chosePlant = true;
    videos.forEach((v) => {
      v.currentTime = 0;
      v.classList.remove("active-clip");
    });
    placeholderEl.classList.remove("hidden");
    actTitleEl.textContent = "Zimbabwe Field Scene";
    statusEl.textContent = "Idle";
    statusEl.classList.remove("running", "paused", "done");
    barEl.style.width = "0%";
    resultEl.innerHTML = "";
  }

  startBtn.addEventListener("click", startSimulation);
  resetBtn.addEventListener("click", resetSimulation);

  plantBtn.addEventListener("click", () => {
    if (waitingForChoice) {
      resumeFromChoice(true);
    } else {
      chosePlant = true;
      startSimulation();
    }
  });

  waitBtn.addEventListener("click", () => {
    if (waitingForChoice) {
      resumeFromChoice(false);
    } else {
      chosePlant = false;
      startSimulation();
    }
  });

  return { stop, resetSimulation };
}

controllers.ghana = initGhanaSimulation();
controllers.zimbabwe = initZimbabweSimulation();


  const videos = [
    document.getElementById(`${id}Video1`),
    document.getElementById(`${id}Video2`),
    document.getElementById(`${id}Video3`)
  ];
  const ready = [false, false, false];

  rainGridEl.innerHTML = SIM_DATA[id].prevWeekRain
    .map(
      (item) => `
      <div class="rain-day-cell">
        <span class="rain-day-title">${item.day}</span>
        <span class="rain-day-icon">${item.icon}</span>
        <span class="rain-day-mm">${item.rain}</span>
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

  let runToken = 0;
  let timers = [];
  let waitingForChoice = false;
  let resolveChoice = null;
  let chosePlant = true;

  function clearAllTimers() {
    timers.forEach((t) => clearTimeout(t));
    timers = [];
  }

  function hidePopups() {
    rainPopupEl.classList.remove("visible");
    rainPopupEl.setAttribute("aria-hidden", "true");
    daysPopupEl.classList.remove("visible");
    daysPopupEl.setAttribute("aria-hidden", "true");
  }

  function showClip(idx, fallbackLabel) {
    hidePopups();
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
      actTitleEl.textContent = fallbackLabel;
    }
  }

  function playClip(idx, maxSec, fallbackLabel, token) {
    return new Promise((resolve) => {
      if (token !== runToken) return;
      showClip(idx, fallbackLabel);

      const vid = videos[idx];
      let doneCalled = false;

      const finish = () => {
        if (doneCalled) return;
        doneCalled = true;
        vid.removeEventListener("ended", onEnded);
        clearTimeout(cap);
        if (token === runToken) resolve();
      };

      const onEnded = () => finish();
      const cap = setTimeout(finish, maxSec * 1000);
      timers.push(cap);

      if (ready[idx]) {
        vid.addEventListener("ended", onEnded);
      }
    });
  }

  function pauseForUserChoice(token) {
    return new Promise((resolve) => {
      if (token !== runToken) return;
      videos.forEach((v) => v.pause());
      waitingForChoice = true;
      resolveChoice = resolve;
      statusEl.textContent = "Paused — Choose Plant Now or Wait";
      statusEl.classList.remove("running", "done");
      statusEl.classList.add("paused");
      rainPopupEl.classList.add("visible");
      rainPopupEl.setAttribute("aria-hidden", "false");
    });
  }

  function resumeFromChoice(plantSelection) {
    if (!waitingForChoice || !resolveChoice) return;
    waitingForChoice = false;
    chosePlant = plantSelection;
    rainPopupEl.classList.remove("visible");
    rainPopupEl.setAttribute("aria-hidden", "true");
    statusEl.textContent = "Playing";
    statusEl.classList.remove("paused", "done");
    statusEl.classList.add("running");
    const fn = resolveChoice;
    resolveChoice = null;
    fn();
  }

  function showAfterDaysPopup(token) {
    return new Promise((resolve) => {
      if (token !== runToken) return;
      videos.forEach((v) => v.pause());
      daysPopupEl.classList.add("visible");
      daysPopupEl.setAttribute("aria-hidden", "false");
      const t = setTimeout(() => {
        daysPopupEl.classList.remove("visible");
        daysPopupEl.setAttribute("aria-hidden", "true");
        if (token === runToken) resolve();
      }, 1800);
      timers.push(t);
    });
  }

  function stop(keepStartHidden) {
    runToken++;
    waitingForChoice = false;
    resolveChoice = null;
    clearAllTimers();
    hidePopups();
    videos.forEach((v) => v.pause());
    unlockScrollGuard();
    if (!keepStartHidden) {
      startBtn.classList.remove("hidden");
    }
  }

  async function startSimulation() {
    Object.keys(controllers).forEach((other) => {
      if (other !== id) controllers[other].stop(false);
    });

    stop(true);
    const token = ++runToken;

    startBtn.classList.add("hidden");
    statusEl.textContent = "Playing (Scroll Locked Below)";
    statusEl.classList.remove("done", "paused");
    statusEl.classList.add("running");
    barEl.style.width = "10%";
    resultEl.innerHTML = "";
    lockBelowSection(sectionEl);

    // 1. Clip 1 (4s): Farmer in thought
    await playClip(0, 4, "Clip 1: Farmer in Thought", token);
    if (token !== runToken) return;
    barEl.style.width = "35%";

    // 2. Pause on Calendar (Previous week, everyday rain) until user clicks Plant Now or Wait
    await pauseForUserChoice(token);
    if (token !== runToken) return;

    // 3. Resume directly into Clip 2 (4s): Farmer plants seeds (no restart of Clip 1)
    await playClip(1, 4, "Clip 2: Farmer Plants Seeds", token);
    if (token !== runToken) return;
    barEl.style.width = "70%";

    // 4. Pop-up showing after a few days
    await showAfterDaysPopup(token);
    if (token !== runToken) return;
    barEl.style.width = "82%";

    // 5. Clip 3 (3s): Sudden drought ruining crops
    await playClip(2, 3, "Clip 3: Sudden Drought Ruining Crops", token);
    if (token !== runToken) return;

    clearAllTimers();
    hidePopups();
    unlockScrollGuard();

    barEl.style.width = "100%";
    statusEl.textContent = "Done";
    statusEl.classList.remove("running", "paused");
    statusEl.classList.add("done");
    resultEl.innerHTML = chosePlant ? SIM_DATA[id].plantedOutcome : SIM_DATA[id].waitedOutcome;
  }

  function resetSimulation() {
    stop(false);
    chosePlant = true;
    videos.forEach((v) => {
      v.currentTime = 0;
      v.classList.remove("active-clip");
    });
    placeholderEl.classList.remove("hidden");
    actTitleEl.textContent = id === "ghana" ? "Northern Ghana Field Scene" : "Zimbabwe Field Scene";
    statusEl.textContent = "Idle";
    statusEl.classList.remove("running", "paused", "done");
    barEl.style.width = "0%";
    resultEl.innerHTML = "";
  }

  startBtn.addEventListener("click", startSimulation);
  resetBtn.addEventListener("click", resetSimulation);

  plantBtn.addEventListener("click", () => {
    if (waitingForChoice) {
      resumeFromChoice(true);
    } else {
      chosePlant = true;
      startSimulation();
    }
  });

  waitBtn.addEventListener("click", () => {
    if (waitingForChoice) {
      resumeFromChoice(false);
    } else {
      chosePlant = false;
      startSimulation();
    }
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

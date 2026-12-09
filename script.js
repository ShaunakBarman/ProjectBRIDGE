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
   SEQUENCE:
   1. Start button in center -> clicked -> disappears
   2. Clip 1 (4s): Farmer in thought
   3. Pop-up 1: Calendar (Previous Week — Everyday Rain)
   4. Clip 2 (4s): Farmer plants seeds
   5. Pop-up 2: After a few days
   6. Clip 3 (3s): Sudden drought ruining crops
   ========================================================= */
const SIM_DATA = {
  ghana: {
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
      "<strong>Planted:</strong> Previous week showed everyday rain, farmer planted seeds, and after a few days sudden drought ruined the crops.",
    waitedOutcome:
      "<strong>Waited:</strong> Previous week showed everyday rain, followed a few days later by sudden drought ruining crops."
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
      "<strong>Planted:</strong> Previous week showed everyday rain, farmer planted seeds, and after a few days sudden drought ruined the crops.",
    waitedOutcome:
      "<strong>Waited:</strong> Previous week showed everyday rain, followed a few days later by sudden drought ruining crops."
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
  const clockEl = document.getElementById(`${id}Clock`);
  const placeholderEl = document.getElementById(`${id}Placeholder`);
  const actTitleEl = document.getElementById(`${id}ActTitle`);
  const rainPopupEl = document.getElementById(`${id}RainPopup`);
  const rainGridEl = document.getElementById(`${id}RainGrid`);
  const daysPopupEl = document.getElementById(`${id}DaysPopup`);
  const barEl = document.getElementById(`${id}ProgressBar`);
  const resultEl = document.getElementById(`${id}Result`);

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
  let barInterval = null;
  let lastChoice = "plant";

  function clearAllTimers() {
    timers.forEach((t) => clearTimeout(t));
    timers = [];
    if (barInterval) {
      clearInterval(barInterval);
      barInterval = null;
    }
  }

  function hidePopups() {
    rainPopupEl.classList.remove("visible");
    rainPopupEl.setAttribute("aria-hidden", "true");
    if (daysPopupEl) {
      daysPopupEl.classList.remove("visible");
      daysPopupEl.setAttribute("aria-hidden", "true");
    }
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

  function waitMs(ms, token) {
    return new Promise((resolve) => {
      const t = setTimeout(() => {
        if (token === runToken) resolve();
      }, ms);
      timers.push(t);
    });
  }

  function playClipForDuration(idx, durationSec, fallbackLabel, token) {
    return new Promise((resolve) => {
      if (token !== runToken) return;
      showClip(idx, fallbackLabel);

      const vid = videos[idx];
      let finished = false;

      const done = () => {
        if (finished) return;
        finished = true;
        vid.removeEventListener("ended", onEnded);
        clearTimeout(capTimer);
        if (token === runToken) resolve();
      };

      const onEnded = () => done();
      const capTimer = setTimeout(done, durationSec * 1000);
      timers.push(capTimer);

      if (ready[idx]) {
        vid.addEventListener("ended", onEnded);
      }
    });
  }

  function showCalendarPopup(token) {
    return new Promise((resolve) => {
      if (token !== runToken) return;
      videos.forEach((v) => v.pause());
      rainPopupEl.classList.add("visible");
      rainPopupEl.setAttribute("aria-hidden", "false");
      const t = setTimeout(() => {
        hidePopups();
        if (token === runToken) resolve();
      }, 2200);
      timers.push(t);
    });
  }

  function showAfterDaysPopup(token) {
    return new Promise((resolve) => {
      if (token !== runToken) return;
      videos.forEach((v) => v.pause());
      if (daysPopupEl) {
        daysPopupEl.classList.add("visible");
        daysPopupEl.setAttribute("aria-hidden", "false");
      } else {
        placeholderEl.classList.remove("hidden");
        actTitleEl.textContent = "After a Few Days...";
      }
      const t = setTimeout(() => {
        hidePopups();
        if (token === runToken) resolve();
      }, 1800);
      timers.push(t);
    });
  }

  function stop(keepStartHidden) {
    runToken++;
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
    const totalMs = 15000; // 4s clip1 + 2.2s calendar + 4s clip2 + 1.8s after days + 3s clip3
    const beganAt = performance.now();

    startBtn.classList.add("hidden");
    statusEl.textContent = "Playing";
    statusEl.classList.remove("done");
    statusEl.classList.add("running");
    resultEl.innerHTML = "";

    lockBelowSection(sectionEl);

    barInterval = setInterval(() => {
      if (token !== runToken) return;
      const elapsed = Math.min(totalMs, performance.now() - beganAt);
      clockEl.textContent = `${(elapsed / 1000).toFixed(1)}s`;
      barEl.style.width = `${(elapsed / totalMs) * 100}%`;
    }, 100);

    // 1. First clip (4s): Farmer in thought
    await playClipForDuration(0, 4, "Farmer in Thought", token);
    if (token !== runToken) return;

    // 2. Calendar pops up: Previous week, everyday rain
    await showCalendarPopup(token);
    if (token !== runToken) return;

    // 3. Second clip (4s): Farmer plants seeds
    await playClipForDuration(1, 4, "Farmer Plants Seeds", token);
    if (token !== runToken) return;

    // 4. Pop-up showing after a few days
    await showAfterDaysPopup(token);
    if (token !== runToken) return;

    // 5. Third clip (3s): Sudden drought ruining crops
    await playClipForDuration(2, 3, "Sudden Drought Ruining Crops", token);
    if (token !== runToken) return;

    clearAllTimers();
    hidePopups();
    unlockScrollGuard();

    clockEl.textContent = "Done";
    barEl.style.width = "100%";
    statusEl.textContent = "Done";
    statusEl.classList.remove("running");
    statusEl.classList.add("done");
    resultEl.innerHTML =
      lastChoice === "wait" ? SIM_DATA[id].waitedOutcome : SIM_DATA[id].plantedOutcome;
  }

  function resetSimulation() {
    stop(false);
    videos.forEach((v) => {
      v.currentTime = 0;
      v.classList.remove("active-clip");
    });
    placeholderEl.classList.remove("hidden");
    actTitleEl.textContent = id === "ghana" ? "Northern Ghana" : "Zimbabwe";
    statusEl.textContent = "Idle";
    statusEl.classList.remove("running", "done");
    clockEl.textContent = "0.0s";
    barEl.style.width = "0%";
    resultEl.innerHTML = "";
  }

  startBtn.addEventListener("click", startSimulation);
  resetBtn.addEventListener("click", resetSimulation);
  closePopupBtn.addEventListener("click", hidePopups);

  plantBtn.addEventListener("click", () => {
    lastChoice = "plant";
    startSimulation();
  });

  waitBtn.addEventListener("click", () => {
    lastChoice = "wait";
    startSimulation();
  });

  return { stop, resetSimulation };
}

controllers.ghana = initSimulation("ghana");
controllers.zimbabwe = initSimulation("zimbabwe");

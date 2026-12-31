(() => {
  "use strict";

  const TRACKED_YEAR = 2026;
  const NEXT_YEAR = TRACKED_YEAR + 1;
  const REFRESH_INTERVAL_MS = 16;

  const regions = [
    { id: "india", name: "India", location: "New Delhi, India", zone: "Asia/Kolkata" },
    { id: "dubai", name: "Dubai", location: "Dubai, United Arab Emirates", zone: "Asia/Dubai" },
    { id: "singapore", name: "Singapore", location: "Singapore", zone: "Asia/Singapore" },
    { id: "tokyo", name: "Tokyo", location: "Tokyo, Japan", zone: "Asia/Tokyo" },
    { id: "uk", name: "United Kingdom", location: "London, United Kingdom", zone: "Europe/London" },
    { id: "germany", name: "Germany", location: "Berlin, Germany", zone: "Europe/Berlin" },
    { id: "new-york", name: "New York", location: "New York, United States", zone: "America/New_York" },
    { id: "california", name: "California", location: "Los Angeles, United States", zone: "America/Los_Angeles" },
    { id: "sydney", name: "Sydney", location: "Sydney, Australia", zone: "Australia/Sydney" },
    { id: "auckland", name: "Auckland", location: "Auckland, New Zealand", zone: "Pacific/Auckland" }
  ];

  const navigationGroups = [
    { label: "ASIA & GULF", ids: ["india", "dubai", "singapore", "tokyo"] },
    { label: "EUROPE", ids: ["uk", "germany"] },
    { label: "AMERICAS", ids: ["new-york", "california"] },
    { label: "OCEANIA", ids: ["sydney", "auckland"] }
  ];

  const byId = new Map(regions.map(region => [region.id, region]));
  const offsetFormatters = new Map();
  const timeFormatters = new Map();
  const dateFormatters = new Map();
  let selectedId = "india";

  const ui = {
    appShell: document.querySelector(".app-shell"),
    fullscreenStage: document.getElementById("fullscreenStage"),
    fullscreenCountry: document.getElementById("fullscreenCountry"),
    fullscreenClock: document.getElementById("fullscreenClock"),
    fullscreenHours: document.getElementById("fullscreenHours"),
    fullscreenMinutes: document.getElementById("fullscreenMinutes"),
    fullscreenSeconds: document.getElementById("fullscreenSeconds"),
    fullscreenMilliseconds: document.getElementById("fullscreenMilliseconds"),
    fullscreenPercent: document.getElementById("fullscreenPercent"),
    fullscreenProgressFill: document.getElementById("fullscreenProgressFill"),
    fullscreenExit: document.getElementById("fullscreenExit"),
    fullscreenToggle: document.getElementById("fullscreenToggle"),
    fullscreenLabel: document.querySelector(".fullscreen-label"),
    focus: document.getElementById("focusPanel"),
    mobilePicker: document.getElementById("mobileCountryPicker"),
    mobileSelectedName: document.getElementById("mobileSelectedName"),
    selectedName: document.getElementById("selectedName"),
    selectedLocation: document.getElementById("selectedLocation"),
    selectedZone: document.getElementById("selectedZone"),
    selectedTime: document.getElementById("selectedTime"),
    selectedDate: document.getElementById("selectedDate"),
    countdownView: document.getElementById("countdownView"),
    countdownOverline: document.getElementById("countdownOverline"),
    countdownStatus: document.getElementById("countdownStatus"),
    phaseChip: document.getElementById("phaseChip"),
    hours: document.getElementById("hours"),
    minutes: document.getElementById("minutes"),
    seconds: document.getElementById("seconds"),
    milliseconds: document.getElementById("milliseconds"),
    urgencyFill: document.getElementById("urgencyFill"),
    urgencyHint: document.getElementById("urgencyHint"),
    celebrationView: document.getElementById("celebrationView"),
    personalMessage: document.getElementById("personalMessage"),
    yearPercent: document.getElementById("yearPercent"),
    yearProgress: document.getElementById("yearProgress"),
    yearProgressFill: document.getElementById("yearProgressFill"),
    progressCaption: document.getElementById("progressCaption"),
    elapsedMeta: document.getElementById("elapsedMeta")
  };

  function getOffsetFormatter(timeZone) {
    if (!offsetFormatters.has(timeZone)) {
      offsetFormatters.set(timeZone, new Intl.DateTimeFormat("en-GB", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
      }));
    }
    return offsetFormatters.get(timeZone);
  }

  function getTimezoneOffsetMs(instant, timeZone) {
    const parts = getOffsetFormatter(timeZone).formatToParts(new Date(instant));
    const values = {};
    for (const part of parts) {
      if (part.type !== "literal") values[part.type] = Number(part.value);
    }
    const localAsUtc = Date.UTC(values.year, values.month - 1, values.day, values.hour, values.minute, values.second);
    return localAsUtc - Math.floor(instant / 1000) * 1000;
  }

  function localNewYearUtc(year, timeZone) {
    const localMidnightAsUtc = Date.UTC(year, 0, 1);
    let candidate = localMidnightAsUtc;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const corrected = localMidnightAsUtc - getTimezoneOffsetMs(candidate, timeZone);
      if (corrected === candidate) break;
      candidate = corrected;
    }
    return candidate;
  }

  function formatterFor(cache, timeZone, options) {
    if (!cache.has(timeZone)) {
      cache.set(timeZone, new Intl.DateTimeFormat("en-US", { timeZone, ...options }));
    }
    return cache.get(timeZone);
  }

  function formatLocalTime(timeZone, instant) {
    return formatterFor(timeFormatters, timeZone, {
      hour: "2-digit", minute: "2-digit", second: "2-digit",
      hourCycle: "h23", timeZoneName: "short"
    }).format(new Date(instant));
  }

  function formatNavTime(timeZone, instant) {
    const key = "nav:" + timeZone;
    if (!timeFormatters.has(key)) {
      timeFormatters.set(key, new Intl.DateTimeFormat("en-GB", {
        timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23"
      }));
    }
    return timeFormatters.get(key).format(new Date(instant));
  }

  function formatLocalDate(timeZone, instant) {
    return formatterFor(dateFormatters, timeZone, {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    }).format(new Date(instant));
  }

  function pad(value, length = 2) {
    return String(value).padStart(length, "0");
  }

  function setText(element, value) {
    if (element && element.textContent !== value) element.textContent = value;
  }

  function splitRemaining(milliseconds) {
    const whole = Math.max(0, Math.floor(milliseconds));
    return {
      hours: Math.floor(whole / 3600000),
      minutes: Math.floor((whole % 3600000) / 60000),
      seconds: Math.floor((whole % 60000) / 1000),
      millis: whole % 1000
    };
  }

  function yearProgress(now, start, end) {
    return Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
  }

  function getPhase(remaining, complete) {
    if (complete) return "complete";
    if (remaining <= 10000) return "phase-10s";
    if (remaining <= 60000) return "phase-60s";
    if (remaining <= 600000) return "phase-10m";
    return "normal";
  }

  function phaseCopy(phase) {
    const copy = {
      normal: {
        overline: "COUNTING DOWN TO 2027",
        status: "A new year is approaching.",
        chip: "INCOMING",
        hint: "THE FINAL HOURS OF 2026"
      },
      "phase-10m": {
        overline: "THE FINAL TEN MINUTES",
        status: "The final stretch begins now.",
        chip: "10 MINUTES",
        hint: "THE LAST TEN MINUTES"
      },
      "phase-60s": {
        overline: "THE FINAL SIXTY SECONDS",
        status: "Every second matters now.",
        chip: "60 SECONDS",
        hint: "ONE MINUTE TO MIDNIGHT"
      },
      "phase-10s": {
        overline: "THE FINAL TEN SECONDS",
        status: "Get ready. Midnight is here.",
        chip: "10 SECONDS",
        hint: "THE MOMENT IS ALMOST HERE"
      },
      complete: {
        overline: "WELCOME TO 2027",
        status: "A new year has arrived.",
        chip: "2027",
        hint: "A NEW CHAPTER BEGINS"
      }
    };
    return copy[phase];
  }

  function getFullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function syncFullscreenControl() {
    const active = Boolean(getFullscreenElement()) || document.body.classList.contains("focus-mode");
    ui.fullscreenStage.hidden = !active;
    ui.fullscreenToggle.setAttribute("aria-pressed", String(active));
    ui.fullscreenToggle.setAttribute("aria-label", active ? "Exit full screen view" : "Enter full screen view");
    ui.fullscreenToggle.title = active ? "Exit full screen view (Esc)" : "Enter full screen view";
    setText(ui.fullscreenLabel, active ? "EXIT VIEW" : "FULL VIEW");
  }

  async function toggleFullscreen() {
    const currentFullscreen = getFullscreenElement();
    if (currentFullscreen) {
      const exitFullscreen = document.exitFullscreen || document.webkitExitFullscreen;
      if (exitFullscreen) {
        try {
          await exitFullscreen.call(document);
        } catch (error) {
          document.body.classList.add("focus-mode");
        }
      }
      syncFullscreenControl();
      return;
    }

    if (document.body.classList.contains("focus-mode")) {
      document.body.classList.remove("focus-mode");
      syncFullscreenControl();
      return;
    }

    const requestFullscreen = ui.appShell.requestFullscreen || ui.appShell.webkitRequestFullscreen;
    if (!requestFullscreen) {
      document.body.classList.add("focus-mode");
      syncFullscreenControl();
      return;
    }

    try {
      const result = requestFullscreen === ui.appShell.requestFullscreen
        ? requestFullscreen.call(ui.appShell, { navigationUI: "hide" })
        : requestFullscreen.call(ui.appShell);
      if (result && typeof result.then === "function") await result;
      document.body.classList.remove("focus-mode");
    } catch (error) {
      // Some mobile browsers do not allow document fullscreen; use the in-page focus view.
      document.body.classList.add("focus-mode");
    }
    syncFullscreenControl();
  }

  function handleFullscreenChange() {
    if (getFullscreenElement()) document.body.classList.remove("focus-mode");
    syncFullscreenControl();
  }

  function buildNavigation(containerId) {
    const container = document.getElementById(containerId);
    for (const group of navigationGroups) {
      const section = document.createElement("section");
      section.className = "country-group";

      const heading = document.createElement("h3");
      heading.className = "group-label";
      heading.textContent = group.label;
      section.appendChild(heading);

      const list = document.createElement("div");
      list.className = "country-list";

      for (const id of group.ids) {
        const region = byId.get(id);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "country-tab";
        button.dataset.region = id;
        button.setAttribute("aria-current", id === selectedId ? "page" : "false");
        button.innerHTML =
          '<span class="country-tab-copy"><strong class="country-tab-name"></strong><small class="country-tab-location"></small></span>' +
          '<span class="country-tab-status"><strong class="country-tab-clock">--:--</strong><small class="country-tab-remaining">--:--:--</small></span>';
        button.querySelector(".country-tab-name").textContent = region.name;
        button.querySelector(".country-tab-location").textContent = region.location;
        list.appendChild(button);
        region.navButtons = region.navButtons || [];
        region.navButtons.push(button);
      }

      section.appendChild(list);
      container.appendChild(section);
    }

    container.addEventListener("click", event => {
      const button = event.target.closest(".country-tab");
      if (!button) return;
      selectRegion(button.dataset.region);
    });
  }

  function selectRegion(id) {
    if (!byId.has(id)) return;
    selectedId = id;
    const region = byId.get(id);
    setText(ui.mobileSelectedName, region.name);
    ui.mobilePicker.open = false;

    for (const item of regions) {
      for (const button of item.navButtons || []) {
        const active = item.id === selectedId;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-current", active ? "page" : "false");
      }
    }

    renderFocus(region, Date.now());
  }

  function updateRegion(region, now) {
    const remaining = Math.max(0, region.end - now);
    const complete = now >= region.end;
    const phase = getPhase(remaining, complete);
    const parts = splitRemaining(remaining);
    region.remaining = remaining;
    region.complete = complete;
    region.phase = phase;

    if (region.lastSecond !== Math.floor(now / 1000)) {
      for (const button of region.navButtons || []) {
        setText(button.querySelector(".country-tab-clock"), formatNavTime(region.zone, now));
      }
      region.lastSecond = Math.floor(now / 1000);
    }

    let remainingLabel;
    if (complete) remainingLabel = "2027 · LIVE";
    else if (phase === "phase-10s") remainingLabel = "10 SEC";
    else if (phase === "phase-60s") remainingLabel = "60 SEC";
    else if (phase === "phase-10m") remainingLabel = "10 MIN";
    else remainingLabel = pad(parts.hours) + ":" + pad(parts.minutes) + ":" + pad(parts.seconds);

    for (const button of region.navButtons || []) {
      setText(button.querySelector(".country-tab-remaining"), remainingLabel);
      button.classList.toggle("is-complete", complete);
      button.classList.toggle("phase-10m", phase === "phase-10m");
      button.classList.toggle("phase-60s", phase === "phase-60s");
      button.classList.toggle("phase-10s", phase === "phase-10s");
    }
  }

  function renderFocus(region, now) {
    const remaining = Math.max(0, region.end - now);
    const complete = now >= region.end;
    const parts = splitRemaining(remaining);
    const percent = yearProgress(now, region.start, region.end);
    const phase = getPhase(remaining, complete);
    const copy = phaseCopy(phase);

    setText(ui.selectedName, region.name);
    setText(ui.selectedLocation, region.location);
    setText(ui.selectedZone, "IANA TIME ZONE · " + region.zone);
    if (region.lastFocusSecond !== Math.floor(now / 1000)) {
      setText(ui.selectedTime, formatLocalTime(region.zone, now));
      setText(ui.selectedDate, formatLocalDate(region.zone, now));
      region.lastFocusSecond = Math.floor(now / 1000);
    }
    setText(ui.countdownOverline, copy.overline);
    setText(ui.countdownStatus, copy.status);
    setText(ui.phaseChip, copy.chip);
    setText(ui.urgencyHint, copy.hint);
    setText(ui.hours, pad(parts.hours));
    setText(ui.minutes, pad(parts.minutes));
    setText(ui.seconds, pad(parts.seconds));
    setText(ui.milliseconds, pad(parts.millis, 3));
    setText(ui.yearPercent, percent.toFixed(10) + "%");
    setText(ui.fullscreenCountry, region.name);
    setText(ui.fullscreenClock, formatNavTime(region.zone, now));
    setText(ui.fullscreenHours, pad(parts.hours));
    setText(ui.fullscreenMinutes, pad(parts.minutes));
    setText(ui.fullscreenSeconds, pad(parts.seconds));
    setText(ui.fullscreenMilliseconds, pad(parts.millis, 3));
    setText(ui.fullscreenPercent, percent.toFixed(10) + "%");
    ui.fullscreenProgressFill.style.width = percent + "%";
    ui.fullscreenStage.classList.toggle("phase-10m", phase === "phase-10m");
    ui.fullscreenStage.classList.toggle("phase-60s", phase === "phase-60s");
    ui.fullscreenStage.classList.toggle("phase-10s", phase === "phase-10s");
    ui.fullscreenStage.classList.toggle("is-complete", complete);
    setText(ui.progressCaption, complete ? "2026 is complete in this time zone" : "A whole year, measured in real time");
    setText(ui.elapsedMeta, phase === "complete" ? "2027 HAS BEGUN HERE" : "LOCAL YEAR PROGRESS");

    ui.urgencyFill.style.width = (complete ? 100 : Math.max(0, Math.min(100, (600000 - Math.min(600000, remaining)) / 600000 * 100))) + "%";
    ui.yearProgressFill.style.width = percent + "%";
    ui.yearProgress.setAttribute("aria-valuenow", percent.toFixed(10));

    const arriving = complete && now - region.end < 5000;
    ui.focus.classList.toggle("phase-10m", phase === "phase-10m");
    ui.focus.classList.toggle("phase-60s", phase === "phase-60s");
    ui.focus.classList.toggle("phase-10s", phase === "phase-10s");
    ui.focus.classList.toggle("is-complete", complete && !arriving);
    ui.focus.classList.toggle("is-arrival", arriving);
    ui.focus.classList.toggle("is-message", complete && !arriving);
    document.body.classList.toggle("phase-10m", phase === "phase-10m");
    document.body.classList.toggle("phase-60s", phase === "phase-60s");
    document.body.classList.toggle("phase-10s", phase === "phase-10s");

    ui.countdownView.hidden = complete;
    ui.celebrationView.hidden = !complete;
    if (complete) {
      ui.celebrationView.classList.toggle("is-arriving", arriving);
      ui.celebrationView.classList.toggle("is-message", !arriving);
      ui.personalMessage.hidden = arriving;
      document.title = "Happy New Year 2027 — " + region.name + " | Midnight";
    } else {
      document.title = "Midnight — " + region.name + " · 2026 to 2027";
    }
  }

  function tick() {
    const now = Date.now();
    for (const region of regions) updateRegion(region, now);
    renderFocus(byId.get(selectedId), now);
  }

  function boot() {
    for (const region of regions) {
      region.start = localNewYearUtc(TRACKED_YEAR, region.zone);
      region.end = localNewYearUtc(NEXT_YEAR, region.zone);
      region.lastSecond = -1;
    }

    buildNavigation("desktopCountryNav");
    buildNavigation("mobileCountryNav");
    ui.fullscreenToggle.addEventListener("click", toggleFullscreen);
    ui.fullscreenExit.addEventListener("click", toggleFullscreen);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && document.body.classList.contains("focus-mode")) {
        document.body.classList.remove("focus-mode");
        syncFullscreenControl();
      }
    });
    syncFullscreenControl();
    selectRegion(selectedId);
    tick();
    window.setInterval(tick, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", tick);
  }

  boot();
})();
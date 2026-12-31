(() => {
  "use strict";

  const TRACKED_YEAR = 2026;
  const NEXT_YEAR = TRACKED_YEAR + 1;
  const REFRESH_INTERVAL_MS = 16;

  const regions = [
    { id: "india", name: "India", location: "New Delhi, India", zone: "Asia/Kolkata" },
    { id: "nepal", name: "Nepal", location: "Kathmandu, Nepal", zone: "Asia/Kathmandu" },
    { id: "dubai", name: "Dubai", location: "Dubai, United Arab Emirates", zone: "Asia/Dubai" },
    { id: "thailand", name: "Thailand", location: "Bangkok, Thailand", zone: "Asia/Bangkok" },
    { id: "singapore", name: "Singapore", location: "Singapore", zone: "Asia/Singapore" },
    { id: "japan", name: "Japan", location: "Tokyo, Japan", zone: "Asia/Tokyo" },
    { id: "south-korea", name: "South Korea", location: "Seoul, South Korea", zone: "Asia/Seoul" },
    { id: "uk", name: "United Kingdom", location: "London, United Kingdom", zone: "Europe/London" },
    { id: "germany", name: "Germany", location: "Berlin, Germany", zone: "Europe/Berlin" },
    { id: "france", name: "France", location: "Paris, France", zone: "Europe/Paris" },
    { id: "egypt", name: "Egypt", location: "Cairo, Egypt", zone: "Africa/Cairo" },
    { id: "kenya", name: "Kenya", location: "Nairobi, Kenya", zone: "Africa/Nairobi" },
    { id: "new-york", name: "New York", location: "New York, United States", zone: "America/New_York" },
    { id: "california", name: "California", location: "Los Angeles, United States", zone: "America/Los_Angeles" },
    { id: "brazil", name: "Brazil", location: "São Paulo, Brazil", zone: "America/Sao_Paulo" },
    { id: "sydney", name: "Sydney", location: "Sydney, Australia", zone: "Australia/Sydney" },
    { id: "auckland", name: "Auckland", location: "Auckland, New Zealand", zone: "Pacific/Auckland" }
  ];

  const navigationGroups = [
    { label: "ASIA & GULF", ids: ["india", "nepal", "dubai", "thailand", "singapore", "japan", "south-korea"] },
    { label: "EUROPE", ids: ["uk", "germany", "france"] },
    { label: "AFRICA", ids: ["egypt", "kenya"] },
    { label: "AMERICAS", ids: ["new-york", "california", "brazil"] },
    { label: "OCEANIA", ids: ["sydney", "auckland"] }
  ];

  const byId = new Map(regions.map(region => [region.id, region]));
  const offsetFormatters = new Map();
  const timeFormatters = new Map();
  const dateFormatters = new Map();
  let selectedId = "india";

  const ui = {
    appShell: document.querySelector(".app-shell"),
    shareButton: document.getElementById("shareCountryButton"),
    shareToast: document.getElementById("shareToast"),
    countryPulse: document.getElementById("countryPulse"),
    fireworksCanvas: document.getElementById("fireworksCanvas"),
    fullscreenFireworks: document.getElementById("fullscreenFireworks"),
    fullscreenStage: document.getElementById("fullscreenStage"),
    fullscreenCountry: document.getElementById("fullscreenCountry"),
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

  function setDigit(element, value) {
    const next = String(value);
    if (!element || element.textContent === next) return;
    element.textContent = next;
    element.classList.remove("digit-tick");
    void element.offsetWidth;
    element.classList.add("digit-tick");
  }

  function rememberCountry(id) {
    try {
      window.localStorage.setItem("midnight:last-country", id);
    } catch (error) {
      // Storage may be blocked; country selection still works for this visit.
    }
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get("country") !== id) {
        url.searchParams.set("country", id);
        window.history.replaceState({}, "", url);
      }
    } catch (error) {
      // URL updates are optional in restricted embedded browsers.
    }
  }

  function initialCountry() {
    try {
      const requested = new URLSearchParams(window.location.search).get("country");
      if (byId.has(requested)) return requested;
    } catch (error) {
      // Continue with the remembered country if URL parsing is unavailable.
    }
    try {
      const remembered = window.localStorage.getItem("midnight:last-country");
      if (byId.has(remembered)) return remembered;
    } catch (error) {
      // Storage may be blocked.
    }
    return "india";
  }

  function showShareToast(message) {
    setText(ui.shareToast, message);
    ui.shareToast.hidden = false;
    ui.shareToast.classList.remove("is-visible");
    void ui.shareToast.offsetWidth;
    ui.shareToast.classList.add("is-visible");
    window.clearTimeout(showShareToast.timeoutId);
    showShareToast.timeoutId = window.setTimeout(() => {
      ui.shareToast.classList.remove("is-visible");
      ui.shareToast.hidden = true;
    }, 2400);
  }

  async function shareCurrentCountry() {
    const region = byId.get(selectedId);
    const url = new URL(window.location.href);
    url.searchParams.set("country", region.id);
    const shareData = {
      title: region.name + " — Midnight countdown",
      text: "Follow " + region.name + "'s live countdown to 2027.",
      url: url.toString()
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        if (error && error.name !== "AbortError") showShareToast("Could not open the share sheet");
      }
      return;
    }

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareData.url);
      } else {
        const field = document.createElement("textarea");
        field.value = shareData.url;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand("copy");
        field.remove();
        if (!copied) throw new Error("Clipboard copy was unavailable");
      }
      showShareToast("Countdown link copied");
    } catch (error) {
      showShareToast("Sharing is unavailable in this browser");
    }
  }

  function startFireworks(canvas) {
    if (!canvas || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return false;
    const bounds = canvas.getBoundingClientRect();
    if (bounds.width < 2 || bounds.height < 2) return false;

    const context = canvas.getContext("2d");
    if (!context) return false;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    const width = bounds.width;
    const height = bounds.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const particles = [];
    const shockwaves = [];
    const palette = [188, 198, 211, 224, 267, 340, 43, 52];
    const beganAt = performance.now();
    let burstIndex = 0;
    let nextBurstAt = 0;

    function burst() {
      const centerX = width * (0.13 + Math.random() * 0.74);
      const centerY = height * (0.15 + Math.random() * 0.43);
      const hue = palette[Math.floor(Math.random() * palette.length)];
      const count = 72 + Math.floor(Math.random() * 30);
      shockwaves.push({ x: centerX, y: centerY, radius: 3, life: 28, hue });

      // The main firework pop: a bright radial spray with longer, glowing trails.
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
        const speed = 1.9 + Math.random() * 4.0;
        particles.push({
          x: centerX, y: centerY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 54 + Math.random() * 34,
          maxLife: 88,
          age: 0,
          hue: hue + (Math.random() - 0.5) * 26,
          size: 1.05 + Math.random() * 1.65,
          crackle: Math.random() < 0.24,
          crackled: false
        });
      }

      // Short-lived secondary sparks create the crisp firecracker crackle.
      const crackerCount = 20 + Math.floor(Math.random() * 20);
      for (let i = 0; i < crackerCount; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.4 + Math.random() * 3.4;
        particles.push({
          x: centerX + (Math.random() - 0.5) * 8,
          y: centerY + (Math.random() - 0.5) * 8,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 17 + Math.random() * 17,
          maxLife: 34,
          age: 0,
          hue: hue + (Math.random() - 0.5) * 42,
          size: 0.65 + Math.random() * 1.0,
          crackle: false,
          crackled: true
        });
      }
    }

    function draw(timestamp) {
      const elapsed = timestamp - beganAt;
      context.clearRect(0, 0, width, height);

      if (elapsed >= nextBurstAt && burstIndex < 6) {
        burst();
        burstIndex += 1;
        nextBurstAt += 540 + Math.random() * 150;
      }

      context.save();
      context.globalCompositeOperation = "lighter";

      for (let i = shockwaves.length - 1; i >= 0; i -= 1) {
        const wave = shockwaves[i];
        wave.radius += 2.15;
        wave.life -= 1;
        if (wave.life <= 0) {
          shockwaves.splice(i, 1);
          continue;
        }
        context.beginPath();
        context.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
        context.strokeStyle = "hsla(" + wave.hue + ", 100%, 82%, " + (wave.life / 28) * 0.72 + ")";
        context.lineWidth = 1.5;
        context.shadowColor = "hsla(" + wave.hue + ", 100%, 72%, .8)";
        context.shadowBlur = 15;
        context.stroke();
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const particle = particles[i];
        particle.age += 1;

        // A few stars split into tiny secondary pops, like a firecracker fizz.
        if (particle.crackle && !particle.crackled && particle.age >= 14) {
          particle.crackled = true;
          for (let spark = 0; spark < 3; spark += 1) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 0.8 + Math.random() * 2.0;
            particles.push({
              x: particle.x, y: particle.y,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed,
              life: 12 + Math.random() * 12,
              maxLife: 24,
              age: 0,
              hue: particle.hue + (Math.random() - 0.5) * 22,
              size: 0.55 + Math.random() * 0.65,
              crackle: false,
              crackled: true
            });
          }
        }

        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vx *= 0.982;
        particle.vy = particle.vy * 0.982 + 0.035;
        particle.life -= 1;

        if (particle.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        const alpha = Math.min(1, particle.life / 13) * Math.min(1, particle.life / particle.maxLife * 1.8);
        const glow = "hsla(" + particle.hue + ", 100%, 72%, " + alpha + ")";
        context.beginPath();
        context.moveTo(particle.x, particle.y);
        context.lineTo(particle.x - particle.vx * 2.6, particle.y - particle.vy * 2.6);
        context.strokeStyle = glow;
        context.lineWidth = Math.max(0.7, particle.size * 0.9);
        context.shadowColor = glow;
        context.shadowBlur = 12;
        context.stroke();

        context.beginPath();
        context.fillStyle = "hsla(" + particle.hue + ", 100%, 84%, " + alpha + ")";
        context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();

      if (elapsed < 5200 || particles.length || shockwaves.length) {
        window.requestAnimationFrame(draw);
      } else {
        context.clearRect(0, 0, width, height);
      }
    }

    window.requestAnimationFrame(draw);
    return true;
  }

  function triggerMidnightEffects(region, now) {
    const elapsed = now - region.end;
    if (elapsed < 0 || elapsed >= 5000) return;
    const fullscreenActive = Boolean(getFullscreenElement()) || document.body.classList.contains("focus-mode");
    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    // Each presentation has its own canvas, so switching views during the arrival
    // window can still show the same country's fireworks in the newly visible view.
    if (fullscreenActive && !region.fullscreenFireworksShown) {
      if (startFireworks(ui.fullscreenFireworks)) region.fullscreenFireworksShown = true;
    } else if (!fullscreenActive && !region.mainFireworksShown) {
      if (startFireworks(ui.fireworksCanvas)) region.mainFireworksShown = true;
    }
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
    rememberCountry(id);
    setText(ui.mobileSelectedName, region.name);
    ui.shareButton.title = "Share " + region.name + " countdown";
    ui.shareButton.setAttribute("aria-label", "Share " + region.name + " countdown");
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

  function isEditableTarget(target) {
    return Boolean(target && (
      target.isContentEditable ||
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.tagName === "SELECT"
    ));
  }

  function handleKeyboard(event) {
    if (event.key === "Escape" && document.body.classList.contains("focus-mode")) {
      document.body.classList.remove("focus-mode");
      syncFullscreenControl();
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || isEditableTarget(event.target)) return;

    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const currentIndex = regions.findIndex(region => region.id === selectedId);
      const direction = event.key === "ArrowRight" ? 1 : -1;
      const nextIndex = (currentIndex + direction + regions.length) % regions.length;
      selectRegion(regions[nextIndex].id);
      return;
    }

    if (event.key.toLowerCase() === "f" && !event.repeat) {
      event.preventDefault();
      toggleFullscreen();
    }
  }

  function bindSwipeNavigation() {
    for (const surface of [ui.focus, ui.fullscreenStage]) {
      let start = null;
      surface.style.touchAction = "pan-y";
      surface.addEventListener("pointerdown", event => {
        if (event.pointerType !== "touch" || isEditableTarget(event.target)) return;
        if (event.target.closest && event.target.closest("button, a, input, textarea, select")) return;
        start = { x: event.clientX, y: event.clientY, id: event.pointerId };
      });
      surface.addEventListener("pointerup", event => {
        if (!start || event.pointerId !== start.id) return;
        const deltaX = event.clientX - start.x;
        const deltaY = event.clientY - start.y;
        start = null;
        if (Math.abs(deltaX) < 55 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;
        const currentIndex = regions.findIndex(region => region.id === selectedId);
        const direction = deltaX < 0 ? 1 : -1;
        const nextIndex = (currentIndex + direction + regions.length) % regions.length;
        selectRegion(regions[nextIndex].id);
      });
      surface.addEventListener("pointercancel", () => { start = null; });
    }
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
    setDigit(ui.hours, pad(parts.hours));
    setDigit(ui.minutes, pad(parts.minutes));
    setDigit(ui.seconds, pad(parts.seconds));
    setText(ui.milliseconds, pad(parts.millis, 3));
    setText(ui.yearPercent, percent.toFixed(10) + "%");
    setText(ui.fullscreenCountry, region.name);
    setDigit(ui.fullscreenHours, pad(parts.hours));
    setDigit(ui.fullscreenMinutes, pad(parts.minutes));
    setDigit(ui.fullscreenSeconds, pad(parts.seconds));
    setText(ui.fullscreenMilliseconds, pad(parts.millis, 3));
    setText(ui.fullscreenPercent, percent.toFixed(10) + "%");
    ui.fullscreenProgressFill.style.width = percent + "%";
    ui.fullscreenStage.classList.toggle("phase-10m", phase === "phase-10m");
    ui.fullscreenStage.classList.toggle("phase-60s", phase === "phase-60s");
    ui.fullscreenStage.classList.toggle("phase-10s", phase === "phase-10s");
    ui.fullscreenStage.classList.toggle("is-complete", complete);
    ui.fullscreenStage.classList.toggle("is-arrival", complete && now - region.end < 5000);
    setText(ui.progressCaption, complete ? "2026 is complete in this time zone" : "A whole year, measured in real time");
    setText(ui.elapsedMeta, phase === "complete" ? "2027 HAS BEGUN HERE" : "LOCAL YEAR PROGRESS");

    ui.urgencyFill.style.width = (complete ? 100 : Math.max(0, Math.min(100, (600000 - Math.min(600000, remaining)) / 600000 * 100))) + "%";
    ui.yearProgressFill.style.width = percent + "%";
    ui.yearProgress.setAttribute("aria-valuenow", percent.toFixed(10));

    const arriving = complete && now - region.end < 5000;
    ui.focus.classList.toggle("phase-10m", phase === "phase-10m");
    ui.focus.classList.toggle("phase-60s", phase === "phase-60s");
    ui.focus.classList.toggle("phase-10s", phase === "phase-10s");
    ui.countryPulse.classList.toggle("phase-10m", phase === "phase-10m");
    ui.countryPulse.classList.toggle("phase-60s", phase === "phase-60s");
    ui.countryPulse.classList.toggle("phase-10s", phase === "phase-10s");
    ui.countryPulse.classList.toggle("is-complete", complete);
    ui.focus.classList.toggle("is-complete", complete && !arriving);
    ui.focus.classList.toggle("is-arrival", arriving);
    ui.focus.classList.toggle("is-message", complete && !arriving);
    document.body.classList.toggle("phase-10m", phase === "phase-10m");
    document.body.classList.toggle("phase-60s", phase === "phase-60s");
    document.body.classList.toggle("phase-10s", phase === "phase-10s");

    ui.countdownView.hidden = complete;
    ui.celebrationView.hidden = !complete;
    if (complete) {
      triggerMidnightEffects(region, now);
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

    selectedId = initialCountry();
    buildNavigation("desktopCountryNav");
    buildNavigation("mobileCountryNav");
    ui.shareButton.addEventListener("click", shareCurrentCountry);
    ui.fullscreenToggle.addEventListener("click", toggleFullscreen);
    ui.fullscreenExit.addEventListener("click", toggleFullscreen);
    document.addEventListener("keydown", handleKeyboard);
    bindSwipeNavigation();
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    syncFullscreenControl();
    selectRegion(selectedId);
    tick();
    window.setInterval(tick, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", tick);
  }

  boot();
})();
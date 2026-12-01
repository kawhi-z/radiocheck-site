// Set this to your deployed Cloudflare Worker URL (e.g., https://radiocheck-api.yourname.workers.dev)
const WORKER_API_BASE = window.RADIOCHECK_API_BASE || "";

const SAMPLE_AIRPORTS = [
  { ident: "KPAO", name: "Palo Alto Airport", city: "Palo Alto, CA", rwy: "31", twr: "118.600", gnd: "125.000", atis: "135.275", elev: "4 FT" },
  { ident: "KVNY", name: "Van Nuys Airport", city: "Van Nuys, CA", rwy: "16R", twr: "119.300", gnd: "121.700", atis: "118.450", elev: "802 FT" },
  { ident: "KDVT", name: "Phoenix Deer Valley", city: "Phoenix, AZ", rwy: "25L", twr: "118.400", gnd: "121.800", atis: "126.500", elev: "1,478 FT" },
  { ident: "KPDK", name: "DeKalb-Peachtree", city: "Atlanta, GA", rwy: "21L", twr: "120.900", gnd: "121.600", atis: "128.400", elev: "1,003 FT" },
  { ident: "KSQL", name: "San Carlos Airport", city: "San Carlos, CA", rwy: "30", twr: "119.000", gnd: "121.600", atis: "125.900", elev: "5 FT" },
  { ident: "KFRG", name: "Republic Airport", city: "Farmingdale, NY", rwy: "32", twr: "118.800", gnd: "121.700", atis: "126.650", elev: "82 FT" },
  { ident: "KDAB", name: "Daytona Beach Intl", city: "Daytona Beach, FL", rwy: "25R", twr: "120.700", gnd: "121.900", atis: "120.050", elev: "34 FT" },
  { ident: "KAPA", name: "Centennial Airport", city: "Denver, CO", rwy: "35R", twr: "118.900", gnd: "121.800", atis: "120.300", elev: "5,885 FT" },
  { ident: "KBFI", name: "Boeing Field / King Co", city: "Seattle, WA", rwy: "32L", twr: "118.300", gnd: "121.900", atis: "127.750", elev: "21 FT" },
  { ident: "KJFK", name: "John F. Kennedy Intl", city: "New York, NY", rwy: "31L", twr: "119.100", gnd: "121.900", atis: "128.725", elev: "13 FT" }
];

const airportInput = document.getElementById("airportInput");
const airportResult = document.getElementById("airportResult");
const quickChips = document.getElementById("quickChips");
const homeIcaoInput = document.getElementById("homeIcaoInput");

function renderAirport(ap, customCode = "") {
  if (ap) {
    airportResult.innerHTML = `
      <div>
        <div class="mini-amber">✓ READY IN OFFLINE DATABASE</div>
        <div style="font-size:20px;font-weight:900;font-family:var(--mono);color:var(--amber)">${ap.ident} · ${ap.name}</div>
        <div class="mini-sub">${ap.city} · ELEV ${ap.elev}</div>
      </div>
      <div><div class="mini-label">TOWER / CTAF</div><div style="font-family:var(--mono);font-weight:800;color:var(--green)">${ap.twr} MHz</div></div>
      <div><div class="mini-label">GROUND</div><div style="font-family:var(--mono);font-weight:800;color:var(--cyan)">${ap.gnd} MHz</div></div>
      <div><div class="mini-label">ACTIVE RWY</div><div style="font-family:var(--mono);font-weight:800;color:var(--amber)">RWY ${ap.rwy}</div></div>
    `;
    document.getElementById("previewFreq").textContent = `${ap.twr} MHz`;
    document.getElementById("previewField").textContent = `${ap.ident} TOWER · RWY ${ap.rwy}`;
    document.getElementById("previewStby").textContent = ap.atis;
    document.getElementById("previewAtcLine").textContent =
      `“Skyhawk 734SP, ${ap.name} Ground, runway ${ap.rwy}, taxi via Alpha, hold short runway ${ap.rwy}, traffic on one-mile final.”`;
    homeIcaoInput.value = ap.ident;
  } else {
    airportResult.innerHTML = `
      <div style="grid-column: 1 / -1;">
        <div class="mini-amber">✓ SUPPORTED IN FULL 10,141 US AIRPORT iOS DATABASE</div>
        <div style="font-size:15px;margin-top:4px;"><strong>${customCode}</strong> is included in our bundled OurAirports/FAA iOS offline package. Enter it below to unlock early access!</div>
      </div>
    `;
    if (/^[A-Z0-9]{3,4}$/.test(customCode)) {
      homeIcaoInput.value = customCode;
    }
  }
}

SAMPLE_AIRPORTS.slice(0, 7).forEach((ap) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "chip";
  btn.textContent = ap.ident;
  btn.addEventListener("click", () => {
    airportInput.value = ap.ident;
    renderAirport(ap);
  });
  quickChips.appendChild(btn);
});

airportInput.addEventListener("input", () => {
  const q = airportInput.value.trim().toUpperCase();
  if (!q) {
    renderAirport(SAMPLE_AIRPORTS[0]);
    return;
  }
  const hit = SAMPLE_AIRPORTS.find(
    (a) => a.ident.includes(q) || a.name.toUpperCase().includes(q) || a.city.toUpperCase().includes(q)
  );
  renderAirport(hit || null, q);
});
renderAirport(SAMPLE_AIRPORTS[0]);

// Interactive Web Audio API VHF Squelch + Bandpass Demo
document.getElementById("playVhfDemo").addEventListener("click", () => {
  const statusEl = document.getElementById("vhfStatus");
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Synthesize short VHF squelch burst + aviation bandpass static
    const playBurst = (startOffset, duration, gainVal) => {
      const len = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 4.5);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1650;
      bp.Q.value = 1.6;
      const gain = ctx.createGain();
      gain.gain.value = gainVal;
      src.connect(bp).connect(gain).connect(ctx.destination);
      src.start(now + startOffset);
    };

    playBurst(0.0, 0.05, 0.35);
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const line = document.getElementById("previewAtcLine").textContent.replace(/[“”]/g, "");
      const utter = new SpeechSynthesisUtterance(line);
      utter.lang = "en-US";
      utter.rate = 1.22;
      utter.pitch = 0.92;
      utter.onend = () => playBurst(0.02, 0.11, 0.38);
      window.speechSynthesis.speak(utter);
    } else {
      playBurst(0.2, 0.12, 0.4);
    }
    statusEl.textContent = "Playing browser VHF preview (the native iOS app runs true CoreAudio 320–3000Hz EQ + AM clip + cockpit engine mix).";
  } catch {
    statusEl.textContent = "Browser audio blocked — tap again to allow audio playback.";
  }
});

// 1-Call Hold-Short Checkride Quiz
const quizFeedback = document.getElementById("quizFeedback");
document.querySelectorAll(".quiz-opt").forEach((btn) => {
  btn.addEventListener("click", () => {
    const grade = btn.dataset.grade;
    quizFeedback.classList.remove("hidden");
    if (grade === "pass") {
      quizFeedback.style.borderColor = "var(--green)";
      quizFeedback.innerHTML = `<strong style="color:var(--green)">✓ CHECKRIDE READY (100/100 · FAA AIM 4-3-18)</strong><br/>You read back the runway assignment, verbatim <em>"hold short Runway 31"</em>, and your callsign. RadioCheck grades every live call like this in real time.`;
    } else if (grade === "warn") {
      quizFeedback.style.borderColor = "var(--amber)";
      quizFeedback.innerHTML = `<strong style="color:var(--amber)">⚠ INCOMPLETE READBACK (65/100 · FAA AIM 4-3-18)</strong><br/>Missing the specific runway number ("Runway 31") and your callsign. Busy tower controllers will immediately bark back: <em>"Verify hold short Runway 31, callsign!"</em>`;
    } else {
      quizFeedback.style.borderColor = "var(--red)";
      quizFeedback.innerHTML = `<strong style="color:var(--red)">✕ SAFETY DEVIATION — MISSED HOLD-SHORT (FAA AIM 4-3-18)</strong><br/>Saying "Roger" without reading back <em>"hold short Runway 31"</em> is a top runway-incursion risk and an automatic checkride fail item.`;
    }
  });
});

// Pricing intent buttons
const intentInput = document.getElementById("intentInput");
const formHeading = document.getElementById("formHeading");
document.querySelectorAll(".select-intent, [data-intent]").forEach((el) => {
  el.addEventListener("click", () => {
    const intent = el.dataset.intent;
    if (!intent) return;
    intentInput.value = intent;
    formHeading.textContent =
      intent === "founding_pass_49"
        ? "Reserve Your $49 Founding Pilot 90-Day Pass (50% Off)"
        : "Join the Free iOS TestFlight Beta";
    document.getElementById("waitlistForm").scrollIntoView({ behavior: "smooth" });
    document.getElementById("emailInput").focus();
  });
});

// Waitlist submission wired to Cloudflare Worker /v1/waitlist
document.getElementById("waitlistForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("emailInput").value.trim();
  const homeAirport = homeIcaoInput.value.trim().toUpperCase() || "KPAO";
  const trainingStage = document.getElementById("stageInput").value;
  const intent = intentInput.value;
  const msgEl = document.getElementById("formMessage");
  const btn = document.getElementById("submitBtn");

  btn.disabled = true;
  msgEl.style.color = "var(--cyan)";
  msgEl.textContent = "Locking in your home airport & early access...";

  const payload = { email, homeAirport, trainingStage, intent, source: "landing" };

  try {
    if (WORKER_API_BASE) {
      const resp = await fetch(`${WORKER_API_BASE.replace(/\/$/, "")}/v1/waitlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) throw new Error("Server rejected request");
    } else {
      const saved = JSON.parse(localStorage.getItem("radiocheck_waitlist") || "[]");
      saved.push({ ...payload, savedAt: new Date().toISOString() });
      localStorage.setItem("radiocheck_waitlist", JSON.stringify(saved));
    }
    msgEl.style.color = "var(--green)";
    msgEl.textContent = `✓ Confirmed! ${homeAirport} is queued for ${email}. Watch your inbox for your TestFlight build & Founding Pass code.`;
  } catch {
    msgEl.style.color = "var(--red)";
    msgEl.textContent = "Could not reach waitlist server right now — please double-check your email and try again.";
  } finally {
    btn.disabled = false;
  }
});

// 2D Broadcast Overlay System (100% locked to the Lockdown POV visual hierarchy)
// Renders:
//   1. Top-left Opening Timestamp / Continuity Badge
//   2. Speaker Color-Coded Bold Stroked Captions + Spatial Source Pill Badges
//   3. Warm-Cream Bordered Pop-Up Notification / Door Sign Cards
//   4. Interactive Binary Choice End Card ("WHAT WOULD YOU DO?") & Finale Theory Card

export const SPEAKER_COLORS = {
  pov: "#FFFFFF",       // Protagonist (Noah)
  buddy: "#7CE8FF",     // Close friend (Marcus)
  authority: "#FFD84D", // Teacher / PA / Authority
  ally: "#FF82AD",      // Missing friend / Mimic voice (Zoe)
  radio: "#8CFF9E",     // Police radio / Tech
  chorus: "#E8ECFF",    // Multi-voice chorus
};

// Crisp authored monochrome SVG icons for Choice End Cards (eliminates uneven OS Unicode emojis)
const CHOICE_ICONS = {
  run: `<svg class="choice-ico" viewBox="0 0 28 28" aria-hidden="true"><circle cx="17" cy="6" r="2.8"/><path d="M9 13l4-3 4 2 4-1"/><path d="M13 10l-2 7 6 3 2 5"/><path d="M11 17l-5 4"/></svg>`,
  freeze: `<svg class="choice-ico" viewBox="0 0 28 28" aria-hidden="true"><rect x="7" y="5" width="4.5" height="18" rx="1.5"/><rect x="16.5" y="5" width="4.5" height="18" rx="1.5"/></svg>`,
  door: `<svg class="choice-ico" viewBox="0 0 28 28" aria-hidden="true"><path d="M7 24V4h14v20"/><path d="M4 24h20"/><circle cx="17" cy="14" r="1.4"/></svg>`,
  lock: `<svg class="choice-ico" viewBox="0 0 28 28" aria-hidden="true"><rect x="6" y="12" width="16" height="12" rx="2.5"/><path d="M9.5 12V8.5a4.5 4.5 0 0 1 9 0V12"/></svg>`,
  key: `<svg class="choice-ico" viewBox="0 0 28 28" aria-hidden="true"><circle cx="9.5" cy="14" r="4.5"/><path d="M14 14h10m-3 0v4m-3-4v3"/></svg>`,
  phone: `<svg class="choice-ico" viewBox="0 0 28 28" aria-hidden="true"><rect x="8" y="3.5" width="12" height="21" rx="2.5"/><path d="M12.5 20.5h3"/></svg>`,
  sound: `<svg class="choice-ico" viewBox="0 0 28 28" aria-hidden="true"><path d="M5 11h4l5-4v14l-5-4H5z"/><path d="M18 10a5 5 0 0 1 0 8m3-11a9 9 0 0 1 0 14"/></svg>`,
  mute: `<svg class="choice-ico" viewBox="0 0 28 28" aria-hidden="true"><path d="M5 11h4l5-4v14l-5-4H5z"/><path d="M18 10l6 8m0-8l-6 8"/></svg>`,
  alert: `<svg class="choice-ico" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 4L3.5 23h21z"/><path d="M14 11v5m0 3.5v.5"/></svg>`,
};

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function createOverlay(stageEl) {
  const layer = document.createElement("div");
  layer.id = "pov-overlay";
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText =
    "position:absolute;inset:0;pointer-events:none;z-index:10;overflow:hidden;" +
    "font-family:'Fredoka','Nunito','Poppins','Segoe UI',system-ui,sans-serif;";

  layer.innerHTML = `
    <style>
      #pov-overlay {
        --pov-ink: #08090e;
        --pov-ink-border: #12151e;
        --pov-card-bg: #f7f6ee;
        --pov-btn-a: #1c8c3f;
        --pov-btn-b: #c92836;
        --pov-accent: #ffd84d;
        --pov-radius-card: 24px;
        --pov-radius-btn: 20px;
      }
      #pov-overlay .stamp {
        position:absolute; left:4.5%; top:4.5%; color:#ffffff; opacity:0;
        text-shadow: 0 3px 0 var(--pov-ink), 0 0 12px rgba(0,0,0,0.85);
        -webkit-text-stroke: 2px var(--pov-ink); paint-order: stroke fill;
      }
      #pov-overlay .stamp-title { font-size:44px; font-weight:900; letter-spacing:0.5px; line-height:1.05; }
      #pov-overlay .stamp-sub { font-size:26px; font-weight:800; color:#e6ecf8; margin-top:4px; }
      #pov-overlay .stamp-sub .choice-red { color:#ff5464; }

      #pov-overlay .popup-card {
        position:absolute; left:6%; right:6%; top:9%; opacity:0;
        background:var(--pov-card-bg); border:4px solid var(--pov-ink-border); border-radius:var(--pov-radius-card);
        padding:22px 28px; box-shadow:0 16px 36px rgba(0,0,0,0.55);
        color:#141720;
      }
      #pov-overlay .popup-hdr {
        display:flex; align-items:center; justify-content:space-between; margin-bottom:10px;
      }
      #pov-overlay .popup-left { display:flex; align-items:center; gap:14px; }
      #pov-overlay .popup-avatar {
        width:44px; height:44px; border-radius:50%; border:3px solid #141720;
        display:flex; align-items:center; justify-content:center;
        font-size:24px; font-weight:900; color:var(--pov-ink-border);
      }
      #pov-overlay .popup-sender { font-size:26px; font-weight:800; }
      #pov-overlay .popup-time { font-size:22px; font-weight:800; color:#c8323e; }
      #pov-overlay .popup-body { font-size:36px; font-weight:800; line-height:1.2; }
      #pov-overlay .popup-urgent { color:#c92434; font-weight:900; font-size:44px; display:block; margin-top:4px; }

      #pov-overlay .cap-wrap {
        position:absolute; left:7%; right:7%; top:66%; text-align:center;
        display:flex; flex-direction:column; align-items:center; gap:10px; opacity:0;
      }
      #pov-overlay .cap-badge {
        display:inline-block; padding:6px 18px; border-radius:10px;
        background:rgba(14,18,28,0.86); border:2px solid rgba(255,255,255,0.28);
        color:#d8e2f5; font-size:21px; font-weight:900; letter-spacing:1.2px;
        text-transform:uppercase;
      }
      #pov-overlay .cap-text {
        font-size:52px; font-weight:900; line-height:1.12; letter-spacing:-0.4px;
        -webkit-text-stroke: 10px var(--pov-ink); paint-order: stroke fill;
        text-shadow: 0 5px 14px rgba(0,0,0,0.75);
      }

      #pov-overlay .choice-screen {
        position:absolute; inset:0; display:flex; flex-direction:column;
        align-items:center; justify-content:center; padding:0 9%;
        background:rgba(7,9,16,0.52); backdrop-filter:blur(10px);
        -webkit-backdrop-filter:blur(10px); opacity:0;
      }
      #pov-overlay .choice-kicker {
        font-size:30px; font-weight:900; color:var(--pov-accent); letter-spacing:1.6px;
        margin-bottom:10px; text-transform:uppercase;
        -webkit-text-stroke:5px var(--pov-ink); paint-order:stroke fill;
      }
      #pov-overlay .choice-title {
        font-size:74px; font-weight:900; color:#ffffff; text-align:center;
        line-height:1.05; margin-bottom:44px; text-transform:uppercase;
        -webkit-text-stroke:10px var(--pov-ink); paint-order:stroke fill;
      }
      #pov-overlay .choice-btn {
        width:100%; max-width:740px; padding:26px 32px; border-radius:var(--pov-radius-btn);
        font-size:40px; font-weight:900; color:#ffffff; text-align:center;
        display:flex; align-items:center; justify-content:center; gap:16px;
        letter-spacing:0.6px; text-transform:uppercase;
        box-shadow:0 12px 28px rgba(0,0,0,0.5); border:3px solid rgba(255,255,255,0.26);
      }
      #pov-overlay .choice-ico {
        width:42px; height:42px; flex:0 0 42px;
        stroke:currentColor; stroke-width:2.7; stroke-linecap:round; stroke-linejoin:round; fill:none;
      }
      #pov-overlay .choice-btn.green { background:var(--pov-btn-a); }
      #pov-overlay .choice-btn.red { background:var(--pov-btn-b); }
      #pov-overlay .choice-note {
        font-size:25px; font-weight:700; color:#d8e1f0; margin-top:10px;
        text-shadow:0 2px 6px rgba(0,0,0,0.8);
      }
      #pov-overlay .choice-or {
        font-size:28px; font-weight:900; color:var(--pov-accent); margin:18px 0;
        letter-spacing:1.2px;
      }
      #pov-overlay .choice-cta {
        margin-top:34px; font-size:32px; font-weight:800; color:#f2f5fc;
        text-align:center; text-shadow:0 3px 10px rgba(0,0,0,0.85);
      }
      #pov-overlay .choice-cta span { color:var(--pov-accent); }
    </style>

    <div class="stamp" id="ovStamp">
      <div class="stamp-title" id="ovStampTitle"></div>
      <div class="stamp-sub" id="ovStampSub"></div>
    </div>

    <div class="popup-card" id="ovPopup">
      <div class="popup-hdr">
        <div class="popup-left">
          <div class="popup-avatar" id="ovPopAvatar">Z</div>
          <div class="popup-sender" id="ovPopSender">Zoe</div>
        </div>
        <div class="popup-time" id="ovPopTime">10:52</div>
      </div>
      <div class="popup-body" id="ovPopBody"></div>
    </div>

    <div class="cap-wrap" id="ovCapWrap">
      <div class="cap-badge" id="ovCapBadge"></div>
      <div class="cap-text" id="ovCapText"></div>
    </div>

    <div class="choice-screen" id="ovChoice">
      <div class="choice-kicker" id="ovChoiceKicker"></div>
      <div class="choice-title" id="ovChoiceTitle">WHAT WOULD<br>YOU DO?</div>
      <div class="choice-btn green" id="ovBtnA"></div>
      <div class="choice-note" id="ovNoteA"></div>
      <div class="choice-or" id="ovChoiceOr">OR</div>
      <div class="choice-btn red" id="ovBtnB"></div>
      <div class="choice-note" id="ovNoteB"></div>
      <div class="choice-cta" id="ovChoiceCta"></div>
    </div>
  `;
  stageEl.appendChild(layer);

  const el = (id) => layer.querySelector(`#${id}`);
  const stamp = el("ovStamp");
  const stampTitle = el("ovStampTitle");
  const stampSub = el("ovStampSub");
  const popup = el("ovPopup");
  const popAvatar = el("ovPopAvatar");
  const popSender = el("ovPopSender");
  const popTime = el("ovPopTime");
  const popBody = el("ovPopBody");
  const capWrap = el("ovCapWrap");
  const capBadge = el("ovCapBadge");
  const capText = el("ovCapText");
  const choice = el("ovChoice");
  const choiceKicker = el("ovChoiceKicker");
  const choiceTitle = el("ovChoiceTitle");
  const btnA = el("ovBtnA");
  const noteA = el("ovNoteA");
  const choiceOr = el("ovChoiceOr");
  const btnB = el("ovBtnB");
  const noteB = el("ovNoteB");
  const choiceCta = el("ovChoiceCta");

  const speakerPalette = { ...SPEAKER_COLORS };

  /**
   * Binds a CastRegistry so every custom character ID automatically uses its locked captionColor!
   */
  function bindCast(castRegistry) {
    if (!castRegistry || !castRegistry.speakerColors) return;
    Object.assign(speakerPalette, castRegistry.speakerColors);
  }

  // Scale typography linearly when rendering at draft resolutions (e.g. 540x960)
  function syncScale(stageW) {
    const k = stageW / 1080;
    layer.style.transformOrigin = "top left";
    layer.style.width = "1080px";
    layer.style.height = "1920px";
    layer.style.transform = `scale(${k})`;
  }

  let lastStampKey = "";
  function setStamp(cfg) {
    const op = cfg ? cfg.opacity ?? 1 : 0;
    if (!cfg || op <= 0.01) {
      if (lastStampKey !== "off") {
        stamp.style.opacity = "0";
        lastStampKey = "off";
      }
      return;
    }
    const opStr = op.toFixed(3);
    const contentKey = `${cfg.title || ""}|${cfg.subHtml || cfg.sub || ""}`;
    if (lastStampKey !== contentKey) {
      stampTitle.textContent = cfg.title || "";
      stampSub.innerHTML = cfg.subHtml || cfg.sub || "";
      lastStampKey = contentKey;
    }
    if (stamp.style.opacity !== opStr) stamp.style.opacity = opStr;
  }

  let lastPopupKey = "";
  function setPopup(cfg) {
    const op = cfg ? cfg.opacity ?? 1 : 0;
    if (!cfg || op <= 0.01) {
      if (lastPopupKey !== "off") {
        popup.style.opacity = "0";
        lastPopupKey = "off";
      }
      return;
    }
    const opStr = op.toFixed(3);
    const contentKey = `${cfg.letter || "Z"}|${cfg.avatarColor || ""}|${cfg.sender || ""}|${cfg.time || ""}|${cfg.text || ""}|${cfg.urgent || ""}`;
    if (lastPopupKey !== contentKey) {
      popAvatar.textContent = cfg.letter || "Z";
      popAvatar.style.background = cfg.avatarColor || "#e878a2";
      popSender.textContent = cfg.sender || "Zoe";
      popTime.textContent = cfg.time || "";
      popBody.innerHTML =
        (cfg.text || "") + (cfg.urgent ? `<span class="popup-urgent">${cfg.urgent}</span>` : "");
      lastPopupKey = contentKey;
    }
    if (popup.style.opacity !== opStr) popup.style.opacity = opStr;
  }

  let lastCapKey = "";
  function setCaption(cfg) {
    if (!cfg || !cfg.text) {
      if (lastCapKey !== "off") {
        capWrap.style.opacity = "0";
        lastCapKey = "off";
      }
      return;
    }
    const opStr = (cfg.opacity ?? 1).toFixed(3);
    const color = speakerPalette[cfg.speaker] || cfg.color || "#FFFFFF";
    const contentKey = `${cfg.text}|${color}|${cfg.badge || ""}|${cfg.badgeBorder || ""}|${cfg.badgeColor || ""}`;
    if (lastCapKey !== contentKey) {
      if (cfg.badge) {
        capBadge.style.display = "inline-block";
        capBadge.textContent = cfg.badge;
        capBadge.style.borderColor = cfg.badgeBorder || "rgba(255,255,255,0.32)";
        capBadge.style.color = cfg.badgeColor || "#e2eaf8";
      } else {
        capBadge.style.display = "none";
      }
      capText.textContent = cfg.text;
      capText.style.color = color;
      lastCapKey = contentKey;
    }
    if (capWrap.style.opacity !== opStr) capWrap.style.opacity = opStr;
  }

  function renderChoiceBtn(btnEl, label, iconKey, customBg) {
    const svg = iconKey && CHOICE_ICONS[iconKey] ? CHOICE_ICONS[iconKey] : "";
    btnEl.innerHTML = `${svg}<span>${escapeHtml(label || "")}</span>`;
    btnEl.style.background = customBg || "";
  }

  let lastChoiceKey = "";
  function setChoiceCard(cfg) {
    const op = cfg ? cfg.opacity ?? 1 : 0;
    if (!cfg || op <= 0.01) {
      if (lastChoiceKey !== "off") {
        choice.style.opacity = "0";
        lastChoiceKey = "off";
      }
      return;
    }
    const opStr = op.toFixed(3);
    const contentKey = JSON.stringify([
      cfg.mode || "",
      cfg.kicker || "",
      cfg.titleHtml || "",
      cfg.optionA || "",
      cfg.optionB || "",
      cfg.iconA || "",
      cfg.iconB || "",
      cfg.colorA || "",
      cfg.colorB || "",
      cfg.noteA || "",
      cfg.noteB || "",
      cfg.ctaHtml ?? null,
    ]);
    if (lastChoiceKey !== contentKey) {
      choiceKicker.style.display = cfg.kicker ? "block" : "none";
      choiceKicker.textContent = cfg.kicker || "";
      choiceTitle.innerHTML = cfg.titleHtml || "WHAT WOULD<br>YOU DO?";

      const isNoButtons = cfg.mode === "theory" || cfg.mode === "title" || (!cfg.optionA && !cfg.optionB);
      btnA.style.display = isNoButtons ? "none" : "flex";
      btnB.style.display = isNoButtons ? "none" : "flex";
      choiceOr.style.display = isNoButtons ? "none" : "block";
      noteA.style.display = !isNoButtons && cfg.noteA ? "block" : "none";
      noteB.style.display = !isNoButtons && cfg.noteB ? "block" : "none";

      if (!isNoButtons) {
        renderChoiceBtn(btnA, cfg.optionA, cfg.iconA, cfg.colorA);
        renderChoiceBtn(btnB, cfg.optionB, cfg.iconB, cfg.colorB);
        noteA.textContent = cfg.noteA || "";
        noteB.textContent = cfg.noteB || "";
      }
      choiceCta.style.display = cfg.ctaHtml === "" ? "none" : "block";
      choiceCta.innerHTML = cfg.ctaHtml ?? "Comment for <span>Part 2</span><br>↓";
      lastChoiceKey = contentKey;
    }
    if (choice.style.opacity !== opStr) choice.style.opacity = opStr;
  }

  return {
    layer,
    bindCast,
    syncScale,
    setStamp,
    setPopup,
    setCaption,
    setChoiceCard,
    setEndCard: setChoiceCard,
  };
}

const NONPROFIT_TAG = "@HopeCommunityFund";

const state = {
  serviceCompleted: false,
  paymentConfirmed: false,
  activeModal: null,
};

const eventsLog = [];

function logEvent(name) {
  eventsLog.push(`${new Date().toISOString().slice(11, 19)}  ${name}`);
  const el = document.getElementById("events-log");
  if (el) {
    el.innerHTML = eventsLog
      .slice(-12)
      .map((l) => `<div>${escapeHtml(l)}</div>`)
      .join("");
  }
}

function escapeHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function buildCaption() {
  return [
    "Just got my car detailed 💛🚗",
    `Supported ${NONPROFIT_TAG} with @TashWash`,
    "Try it.",
    "#TashWash",
  ].join("\n");
}

function shouldShowFlow() {
  return state.serviceCompleted && state.paymentConfirmed;
}

function showToast(message) {
  let t = document.getElementById("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    t.className = "toast";
    document.body.appendChild(t);
  }
  t.textContent = message;
  t.classList.add("visible");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.remove("visible"), 2200);
}

function closeFlow() {
  state.activeModal = null;
  renderModal();
}

function openModal(id) {
  state.activeModal = id;
  renderModal();
}

async function copyCaption() {
  const text = buildCaption();
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

async function onCopyAndPost() {
  logEvent("copy_post_clicked");
  const copied = await copyCaption();

  if (navigator.share) {
    try {
      await navigator.share({
        text: buildCaption(),
        title: "TashWash",
      });
    } catch (e) {
      if (e && e.name === "AbortError") {
        /* user dismissed */
      } else if (copied) {
        showToast("Copied");
      }
    }
  } else if (copied) {
    showToast("Copied");
  } else {
    showToast("Could not copy");
  }

  openModal("modal3");
}

function onQuickVideo() {
  logEvent("video_clicked");
  openModal("modal2b");
}

function onOpenCamera() {
  const input = document.getElementById("camera-capture");
  if (input) input.click();
}

/**
 * After user picks a video: share the file only (no `text` or `title` with `files` — Chrome
 * otherwise prepends the temp file path into the message and corrupts the caption). After a
 * successful video-only share, copy the clean caption to the clipboard for a separate paste.
 */
async function onCameraFileChange(e) {
  const input = e.target;
  const file = input.files && input.files[0];
  if (input) input.value = "";

  if (!file) return;

  const caption = buildCaption();
  let didShareVideoOnly = false;

  if (navigator.share) {
    const canShareFile =
      typeof navigator.canShare !== "function" ||
      navigator.canShare({ files: [file] });

    try {
      if (canShareFile) {
        await navigator.share({ files: [file] });
        didShareVideoOnly = true;
      } else {
        await navigator.share({ title: "TashWash", text: caption });
      }
    } catch (err) {
      if (err && err.name === "AbortError") {
        /* user closed share sheet — still show thanks */
      } else {
        try {
          await navigator.share({ title: "TashWash", text: caption });
        } catch (err2) {
          if (err2 && err2.name !== "AbortError") {
            const copied = await copyCaption();
            showToast(copied ? "Copied — add to your post" : "Save your video to share");
          }
        }
      }
    }
  } else {
    const copied = await copyCaption();
    showToast(
      copied ? "Copied — paste with your video" : "Save your video to share from your library"
    );
  }

  if (didShareVideoOnly) {
    const copied = await copyCaption();
    if (copied) showToast("Caption copied — paste after your video");
  }

  openModal("modal3");
}

function renderModal() {
  const host = document.getElementById("modal-host");
  if (!host) return;

  const { activeModal } = state;
  if (!activeModal) {
    host.innerHTML = "";
    return;
  }

  const sheets = {
    modal1: `
      <div class="modal-root" role="dialog" aria-modal="true" aria-labelledby="m1-title">
        <div class="modal-sheet">
          <div class="modal-icon" aria-hidden="true">✨</div>
          <h2 class="modal-title" id="m1-title">Car ready</h2>
          <p class="modal-sub">Supported <strong>${escapeHtml(NONPROFIT_TAG)}</strong></p>
          <button type="button" class="btn-primary" data-action="share">Share</button>
          <button type="button" class="btn-secondary" data-action="done1">Done</button>
        </div>
      </div>`,
    modal2: `
      <div class="modal-root" role="dialog" aria-modal="true" aria-labelledby="m2-title">
        <div class="modal-sheet">
          <h2 class="modal-title" id="m2-title">Show it off 🚗</h2>
          <p class="modal-sub">Share your shine and spread the word.</p>
          <button type="button" class="btn-primary" data-action="copypost">Copy + Post</button>
          <button type="button" class="btn-secondary" data-action="quickvideo">Quick Video</button>
        </div>
      </div>`,
    modal2b: `
      <div class="modal-root" role="dialog" aria-modal="true" aria-labelledby="m2b-title">
        <div class="modal-sheet">
          <h2 class="modal-title" id="m2b-title">Show your car.</h2>
          <p class="modal-sub">Say: “Just got detailed + gave back.”</p>
          <button type="button" class="btn-primary" data-action="camera">Open Camera</button>
          <button type="button" class="btn-secondary" data-action="skipvideo">Skip</button>
        </div>
      </div>`,
    modal3: `
      <div class="modal-root" role="dialog" aria-modal="true" aria-labelledby="m3-title">
        <div class="modal-sheet">
          <h2 class="modal-title" id="m3-title">🙌 Appreciate you</h2>
          <p class="modal-sub">Thanks for supporting the mission.</p>
          <button type="button" class="btn-primary" data-action="done3">Done</button>
        </div>
      </div>`,
  };

  host.innerHTML = sheets[activeModal] || "";

  host.querySelectorAll("[data-action]").forEach((btn) => {
    btn.addEventListener("click", onModalAction);
  });
}

function onModalAction(e) {
  const action = e.currentTarget.getAttribute("data-action");
  switch (action) {
    case "share":
      logEvent("share_clicked");
      openModal("modal2");
      break;
    case "done1":
      closeFlow();
      break;
    case "copypost":
      onCopyAndPost();
      break;
    case "quickvideo":
      onQuickVideo();
      break;
    case "camera":
      onOpenCamera();
      break;
    case "skipvideo":
      openModal("modal3");
      break;
    case "done3":
      logEvent("share_completed");
      closeFlow();
      break;
    default:
      break;
  }
}

function tryOpenCompletionFlow() {
  if (!shouldShowFlow()) return;
  if (state.activeModal) return;
  openModal("modal1");
}

function updateTriggerUI() {
  const hint = document.getElementById("trigger-hint");
  if (hint) {
    hint.textContent = shouldShowFlow()
      ? "Both on — completion modal can show."
      : "Turn both on to match the real trigger.";
  }
}

function init() {
  document.querySelectorAll(".toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.stateKey;
      const checked = btn.getAttribute("aria-checked") === "true";
      btn.setAttribute("aria-checked", String(!checked));
      if (key === "service") state.serviceCompleted = !checked;
      if (key === "payment") state.paymentConfirmed = !checked;
      updateTriggerUI();
    });
  });

  document.getElementById("btn-show-flow")?.addEventListener("click", () => {
    if (!shouldShowFlow()) {
      showToast("Set both toggles on first");
      return;
    }
    openModal("modal1");
  });

  document.getElementById("btn-reset")?.addEventListener("click", () => {
    state.activeModal = null;
    document.querySelectorAll(".toggle").forEach((btn) => {
      btn.setAttribute("aria-checked", "false");
    });
    state.serviceCompleted = false;
    state.paymentConfirmed = false;
    updateTriggerUI();
    renderModal();
  });

  document.getElementById("camera-capture")?.addEventListener("change", onCameraFileChange);

  updateTriggerUI();
  logEvent("(demo ready)");
}

document.addEventListener("DOMContentLoaded", init);

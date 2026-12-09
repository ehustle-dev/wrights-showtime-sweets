import "./styles.css";
import { SITE } from "./site.js";
import { renderFill } from "./markup.js";

function cellMarkup(count) {
  const total = Number(count) || 0;
  let html = "";
  for (let i = 0; i < total; i += 1) {
    html += i === total - 1 ? '<i class="lit on"></i>' : '<i class="lit"></i>';
  }
  return html;
}

document.querySelectorAll("[data-fill]").forEach((node) => {
  const html = renderFill(node.dataset.fill);
  if (html === null) return;
  node.innerHTML = html;
});

const header = document.querySelector(".site-header");
const toggle = document.querySelector(".nav-toggle");
const panel = document.querySelector(".nav-panel");

function setMenu(open) {
  if (!header || !toggle || !panel) return;
  header.classList.toggle("is-open", open);
  toggle.setAttribute("aria-expanded", open ? "true" : "false");
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  panel.hidden = !open;
  document.body.classList.toggle("nav-lock", open);
}

toggle?.addEventListener("click", () => {
  setMenu(!header.classList.contains("is-open"));
});

panel?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") setMenu(false);
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 1080) setMenu(false);
});

const onScroll = () => {
  header?.classList.toggle("is-scrolled", window.scrollY > 8);
};
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

const year = String(new Date().getFullYear());
document.querySelectorAll("[data-year]").forEach((node) => {
  node.textContent = year;
});

document.querySelectorAll(".run").forEach((run) => {
  const count = Number(SITE.varieties) || 0;
  if (run.children.length !== count) {
    run.innerHTML = cellMarkup(count);
    run.style.setProperty("--n", String(count));
  }
});

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const sweep = document.querySelector('[data-run="sweep"]');
if (sweep && !reduceMotion) {
  const cells = [...sweep.querySelectorAll("i")];
  let played = false;
  const start = () => {
    if (played) return;
    played = true;
    cells.forEach((cell) => {
      cell.classList.add("lit");
      cell.classList.remove("on");
    });
    cells.forEach((cell, index) => {
      window.setTimeout(() => {
        cells.forEach((other) => other.classList.remove("on"));
        cell.classList.add("on");
        if (index === cells.length - 1) {
          window.setTimeout(() => cell.classList.remove("on"), 400);
        }
      }, index * 45);
    });
  };
  if ("IntersectionObserver" in window) {
    const watcher = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        start();
        watcher.disconnect();
      }
    }, { threshold: 0.4 });
    watcher.observe(sweep);
  }
}

const BOOK_SUCCESS = `Thanks, your enquiry is in. We'll get back to you about your show. If the dates are close, give us a call on <a href="tel:${SITE.phone.tel}">${SITE.phone.display}</a>, ${SITE.phone.hours}.`;
const BOOK_ERROR = `That didn't send. Email us at ${SITE.email} or call <a href="tel:${SITE.phone.tel}">${SITE.phone.display}</a>.`;
const CONTACT_SUCCESS = `Thanks, it's in. We'll get back to you soon. If it's urgent, call <a href="tel:${SITE.phone.tel}">${SITE.phone.display}</a>, ${SITE.phone.hours}.`;
const CONTACT_ERROR = `That didn't send. Email us at ${SITE.email} or call <a href="tel:${SITE.phone.tel}">${SITE.phone.display}</a>.`;

function fieldError(input, message) {
  const field = input.closest(".field, .radios, .not-show") || input.parentElement;
  let note = field.querySelector(".field-error");
  if (!message) {
    input.removeAttribute("aria-invalid");
    if (note) note.hidden = true;
    return true;
  }
  if (!note) {
    note = document.createElement("p");
    note.className = "field-error";
    field.append(note);
  }
  note.hidden = false;
  note.textContent = message;
  input.setAttribute("aria-invalid", "true");
  if (!input.hasAttribute("aria-describedby")) {
    const id = input.id ? `${input.id}-error` : "";
    if (id) {
      note.id = id;
      input.setAttribute("aria-describedby", id);
    }
  }
  return false;
}

function validate(form) {
  let ok = true;
  let first = null;
  const mark = (input, message) => {
    const good = fieldError(input, message);
    if (!good && !first) first = input;
    if (!good) ok = false;
  };

  form.querySelectorAll("[required]").forEach((input) => {
    if (input.type === "radio" || input.type === "checkbox") return;
    const value = input.value.trim();
    if (!value) mark(input, "Please fill this in.");
    else mark(input, "");
  });

  const email = form.querySelector('[name="email"]');
  if (email && email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    mark(email, "That email doesn't look right. Check it and try again.");
  }

  const phone = form.querySelector('[name="phone"]');
  if (phone && phone.value.trim()) {
    const digits = phone.value.replace(/\D/g, "");
    if (digits.length < 8) mark(phone, "Please add a phone number we can call.");
  }

  if (first) first.focus();
  return ok;
}

function showStatus(form, kind) {
  const status = form.querySelector("[data-status]");
  if (!status) return;
  const book = form.dataset.form === "book";
  const message = kind === "success"
    ? (book ? BOOK_SUCCESS : CONTACT_SUCCESS)
    : (book ? BOOK_ERROR : CONTACT_ERROR);
  status.hidden = false;
  status.classList.toggle("is-error", kind === "error");
  status.classList.toggle("is-success", kind === "success");
  status.innerHTML = message;
  if (kind === "success") form.querySelector(".form-fields")?.setAttribute("hidden", "");
  status.focus?.();
}

document.querySelectorAll("form[data-form]").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const honey = form.querySelector('[name="company_website"]');
    if (honey?.value) return;
    if (!validate(form)) return;
    // Front end only. Max wires sending, then calls the success or error state from the response.
    // Until that lands, a valid form shows the error state so we never claim an enquiry arrived.
    showStatus(form, "error");
  });
});

// Keep content visible without JavaScript. Animate only as each stop enters view.
if (!reduceMotion && 'IntersectionObserver' in window) {
  const steps = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      steps.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('.visit-path li').forEach((step, index) => {
    step.style.setProperty('--delay', `${(index % 5) * 70}ms`);
    steps.observe(step);
  });
}

/* Theme song: try autoplay on load; unlock on first gesture if the browser blocks it. */
(function initThemeSong() {
  const SRC = "./audio/theme-song.mp3";
  const MUTE_KEY = "wss-theme-muted";
  const audio = new Audio(SRC);
  audio.loop = true;
  audio.preload = "auto";
  audio.setAttribute("playsinline", "");

  const mutedPref = sessionStorage.getItem(MUTE_KEY) === "1";
  audio.muted = mutedPref;
  audio.volume = 0.55;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "theme-audio-toggle";
  btn.setAttribute("aria-pressed", mutedPref ? "true" : "false");

  const setLabel = (state) => {
    // waiting | playing | muted | blocked
    if (state === "blocked") {
      btn.textContent = "Tap for music";
      btn.setAttribute("aria-label", "Play the theme song");
      btn.dataset.state = "blocked";
      return;
    }
    if (state === "muted" || audio.muted) {
      btn.textContent = "Unmute";
      btn.setAttribute("aria-label", "Unmute the theme song");
      btn.setAttribute("aria-pressed", "true");
      btn.dataset.state = "muted";
      return;
    }
    btn.textContent = "Mute";
    btn.setAttribute("aria-label", "Mute the theme song");
    btn.setAttribute("aria-pressed", "false");
    btn.dataset.state = "playing";
  };

  setLabel(mutedPref ? "muted" : "waiting");
  document.body.appendChild(btn);

  let unlocked = false;

  const tryPlay = async () => {
    try {
      await audio.play();
      unlocked = true;
      setLabel(audio.muted ? "muted" : "playing");
      return true;
    } catch {
      setLabel("blocked");
      return false;
    }
  };

  const unlockAndPlay = async () => {
    if (audio.muted && sessionStorage.getItem(MUTE_KEY) !== "1") {
      audio.muted = false;
    }
    await tryPlay();
  };

  btn.addEventListener("click", async () => {
    if (!unlocked || audio.paused) {
      audio.muted = false;
      sessionStorage.setItem(MUTE_KEY, "0");
      await tryPlay();
      return;
    }
    audio.muted = !audio.muted;
    sessionStorage.setItem(MUTE_KEY, audio.muted ? "1" : "0");
    setLabel(audio.muted ? "muted" : "playing");
  });

  // First gesture unlocks autoplay when the browser blocked it.
  const onGesture = async () => {
    if (unlocked && !audio.paused) return;
    if (sessionStorage.getItem(MUTE_KEY) === "1") return;
    await unlockAndPlay();
  };
  ["pointerdown", "keydown", "touchstart"].forEach((eventName) => {
    document.addEventListener(eventName, onGesture, { once: true, passive: true });
  });

  // Attempt real autoplay immediately.
  tryPlay();
})();

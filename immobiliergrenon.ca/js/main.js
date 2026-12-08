const heroVideo = document.getElementById("hero-video");
const heroPlaybackRate = 0.70;

if (heroVideo) {
    const applyHeroSpeed = () => {
        heroVideo.defaultPlaybackRate = heroPlaybackRate;
        heroVideo.playbackRate = heroPlaybackRate;
    };

    applyHeroSpeed();
    heroVideo.addEventListener("loadedmetadata", applyHeroSpeed);
    heroVideo.addEventListener("loadeddata", applyHeroSpeed);
    heroVideo.addEventListener("canplay", applyHeroSpeed);
    heroVideo.addEventListener("play", () => {
        applyHeroSpeed();
        requestAnimationFrame(applyHeroSpeed);
        setTimeout(applyHeroSpeed, 100);
    });
}

const parcelGrid = document.getElementById("parcel-grid");
const lightbox = document.getElementById("image-lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCaption = document.getElementById("lightbox-caption");
const lightboxClose = lightbox?.querySelector(".lightbox-close");

if (parcelGrid && lightbox && lightboxImg && lightboxCaption) {
    parcelGrid.addEventListener("click", (event) => {
        const media = event.target.closest(".parcel-media");
        const img = media?.querySelector("img");
        if (!img) return;

        lightboxImg.src = img.currentSrc || img.src;
        lightboxImg.alt = img.alt;
        lightboxCaption.textContent = img.alt;
        lightbox.showModal();
    });

    lightboxClose?.addEventListener("click", () => lightbox.close());

    // Close when clicking the dark backdrop outside the image
    lightbox.addEventListener("click", (event) => {
        if (event.target === lightbox) {
            lightbox.close();
        }
    });
}

/* ================= PARCEL FILTERING ================= */
const filterBar = document.querySelector(".filter-bar");

if (filterBar && parcelGrid) {
    const filterButtons = filterBar.querySelectorAll(".filter-btn");

    filterBar.addEventListener("click", (event) => {
        const clickedBtn = event.target.closest(".filter-btn");
        if (!clickedBtn) return;

        const selectedFilter = clickedBtn.dataset.filter;

        filterButtons.forEach((btn) => {
            const isActive = btn === clickedBtn;
            btn.classList.toggle("active", isActive);
            btn.setAttribute("aria-pressed", String(isActive));
        });

        parcelGrid.querySelectorAll(".parcel-card").forEach((card) => {
            const matches = selectedFilter === "all" || card.dataset.category === selectedFilter;
            card.classList.toggle("is-hidden", !matches);
        });
    });
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("inquiry-form");
  const statusEl = document.getElementById("form-status");
  const confirmationEl = document.getElementById("form-confirmation");
  const resetBtn = document.getElementById("reset-form-btn");
  if (!form || !statusEl) return;

  const nameInput = form.querySelector('input[name="Nom complet"]');
  const emailInput = form.querySelector('input[name="Courriel"]');
  const phoneInput = form.querySelector('input[name="Téléphone"]');

  function formatPhoneNumber(rawValue) {
    const digits = rawValue.replace(/\D/g, "").slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  if (phoneInput) {
    phoneInput.addEventListener("input", () => {
      const formatted = formatPhoneNumber(phoneInput.value);
      if (phoneInput.value !== formatted) {
        phoneInput.value = formatted;
      }
    });
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
  }

  function isValidPhone(value) {
    return /^\d{3} \d{3}-\d{4}$/.test(value.trim());
  }

  function showFormError(message, focusEl) {
    statusEl.className = "form-status is-error";
    statusEl.textContent = message;
    if (focusEl && typeof focusEl.focus === "function") {
      focusEl.focus();
    }
  }

  resetBtn?.addEventListener("click", () => {
    form.reset();
    statusEl.textContent = "";
    statusEl.className = "form-status";
    if (confirmationEl) confirmationEl.hidden = true;
    form.hidden = false;
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    statusEl.className = "form-status";
    statusEl.textContent = "";

    // 1. Honeypot spam check
    const honeypot = form.querySelector('input[name="website_url"]');
    if (honeypot && honeypot.value.trim() !== "") return;

    // 2. Mandatory field & format validation
    const nameVal = nameInput?.value.trim() || "";
    const emailVal = emailInput?.value.trim() || "";
    const phoneFormatted = formatPhoneNumber(phoneInput?.value || "");
    if (phoneInput) phoneInput.value = phoneFormatted;

    if (!nameVal) {
      showFormError("Veuillez entrer votre nom complet (*).", nameInput);
      return;
    }

    if (!emailVal) {
      showFormError("Veuillez entrer votre adresse courriel (*).", emailInput);
      return;
    }

    if (!isValidEmail(emailVal)) {
      showFormError("Veuillez entrer une adresse courriel valide (ex. nom@domaine.com).", emailInput);
      return;
    }

    if (!phoneFormatted) {
      showFormError("Veuillez entrer votre numéro de téléphone (*).", phoneInput);
      return;
    }

    if (!isValidPhone(phoneFormatted)) {
      showFormError("Le numéro de téléphone doit contenir 10 chiffres (format : 418 290-8697).", phoneInput);
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Envoi en cours...";

    try {
      const formData = new FormData(form);
      formData.delete("website_url");
      formData.set("Nom complet", nameVal);
      formData.set("Courriel", emailVal);
      formData.set("Téléphone", phoneFormatted);

      const payload = Object.fromEntries(formData.entries());
      payload.replyto = emailVal;

      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (result.success) {
        form.hidden = true;
        if (confirmationEl) {
          confirmationEl.hidden = false;
        } else {
          statusEl.textContent = "Merci ! Votre demande a bien été envoyée.";
          statusEl.classList.add("is-success");
          form.reset();
        }
      } else {
        console.error("Web3Forms error:", result);
        showFormError(result.message || "Erreur lors de l'envoi.");
      }
    } catch (err) {
      console.error("Network/CORS error:", err);
      showFormError("Impossible d'envoyer le message. Veuillez nous appeler ou écrire par courriel.");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalBtnText;
    }
  });
});

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("inquiry-form");
  const statusEl = document.getElementById("form-status");
  const confirmationEl = document.getElementById("form-confirmation");
  const resetBtn = document.getElementById("reset-form-btn");
  if (!form || !statusEl) return;

  resetBtn?.addEventListener("click", () => {
    form.reset();
    statusEl.textContent = "";
    statusEl.className = "form-status";
    if (confirmationEl) confirmationEl.hidden = true;
    form.hidden = false;
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    statusEl.className = "form-status";

    const honeypot = form.querySelector('input[name="website_url"]');
    if (honeypot && honeypot.value.trim() !== "") return;

    if (!form.checkValidity()) {
      statusEl.textContent = "Veuillez remplir tous les champs obligatoires (*).";
      statusEl.classList.add("is-error");
      form.reportValidity();
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Envoi en cours...";
    statusEl.textContent = "";

    try {
      const formData = new FormData(form);
      formData.delete("website_url");
      const payload = Object.fromEntries(formData.entries());
      payload.replyto = payload["Courriel"] || "";

      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (result.success) {
        form.hidden = true;
        if (confirmationEl) {
          confirmationEl.hidden = false;
        } else {
          statusEl.textContent = "Merci ! Votre demande a bien été envoyée.";
          statusEl.classList.add("is-success");
          form.reset();
        }
      } else {
        console.error("Web3Forms error:", result);
        statusEl.textContent = result.message || "Erreur lors de l'envoi.";
        statusEl.classList.add("is-error");
      }
    } catch (err) {
      console.error("Network/CORS error:", err);
      statusEl.textContent = "Impossible d'envoyer le message. Veuillez nous appeler ou écrire par courriel.";
      statusEl.classList.add("is-error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalBtnText;
    }
  });
});

document.addEventListener("DOMContentLoaded", () => {
  const phoneInput = document.getElementById("phone");
  if (!phoneInput) return;

  function formatPhoneDigits(value) {
    const digits = value.replace(/\D/g, "").slice(0, 10);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }

  function applyPhoneFormat() {
    const rawValue = phoneInput.value;
    const caretPos = phoneInput.selectionStart ?? rawValue.length;
    const digitsBeforeCaret = rawValue.slice(0, caretPos).replace(/\D/g, "").length;

    const formatted = formatPhoneDigits(rawValue);
    if (rawValue === formatted) return;

    phoneInput.value = formatted;

    // Restore cursor right after the same number of typed digits
    let newCaretPos = formatted.length;
    let seenDigits = 0;
    for (let i = 0; i < formatted.length; i++) {
      if (/\d/.test(formatted[i])) {
        seenDigits++;
      }
      if (seenDigits === digitsBeforeCaret) {
        newCaretPos = i + 1;
        break;
      }
    }
    phoneInput.setSelectionRange(newCaretPos, newCaretPos);
  }

  phoneInput.addEventListener("input", applyPhoneFormat);
  phoneInput.addEventListener("paste", () => {
    requestAnimationFrame(applyPhoneFormat);
  });
});
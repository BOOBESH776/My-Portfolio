(function () {
  "use strict";

  const prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* -----------------------------------------------------------------------
     1. Dynamic Copyright Year
     ----------------------------------------------------------------------- */
  const yearEl = document.getElementById("currentYear");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  /* -----------------------------------------------------------------------
     2. Dark / Light Theme Toggle
     ----------------------------------------------------------------------- */
  const htmlEl = document.documentElement;
  const themeToggleBtn = document.getElementById("themeToggle");
  const THEME_KEY = "portfolio-theme";

  function updateThemeButtonA11y(theme) {
    if (!themeToggleBtn) return;
    const isDark = theme === "dark";
    themeToggleBtn.setAttribute("aria-pressed", String(isDark));
    themeToggleBtn.setAttribute(
      "aria-label",
      isDark ? "Switch to light theme" : "Switch to dark theme",
    );
  }

  function applyTheme(theme) {
    htmlEl.setAttribute("data-theme", theme);
    htmlEl.setAttribute("data-bs-theme", theme);
    updateThemeButtonA11y(theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (err) {
      // Ignore storage errors (e.g., restricted browser modes)
    }
  }

  // Initialize toggle aria state from current document theme
  updateThemeButtonA11y(htmlEl.getAttribute("data-theme") || "light");

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", function () {
      const current =
        htmlEl.getAttribute("data-theme") === "dark" ? "dark" : "light";
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  /* -----------------------------------------------------------------------
     3. Header Scroll State & Back-to-Top Button
     ----------------------------------------------------------------------- */
  const header = document.getElementById("site-header");
  const backToTopBtn = document.getElementById("backToTop");
  const navCollapseEl = document.getElementById("mainNavbar");
  const navLinks = document.querySelectorAll("#mainNavbar .nav-link");

  function setActiveNav(id) {
    navLinks.forEach(function (link) {
      const isMatch = link.getAttribute("href") === "#" + id;
      link.classList.toggle("active", isMatch);
      if (isMatch) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function handleScrollUI() {
    const scrollY = window.scrollY || window.pageYOffset;

    if (header) {
      header.classList.toggle("scrolled", scrollY > 12);
    }

    if (backToTopBtn) {
      backToTopBtn.classList.toggle("visible", scrollY > 420);
    }

    // Ensure top/bottom extremes always highlight Home or Contact cleanly
    const docHeight = document.documentElement.scrollHeight;
    const winBottom = scrollY + window.innerHeight;
    if (scrollY < 100) {
      setActiveNav("home");
    } else if (docHeight > window.innerHeight && docHeight - winBottom < 60) {
      setActiveNav("contact");
    }
  }

  window.addEventListener("scroll", handleScrollUI, { passive: true });
  handleScrollUI();

  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", function () {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    });
  }

  /* -----------------------------------------------------------------------
     4. Mobile Navigation Auto-Close
     ----------------------------------------------------------------------- */
  navLinks.forEach(function (link) {
    link.addEventListener("click", function () {
      if (
        navCollapseEl &&
        navCollapseEl.classList.contains("show") &&
        window.bootstrap
      ) {
        const bsCollapse =
          bootstrap.Collapse.getInstance(navCollapseEl) ||
          new bootstrap.Collapse(navCollapseEl, { toggle: false });
        bsCollapse.hide();
      }
    });
  });

  /* -----------------------------------------------------------------------
     5. Active Navigation Highlighting on Scroll
     ----------------------------------------------------------------------- */
  const trackedSections = Array.from(navLinks)
    .map(function (link) {
      const href = link.getAttribute("href");
      if (!href || !href.startsWith("#")) return null;
      return document.querySelector(href);
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window && trackedSections.length > 0) {
    const navObserver = new IntersectionObserver(
      function (entries) {
        // Pick the most visible intersecting section
        const visible = entries
          .filter(function (entry) {
            return entry.isIntersecting;
          })
          .sort(function (a, b) {
            return b.intersectionRatio - a.intersectionRatio;
          });

        if (visible.length > 0) {
          setActiveNav(visible[0].target.id);
        }
      },
      {
        rootMargin: "-25% 0px -55% 0px",
        threshold: [0.1, 0.35, 0.6],
      },
    );

    trackedSections.forEach(function (section) {
      navObserver.observe(section);
    });
  }

  /* -----------------------------------------------------------------------
     6. Scroll Reveal Animations (Respects prefers-reduced-motion)
     ----------------------------------------------------------------------- */
  const revealItems = document.querySelectorAll(".reveal");

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach(function (el) {
      el.classList.add("is-visible");
    });
  } else {
    const revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -30px 0px",
      },
    );

    revealItems.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* -----------------------------------------------------------------------
     6b. Seamless Skills Marquee Setup (Auto-clones items cleanly)
     ----------------------------------------------------------------------- */
  if (!prefersReducedMotion) {
    document.querySelectorAll(".marquee-viewport").forEach(function (viewport) {
      const track = viewport.querySelector(".marquee-track");
      const sourceGroup = viewport.querySelector(".marquee-group");
      if (!track || !sourceGroup) return;

      // Duplicate chips inside group until it comfortably exceeds container width
      const originalItems = Array.from(sourceGroup.children);
      if (originalItems.length === 0) return;

      const minWidth = Math.max(viewport.offsetWidth || 1200, 1200);
      let safety = 0;
      while (sourceGroup.scrollWidth < minWidth && safety < 6) {
        originalItems.forEach(function (item) {
          const clone = item.cloneNode(true);
          clone.setAttribute("aria-hidden", "true");
          sourceGroup.appendChild(clone);
        });
        safety += 1;
      }

      // Append one identical mirror group so translateX(-50%) loops seamlessly
      const mirrorGroup = sourceGroup.cloneNode(true);
      mirrorGroup.setAttribute("aria-hidden", "true");
      track.appendChild(mirrorGroup);
      viewport.classList.add("is-marquee-ready");
    });
  }

  /* -----------------------------------------------------------------------
     7. Project Category Filter
     ----------------------------------------------------------------------- */
  const filterBtns = document.querySelectorAll(".filter-btn");
  const projectItems = document.querySelectorAll(".project-item");
  const projectsEmptyMsg = document.getElementById("projectsEmptyMsg");

  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const filter = btn.getAttribute("data-filter");

      filterBtns.forEach(function (b) {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });

      let visibleCount = 0;

      projectItems.forEach(function (item) {
        const categories = (item.getAttribute("data-category") || "").split(
          /\s+/,
        );
        const shouldShow = filter === "all" || categories.includes(filter);
        item.classList.toggle("d-none", !shouldShow);
        if (shouldShow) {
          visibleCount += 1;
          item.classList.add("is-visible");
        }
      });

      if (projectsEmptyMsg) {
        projectsEmptyMsg.classList.toggle("d-none", visibleCount > 0);
      }
    });
  });

  /* -----------------------------------------------------------------------
     8. Friendly Toast for Placeholder Links
     ----------------------------------------------------------------------- */
  const toastEl = document.getElementById("placeholderToast");
  const toastBody = document.getElementById("placeholderToastBody");
  let toastInstance = null;

  function showPlaceholderNotice(label) {
    if (!toastEl || !toastBody) return;
    toastBody.textContent =
      'Placeholder link: replace "' +
      label +
      '" in index.html with your actual URL.';
    if (window.bootstrap) {
      toastInstance =
        toastInstance || new bootstrap.Toast(toastEl, { delay: 3800 });
      toastInstance.show();
    }
  }

  document.querySelectorAll(".placeholder-link").forEach(function (link) {
    link.addEventListener("click", function (event) {
      const href = link.getAttribute("href");
      if (!href || href === "#") {
        event.preventDefault();
        const label =
          link.getAttribute("data-placeholder-label") || "this link";
        showPlaceholderNotice(label);
      }
    });
  });

  /* -----------------------------------------------------------------------
     9. Contact Form Validation (Prepared for Formspree Integration)
     ----------------------------------------------------------------------- */
  const contactForm = document.getElementById("contactForm");
  const formStatus = document.getElementById("formStatus");

  function showFormStatus(type, message) {
    if (!formStatus) return;
    formStatus.className = "alert mt-4 alert-" + type;
    formStatus.textContent = message;
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
  }

  if (contactForm) {
    const emailInput = document.getElementById("emailAddress");
    const nameInput = document.getElementById("fullName");
    const subjectInput = document.getElementById("subject");
    const messageInput = document.getElementById("message");

    // Clear custom validity and stale error alert dynamically while typing
    [nameInput, emailInput, subjectInput, messageInput].forEach(
      function (field) {
        if (!field) return;
        field.addEventListener("input", function () {
          field.setCustomValidity("");
          if (formStatus && formStatus.classList.contains("alert-danger")) {
            formStatus.classList.add("d-none");
          }
        });
      },
    );

    contactForm.addEventListener("submit", function (event) {
      // Clear any previous custom validity messages first so autofill/edits re-validate cleanly
      [nameInput, emailInput, subjectInput, messageInput].forEach(
        function (field) {
          if (field) field.setCustomValidity("");
        },
      );

      const nameVal = nameInput ? nameInput.value.trim() : "";
      const emailVal = emailInput ? emailInput.value.trim() : "";
      const subjectVal = subjectInput ? subjectInput.value.trim() : "";
      const messageVal = messageInput ? messageInput.value.trim() : "";

      // Extra trimmed validation checks
      if (nameInput && nameVal.length < 2) {
        nameInput.setCustomValidity("Please enter at least 2 characters.");
      }
      if (emailInput && !isValidEmail(emailVal)) {
        emailInput.setCustomValidity("Please enter a valid email address.");
      }
      if (subjectInput && subjectVal.length < 3) {
        subjectInput.setCustomValidity("Please enter at least 3 characters.");
      }
      if (messageInput && messageVal.length < 10) {
        messageInput.setCustomValidity("Please enter at least 10 characters.");
      }

      if (!contactForm.checkValidity()) {
        event.preventDefault();
        event.stopPropagation();
        contactForm.classList.add("was-validated");
        showFormStatus(
          "danger",
          "Please check the highlighted fields and try again.",
        );
        const firstInvalid = contactForm.querySelector(":invalid");
        if (firstInvalid && typeof firstInvalid.focus === "function") {
          firstInvalid.focus();
        }
        return;
      }

      event.preventDefault();
      contactForm.classList.remove("was-validated");

      const submitBtn = contactForm.querySelector('button[type="submit"]');
      const originalBtnHTML = submitBtn ? submitBtn.innerHTML : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML =
          '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Sending...';
      }

      fetch(contactForm.action, {
        method: "POST",
        body: new FormData(contactForm),
        headers: {
          Accept: "application/json",
        },
      })
        .then(function (response) {
          if (response.ok) {
            showFormStatus(
              "success",
              "Thank you! Your message has been sent successfully.",
            );
            contactForm.reset();
          } else {
            return response.json().then(function (data) {
              const errMsg =
                data && Array.isArray(data.errors) && data.errors.length > 0
                  ? data.errors
                      .map(function (err) {
                        return err.message;
                      })
                      .join(" ")
                  : "Something went wrong while sending your message. Please try again.";
              showFormStatus("danger", errMsg);
            });
          }
        })
        .catch(function () {
          showFormStatus(
            "danger",
            "Network error. Please check your connection and try again.",
          );
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHTML;
          }
        });
    });
  }
})();
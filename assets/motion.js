(function () {
  "use strict";

  var prefersReduced = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var supportsHover = window.matchMedia &&
    window.matchMedia("(hover: hover)").matches;

  if (!prefersReduced) {
    document.documentElement.classList.add("js-motion");
  }

  /* =========================
     1. Mobile Navigation Drawer
     ========================= */
  var navToggle = document.querySelector(".nav-toggle");
  var navWrap = document.querySelector(".site-nav-wrap");

  if (navToggle && navWrap) {
    function setNavOpen(open) {
      navWrap.classList.toggle("is-open", open);
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    }

    navToggle.addEventListener("click", function (e) {
      e.stopPropagation();
      setNavOpen(!navWrap.classList.contains("is-open"));
    });

    navWrap.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setNavOpen(false);
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && navWrap.classList.contains("is-open")) {
        setNavOpen(false);
        navToggle.focus();
      }
    });

    document.addEventListener("click", function (e) {
      if (navWrap.classList.contains("is-open") &&
          !navWrap.contains(e.target) &&
          !navToggle.contains(e.target)) {
        setNavOpen(false);
      }
    });
  }

  /* =========================
     2. Vertical Cut Reveal (Fancy Components)
     ========================= */
  var cutTargets = document.querySelectorAll("[data-cut-reveal]");
  cutTargets.forEach(function (el) {
    if (prefersReduced) {
      el.classList.add("is-visible");
      return;
    }

    var text = (el.textContent || "").trim().replace(/\s+/g, " ");
    if (!text) return;

    var words = text.split(" ");
    el.textContent = "";

    words.forEach(function (word, idx) {
      var mask = document.createElement("span");
      mask.className = "vcr-mask";

      var inner = document.createElement("span");
      inner.className = "vcr-word";
      inner.textContent = word;
      inner.style.transitionDelay = Math.min(idx * 38, 280) + "ms";

      mask.appendChild(inner);
      el.appendChild(mask);

      if (idx < words.length - 1) {
        el.appendChild(document.createTextNode(" "));
      }
    });

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        el.classList.add("is-visible");
      });
    });
  });

  /* =========================
     3. Forward Label Swap Buttons (Fancy Components)
     ========================= */
  if (supportsHover && !prefersReduced) {
    document.querySelectorAll("[data-swap-label]").forEach(function (el) {
      var label = el.getAttribute("data-swap-label");
      var textNode = null;
      for (var i = 0; i < el.childNodes.length; i++) {
        var node = el.childNodes[i];
        if (node.nodeType === 3 && node.textContent.trim().length > 0) {
          textNode = node;
          break;
        }
      }
      if (!label || !textNode) return;

      el.classList.add("swap-btn");

      var track = document.createElement("span");
      track.className = "swap-track";

      var primary = document.createElement("span");
      primary.className = "swap-primary";
      primary.textContent = label;

      var clone = document.createElement("span");
      clone.className = "swap-clone";
      clone.setAttribute("aria-hidden", "true");
      clone.textContent = label;

      track.appendChild(primary);
      track.appendChild(clone);
      el.replaceChild(track, textNode);
    });
  }

  /* =========================
     4. Single-Pass Scroll Reveal
     ========================= */
  var revealEls = document.querySelectorAll("[data-reveal]");
  if (revealEls.length > 0) {
    if (prefersReduced || !("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) {
        el.classList.add("is-revealed");
      });
    } else {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });

      revealEls.forEach(function (el) {
        observer.observe(el);
      });
    }
  }

  /* =========================
     5. Interactive Hero Prepbrim Workbench
     ========================= */
  var workbench = document.getElementById("prepbrim-workbench");
  if (!workbench) return;

  var SAMPLES = [
    {
      file: "networking-ch4.pdf",
      range: "pp. 88–102",
      cite: "p. 91",
      excerpt: "In slow start, a TCP sender initializes cwnd to a small value and increases it by 1 MSS for each ACK received, effectively doubling the window every round-trip time until it reaches ssthresh.",
      question: "During TCP slow start, how does the congestion window (cwnd) grow before reaching ssthresh?",
      options: [
        { key: "A", text: "Linearly by 1 MSS per round-trip time" },
        { key: "B", text: "Exponentially, doubling each round-trip time" },
        { key: "C", text: "Fixed at half of the receiver window" }
      ],
      correctIndex: 1,
      explanation: "Each ACK increases cwnd by 1 MSS, so a full window of ACKs doubles cwnd every RTT. Linear growth begins only after crossing ssthresh into congestion avoidance."
    },
    {
      file: "cognitive-science-ch2.pdf",
      range: "pp. 11–24",
      cite: "p. 14",
      excerpt: "Rereading highlighted sentences increases processing fluency, which learners often mistake for durable mastery even though closed-book retrieval strength remains low.",
      question: "Why does rereading highlighted PDFs often produce poor exam recall?",
      options: [
        { key: "A", text: "Recognition fluency is mistaken for retrieval strength" },
        { key: "B", text: "Highlighting removes key text from working memory" },
        { key: "C", text: "Digital screens prevent all short-term encoding" }
      ],
      correctIndex: 0,
      explanation: "Familiarity during rereading creates an illusion of competence. Testing yourself with the page closed strengthens retrieval paths needed under exam phrasing."
    }
  ];

  var elFile = workbench.querySelector("[data-wb-file]");
  var elRange = workbench.querySelector("[data-wb-range]");
  var elBody = workbench.querySelector("[data-wb-body]");
  var elCite = workbench.querySelector("[data-wb-cite]");
  var elExcerpt = workbench.querySelector("[data-wb-excerpt]");
  var elQuestion = workbench.querySelector("[data-wb-question]");
  var elOptionsWrap = workbench.querySelector("[data-wb-options]");
  var elExamRow = workbench.querySelector("[data-wb-exam-row]");
  var elSubmitBtn = workbench.querySelector("[data-wb-submit]");
  var elFeedback = workbench.querySelector("[data-wb-feedback]");
  var elFeedbackHead = workbench.querySelector("[data-wb-feedback-head]");
  var elFeedbackCite = workbench.querySelector("[data-wb-feedback-cite]");
  var elFeedbackText = workbench.querySelector("[data-wb-feedback-text]");
  var elCounter = workbench.querySelector("[data-wb-counter]");
  var elPrev = workbench.querySelector("[data-wb-prev]");
  var elNext = workbench.querySelector("[data-wb-next]");
  var modeButtons = workbench.querySelectorAll("[data-wb-mode]");

  var state = {
    index: 0,
    mode: "practice",
    selected: null,
    revealed: false
  };

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function renderOptions(sample) {
    elOptionsWrap.textContent = "";
    sample.options.forEach(function (opt, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "wb-option";
      btn.setAttribute("data-option-index", String(idx));

      if (state.revealed) {
        btn.disabled = true;
        if (idx === sample.correctIndex) {
          btn.classList.add("is-correct");
        } else if (idx === state.selected) {
          btn.classList.add("is-wrong");
        }
      } else if (idx === state.selected) {
        btn.classList.add("is-selected");
      }

      var key = document.createElement("span");
      key.className = "wb-key";
      key.textContent = opt.key;

      var label = document.createElement("span");
      label.textContent = opt.text;

      btn.appendChild(key);
      btn.appendChild(label);

      btn.addEventListener("click", function () {
        if (state.revealed) return;
        state.selected = idx;
        if (state.mode === "practice") {
          state.revealed = true;
        }
        updateUI();
      });

      elOptionsWrap.appendChild(btn);
    });
  }

  function updateUI() {
    var sample = SAMPLES[state.index];
    elFile.textContent = sample.file;
    elRange.textContent = sample.range;
    elCite.textContent = sample.cite;
    elExcerpt.textContent = sample.excerpt;
    elQuestion.textContent = sample.question;
    elCounter.textContent = pad(state.index + 1) + " / " + pad(SAMPLES.length);

    modeButtons.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-wb-mode") === state.mode ? "true" : "false");
    });

    renderOptions(sample);

    if (state.mode === "exam" && !state.revealed) {
      elExamRow.hidden = false;
      elSubmitBtn.disabled = state.selected === null;
    } else {
      elExamRow.hidden = true;
    }

    if (state.revealed && state.selected !== null) {
      var isCorrect = state.selected === sample.correctIndex;
      elFeedback.hidden = false;
      elFeedback.className = "wb-feedback " + (isCorrect ? "is-correct" : "is-wrong");
      elFeedbackHead.textContent = isCorrect ? "Correct" : "Review source page";
      elFeedbackCite.textContent = "Source: " + sample.cite;
      elFeedbackText.textContent = sample.explanation;
    } else {
      elFeedback.hidden = true;
    }
  }

  function transitionTo(nextFn) {
    if (prefersReduced) {
      nextFn();
      updateUI();
      return;
    }
    elBody.classList.add("is-switching");
    setTimeout(function () {
      nextFn();
      updateUI();
      elBody.classList.remove("is-switching");
    }, 150);
  }

  modeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var nextMode = btn.getAttribute("data-wb-mode");
      if (nextMode === state.mode) return;
      transitionTo(function () {
        state.mode = nextMode;
        state.selected = null;
        state.revealed = false;
      });
    });
  });

  if (elSubmitBtn) {
    elSubmitBtn.addEventListener("click", function () {
      if (state.selected === null) return;
      state.revealed = true;
      updateUI();
    });
  }

  if (elPrev) {
    elPrev.addEventListener("click", function () {
      transitionTo(function () {
        state.index = (state.index - 1 + SAMPLES.length) % SAMPLES.length;
        state.selected = null;
        state.revealed = false;
      });
    });
  }

  if (elNext) {
    elNext.addEventListener("click", function () {
      transitionTo(function () {
        state.index = (state.index + 1) % SAMPLES.length;
        state.selected = null;
        state.revealed = false;
      });
    });
  }

  updateUI();
})();

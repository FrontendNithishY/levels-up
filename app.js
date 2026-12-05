(function () {
  "use strict";

  var CONTACT_EMAIL = "levelsup.official@gmail.com";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* Header state */
  var header = document.getElementById("site-header");
  function onScrollHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  }
  onScrollHeader();

  /* Scroll state */
  window.addEventListener("scroll", onScrollHeader, { passive: true });

  /* Liquid blueprint lens on How we think */
  var approachList = document.querySelector("[data-approach-lens]");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (approachList) {
    var principles = Array.prototype.slice.call(approachList.querySelectorAll(".principle"));
    var scans = principles.map(function (item) {
      return item.querySelector(".principle__scan");
    });

    if (!reduceMotion && finePointer.matches) {
      var SCAN_POINTS = 32;
      var scanActive = false;
      var scanClock = 0;
      var scanFrame = 0;
      var scanCX = 0;
      var scanCY = 0;
      var scanTX = 0;
      var scanTY = 0;
      var scanRadius = 0;
      var scanTargetRadius = 0;
      var scanBase = 148;

      var measureApproach = function () {
        var box = approachList.getBoundingClientRect();
        scanBase = Math.max(105, Math.min(172, box.width * 0.145));
      };
      measureApproach();
      window.addEventListener("resize", measureApproach);

      var drawApproach = function () {
        scanCX += (scanTX - scanCX) * 0.22;
        scanCY += (scanTY - scanCY) * 0.22;
        scanRadius += (scanTargetRadius - scanRadius) * 0.16;
        scanClock += 0.016;

        var dx = new Array(SCAN_POINTS);
        var dy = new Array(SCAN_POINTS);
        var maxR = 0;
        for (var i = 0; i < SCAN_POINTS; i += 1) {
          var angle = (i / SCAN_POINTS) * Math.PI * 2;
          var wobble =
            1 +
            0.085 * Math.sin(angle * 3 + scanClock * 1.7) +
            0.05 * Math.sin(angle * 5 - scanClock * 2.2) +
            0.032 * Math.sin(angle * 7 + scanClock * 3.1);
          var r = scanRadius * wobble;
          if (r > maxR) maxR = r;
          dx[i] = Math.cos(angle) * r;
          dy[i] = Math.sin(angle) * r;
        }

        var listRect = approachList.getBoundingClientRect();
        for (var s = 0; s < scans.length; s += 1) {
          var scanEl = scans[s];
          if (!scanEl) continue;
          var rowRect = scanEl.getBoundingClientRect();
          var lx = scanCX - (rowRect.left - listRect.left);
          var ly = scanCY - (rowRect.top - listRect.top);
          if (ly + maxR < 0 || ly - maxR > rowRect.height || scanRadius < 0.5) {
            if (scanEl.style.clipPath !== "polygon(0px 0px, 0px 0px, 0px 0px)") {
              scanEl.style.clipPath = "polygon(0 0, 0 0, 0 0)";
            }
            continue;
          }
          var pts = new Array(SCAN_POINTS);
          for (var p = 0; p < SCAN_POINTS; p += 1) {
            pts[p] = (lx + dx[p]).toFixed(1) + "px " + (ly + dy[p]).toFixed(1) + "px";
          }
          scanEl.style.clipPath = "polygon(" + pts.join(",") + ")";
        }

        var settling = scanActive || Math.abs(scanTargetRadius - scanRadius) > 0.4;
        if (settling) {
          scanFrame = window.requestAnimationFrame(drawApproach);
        } else {
          scanRadius = 0;
          for (var c = 0; c < scans.length; c += 1) {
            if (scans[c]) scans[c].style.clipPath = "polygon(0 0, 0 0, 0 0)";
          }
          approachList.classList.remove("is-scanning");
          scanFrame = 0;
        }
      };

      var wakeApproach = function () {
        if (!scanFrame) scanFrame = window.requestAnimationFrame(drawApproach);
      };

      approachList.addEventListener("pointermove", function (event) {
        if (event.pointerType === "touch") return;
        var box = approachList.getBoundingClientRect();
        scanTX = event.clientX - box.left;
        scanTY = event.clientY - box.top;
        if (!scanActive) {
          scanCX = scanTX;
          scanCY = scanTY;
        }
        scanActive = true;
        scanTargetRadius = scanBase;
        approachList.classList.add("is-scanning");
        wakeApproach();
      });

      approachList.addEventListener("pointerleave", function () {
        scanActive = false;
        scanTargetRadius = 0;
        wakeApproach();
      });
    }

    /* Touch / tap fallback to toggle blueprint inspection */
    principles.forEach(function (item) {
      item.addEventListener("click", function (event) {
        if (finePointer.matches && event.detail !== 0) return;
        var next = !item.classList.contains("is-inspected");
        principles.forEach(function (other) { other.classList.remove("is-inspected"); });
        if (next) item.classList.add("is-inspected");
      });
    });
  }

  /* Mobile menu */
  var menuToggle = document.querySelector(".menu-toggle");
  var mobileMenu = document.getElementById("mobile-menu");
  if (menuToggle && mobileMenu) {
    var closeMenu = function (returnFocus) {
      mobileMenu.hidden = true;
      menuToggle.setAttribute("aria-expanded", "false");
      document.body.classList.remove("menu-open");
      if (returnFocus) menuToggle.focus();
    };
    menuToggle.addEventListener("click", function () {
      var open = menuToggle.getAttribute("aria-expanded") === "true";
      if (open) {
        closeMenu(false);
        return;
      }
      mobileMenu.hidden = false;
      menuToggle.setAttribute("aria-expanded", "true");
      document.body.classList.add("menu-open");
      var first = mobileMenu.querySelector("a");
      if (first) first.focus();
    });
    mobileMenu.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeMenu(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !mobileMenu.hidden) closeMenu(true);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 980 && !mobileMenu.hidden) closeMenu(false);
    });
  }

  /* Reveal */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealItems.forEach(function (item) { revealObserver.observe(item); });
  } else {
    revealItems.forEach(function (item) { item.classList.add("is-in"); });
  }

  /* Active navigation */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".site-nav a"));
  var sections = navLinks.map(function (link) {
    return document.querySelector(link.getAttribute("href"));
  }).filter(Boolean);
  if ("IntersectionObserver" in window && sections.length) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          link.classList.toggle("is-active", link.getAttribute("href") === "#" + entry.target.id);
        });
      });
    }, { rootMargin: "-42% 0px -52% 0px", threshold: 0 });
    sections.forEach(function (section) { navObserver.observe(section); });
  }

  /* Process tabs */
  var tablist = document.querySelector('[role="tablist"]');
  if (tablist) {
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (tab) {
      return document.getElementById(tab.getAttribute("aria-controls"));
    });

    function activateTab(index, moveFocus) {
      tabs.forEach(function (tab, i) {
        var selected = i === index;
        tab.setAttribute("aria-selected", selected ? "true" : "false");
        tab.tabIndex = selected ? 0 : -1;
        if (panels[i]) panels[i].hidden = !selected;
      });
      if (moveFocus) tabs[index].focus();
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () { activateTab(index, false); });
      tab.addEventListener("keydown", function (event) {
        var next = null;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
        if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = tabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        activateTab(next, true);
      });
    });
  }

  /* Cylinder carousel */
  var drum = document.querySelector("[data-drum]");
  if (drum) {
    var drumRing = drum.querySelector("[data-drum-ring]");
    var drumStage = drum.querySelector("[data-drum-stage]");
    var drumCards = Array.prototype.slice.call(drum.querySelectorAll("[data-drum-card]"));
    var drumPins = Array.prototype.slice.call(drum.querySelectorAll("[data-drum-pin]"));
    var drumCount = drum.querySelector("[data-drum-count]");
    var drumName = drum.querySelector("[data-drum-name]");
    var totalCards = drumCards.length;
    var drumStep = 360 / totalCards;
    var virtualStep = 0;
    var drumIndex = 0;
    var currentAngle = 0;
    var targetAngle = 0;
    var angleVel = 0;
    var drumRaf = 0;
    var drumPrev = 0;
    var dragging = false;

    var readout = drum.querySelector(".drum__readout");
    if (readout) readout.setAttribute("aria-live", "polite");

    var pad = function (value) {
      return value < 10 ? "0" + value : String(value);
    };

    var wrap180 = function (deg) {
      var a = ((deg + 180) % 360 + 360) % 360 - 180;
      return a;
    };

    var renderDrum = function (angle) {
      drumRing.style.setProperty("--angle", angle.toFixed(3) + "deg");
      for (var i = 0; i < totalCards; i += 1) {
        var diff = Math.abs(wrap180(angle + i * drumStep));
        var rad = (Math.min(diff, 95) * Math.PI) / 180;
        var op = 0.34 + 0.66 * Math.pow(Math.max(0, Math.cos(rad)), 1.35);
        drumCards[i].style.setProperty("--card-opacity", op.toFixed(3));
      }
    };

    var syncMeta = function (index) {
      drumIndex = ((index % totalCards) + totalCards) % totalCards;
      drumCards.forEach(function (card, i) {
        card.classList.toggle("is-front", i === drumIndex);
        if (i === drumIndex) card.setAttribute("aria-current", "true");
        else card.removeAttribute("aria-current");
      });
      drumPins.forEach(function (pin, i) {
        pin.classList.toggle("is-active", i === drumIndex);
        if (i === drumIndex) pin.setAttribute("aria-current", "true");
        else pin.removeAttribute("aria-current");
      });
      if (drumCount) drumCount.textContent = pad(drumIndex + 1) + " / " + pad(totalCards);
      if (drumName) {
        var heading = drumCards[drumIndex].querySelector("h3");
        drumName.textContent = heading ? heading.textContent : "";
      }
    };

    var tickDrum = function (now) {
      if (dragging) {
        drumRaf = 0;
        drumPrev = 0;
        return;
      }
      var dt = drumPrev ? Math.min(0.033, (now - drumPrev) / 1000) : 0.016;
      drumPrev = now;
      var steps = 4;
      var q = dt / steps;
      var stiffness = 135;
      var damping = 22.5;
      for (var s = 0; s < steps; s += 1) {
        var force = stiffness * (targetAngle - currentAngle) - damping * angleVel;
        angleVel += force * q;
        currentAngle += angleVel * q;
      }
      renderDrum(currentAngle);

      var liveNearest = Math.round(-currentAngle / drumStep);
      var liveIndex = ((liveNearest % totalCards) + totalCards) % totalCards;
      if (liveIndex !== drumIndex) syncMeta(liveIndex);

      if (Math.abs(targetAngle - currentAngle) > 0.02 || Math.abs(angleVel) > 0.05) {
        drumRaf = window.requestAnimationFrame(tickDrum);
      } else {
        currentAngle = targetAngle;
        angleVel = 0;
        renderDrum(currentAngle);
        syncMeta(virtualStep);
        drumRaf = 0;
        drumPrev = 0;
      }
    };

    var wakeDrum = function () {
      if (reduceMotion) {
        currentAngle = targetAngle;
        angleVel = 0;
        renderDrum(currentAngle);
        syncMeta(virtualStep);
        return;
      }
      if (!drumRaf) {
        drumPrev = 0;
        drumRaf = window.requestAnimationFrame(tickDrum);
      }
    };

    var goToStep = function (step) {
      virtualStep = step;
      targetAngle = -virtualStep * drumStep;
      syncMeta(virtualStep);
      wakeDrum();
    };

    var goToCard = function (targetIndex) {
      var currentMod = ((virtualStep % totalCards) + totalCards) % totalCards;
      var delta = targetIndex - currentMod;
      if (delta > totalCards / 2) delta -= totalCards;
      if (delta < -totalCards / 2) delta += totalCards;
      goToStep(virtualStep + delta);
    };

    var prevButton = drum.querySelector("[data-drum-prev]");
    var nextButton = drum.querySelector("[data-drum-next]");
    if (prevButton) prevButton.addEventListener("click", function () { goToStep(virtualStep - 1); });
    if (nextButton) nextButton.addEventListener("click", function () { goToStep(virtualStep + 1); });

    drumPins.forEach(function (pin, i) {
      pin.addEventListener("click", function () { goToCard(i); });
    });

    var suppressClick = false;
    drumCards.forEach(function (card, i) {
      card.addEventListener("click", function () {
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        goToCard(i);
      });
    });

    if (drumStage) {
      drumStage.addEventListener("keydown", function (event) {
        var next = null;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = virtualStep + 1;
        if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = virtualStep - 1;
        if (event.key === "Home") {
          event.preventDefault();
          goToCard(0);
          return;
        }
        if (event.key === "End") {
          event.preventDefault();
          goToCard(totalCards - 1);
          return;
        }
        if (next === null) return;
        event.preventDefault();
        goToStep(next);
      });

      var dragStartX = 0;
      var dragStartAngle = 0;
      var dragDelta = 0;
      var lastMoveX = 0;
      var lastMoveTime = 0;
      var dragVel = 0;

      drumStage.addEventListener("pointerdown", function (event) {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        if (drumRaf) {
          window.cancelAnimationFrame(drumRaf);
          drumRaf = 0;
        }
        dragging = true;
        dragStartX = event.clientX;
        lastMoveX = event.clientX;
        lastMoveTime = performance.now();
        dragStartAngle = currentAngle;
        dragDelta = 0;
        dragVel = 0;
        angleVel = 0;
        if (drumStage.setPointerCapture) drumStage.setPointerCapture(event.pointerId);
      });

      drumStage.addEventListener("pointermove", function (event) {
        if (!dragging) return;
        var now = performance.now();
        var dx = event.clientX - lastMoveX;
        var dtMs = Math.max(4, now - lastMoveTime);
        dragDelta = event.clientX - dragStartX;
        if (event.cancelable && Math.abs(dragDelta) > 6) event.preventDefault();
        var instantVel = ((dx * 0.24) / dtMs) * 1000;
        dragVel = dragVel * 0.45 + instantVel * 0.55;
        lastMoveX = event.clientX;
        lastMoveTime = now;
        currentAngle = dragStartAngle + dragDelta * 0.24;
        renderDrum(currentAngle);
        var nearestStep = Math.round(-currentAngle / drumStep);
        var nearestIdx = ((nearestStep % totalCards) + totalCards) % totalCards;
        if (nearestIdx !== drumIndex) syncMeta(nearestIdx);
      });

      var endDrag = function () {
        if (!dragging) return;
        dragging = false;
        var moved = Math.abs(dragDelta) > 10;
        if (moved) {
          suppressClick = true;
          window.setTimeout(function () { suppressClick = false; }, 0);
        }
        var stale = performance.now() - lastMoveTime > 80;
        var releaseVel = stale ? 0 : Math.max(-720, Math.min(720, dragVel));
        angleVel = releaseVel;
        var projected = currentAngle + releaseVel * 0.14;
        var targetStep = Math.round(-projected / drumStep);
        if (Math.abs(dragDelta) > 36 && targetStep === virtualStep && Math.abs(releaseVel) < 40) {
          targetStep += dragDelta < 0 ? 1 : -1;
        }
        goToStep(targetStep);
      };

      drumStage.addEventListener("pointerup", endDrag);
      drumStage.addEventListener("pointercancel", endDrag);
    }

    renderDrum(0);
    syncMeta(0);
  }

  /* Contact form */
  var form = document.getElementById("brief-form");
  if (form) {
    var nameField = document.getElementById("name");
    var emailField = document.getElementById("email");
    var problemField = document.getElementById("problem");
    var status = document.getElementById("form-status");

    var fields = [
      { input: nameField, error: "name-error", message: "Tell us your name." },
      { input: emailField, error: "email-error", message: "Use an email address we can reply to." },
      { input: problemField, error: "problem-error", message: "A sentence about the problem is enough." }
    ];

    function setError(field, message) {
      var errorNode = document.getElementById(field.error);
      if (!field.input) return;
      if (message) {
        field.input.setAttribute("aria-invalid", "true");
        if (errorNode) errorNode.textContent = message;
      } else {
        field.input.removeAttribute("aria-invalid");
        if (errorNode) errorNode.textContent = "";
      }
    }

    fields.forEach(function (field) {
      if (!field.input) return;
      field.input.addEventListener("input", function () { setError(field, ""); });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (status) status.textContent = "";

      var name = nameField ? nameField.value.trim() : "";
      var email = emailField ? emailField.value.trim() : "";
      var problem = problemField ? problemField.value.trim() : "";
      var ok = true;
      var firstInvalid = null;

      if (!name) {
        setError(fields[0], fields[0].message);
        ok = false;
        firstInvalid = firstInvalid || nameField;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError(fields[1], fields[1].message);
        ok = false;
        firstInvalid = firstInvalid || emailField;
      }
      if (problem.length < 8) {
        setError(fields[2], fields[2].message);
        ok = false;
        firstInvalid = firstInvalid || problemField;
      }

      if (!ok) {
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      var subject = "Problem brief from " + name;
      var body = [
        "Problem brief",
        "",
        "Name: " + name,
        "Email: " + email,
        "",
        "What we are trying to solve:",
        problem
      ].join("\n");

      var href = "mailto:" + CONTACT_EMAIL +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);

      if (status) {
        status.textContent = "Your email client should open with the brief. If it does not, write to " + CONTACT_EMAIL + ".";
      }
      window.location.href = href;
    });
  }
})();

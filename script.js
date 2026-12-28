/* ===== ZELKO z'aming — scripts ===== */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  // ---- Réglages du compteur d'abonnés ----
  var CHANNEL_ID = "UCns9LZ2CuijSZ1PeI1AIOpA"; // @ZELKO-Z
  var GOAL = 100;
  var FALLBACK = 27;          // dernier nombre connu (28 déc. 2026)
  var REFRESH_MS = 30000;     // rafraîchissement toutes les 30 s
  var CHANNEL_URL = "https://www.youtube.com/@ZELKO-Z";

  // Sources publiques sans clé API (les deux autorisent les appels depuis un autre site : CORS *)
  var SOURCES = [
    {
      name: "socialcounts",
      url: "https://api.socialcounts.org/youtube-live-subscriber-count/" + CHANNEL_ID,
      parse: function (d) {
        var c = d && d.counters;
        if (!c) return null;
        if (c.api && typeof c.api.subscriberCount === "number") return c.api.subscriberCount;
        if (c.estimation && typeof c.estimation.subscriberCount === "number") return c.estimation.subscriberCount;
        return null;
      }
    },
    {
      name: "mixerno",
      url: "https://mixerno.space/api/youtube-channel-counter/user/" + CHANNEL_ID,
      parse: function (d) {
        if (!d || !Array.isArray(d.counts)) return null;
        var api = d.counts.find(function (x) { return x.value === "apisubscribers"; });
        var est = d.counts.find(function (x) { return x.value === "subscribers"; });
        var pick = api && api.count > 0 ? api : est;
        return pick ? Number(pick.count) : null;
      }
    }
  ];

  var elCount = document.getElementById("sub-count");
  var elFill = document.getElementById("goal-fill");
  var elPct = document.getElementById("goal-pct");
  var elBar = document.getElementById("goal-bar");
  var elLeft = document.getElementById("goal-left");
  var elPill = document.getElementById("live-pill");
  var elLabel = document.getElementById("live-label");
  var elNote = document.getElementById("counter-note");
  var current = null;
  var fmt = new Intl.NumberFormat("fr-FR");

  function updateGoal(n) {
    var pct = Math.max(0, Math.min(100, (n / GOAL) * 100));
    var pctText = (pct < 10 ? pct.toFixed(1).replace(".", ",").replace(",0", "") : Math.round(pct)) + " %";
    elFill.style.width = pct + "%";
    elPct.textContent = pctText;
    elBar.setAttribute("aria-valuenow", String(Math.round(pct)));
    var left = GOAL - n;
    if (left > 0) {
      elLeft.textContent = "Plus que " + fmt.format(left) + " abonné" + (left > 1 ? "s" : "") + " pour atteindre " + GOAL + " ! 🚀";
    } else {
      elLeft.textContent = "Objectif " + GOAL + " atteint ! Merci à tous 🎉 Prochain objectif : 1 000 !";
    }
  }

  function animateNumber(from, to) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      elCount.textContent = fmt.format(to);
      return;
    }
    var start = performance.now();
    var dur = 900;
    function step(t) {
      var p = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      elCount.textContent = fmt.format(Math.round(from + (to - from) * eased));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function showCount(n, live) {
    if (current !== n) {
      var from = current === null ? 0 : current;
      animateNumber(from, n);
      if (current !== null) {
        elCount.classList.add("bump");
        setTimeout(function () { elCount.classList.remove("bump"); }, 300);
      }
      current = n;
    }
    updateGoal(n);
    if (live) {
      elPill.classList.remove("is-fallback");
      elLabel.textContent = "En direct";
      elNote.textContent = "Mis à jour en temps réel";
    } else {
      elPill.classList.add("is-fallback");
      elLabel.textContent = "Dernier chiffre connu";
      elNote.innerHTML = 'Compteur en direct indisponible pour le moment — <a href="' + CHANNEL_URL + '" target="_blank" rel="noopener">voir la chaîne YouTube</a>';
    }
  }

  function fetchJSON(url, timeout) {
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, timeout || 8000);
    return fetch(url, { cache: "no-store", signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.text();
      })
      .then(function (t) { clearTimeout(timer); return JSON.parse(t); })
      .catch(function (e) { clearTimeout(timer); throw e; });
  }

  function refresh() {
    var i = 0;
    function tryNext() {
      if (i >= SOURCES.length) {
        if (current === null) showCount(FALLBACK, false);
        return;
      }
      var src = SOURCES[i++];
      fetchJSON(src.url)
        .then(function (data) {
          var n = src.parse(data);
          if (typeof n === "number" && isFinite(n) && n >= 0) {
            showCount(n, true);
          } else {
            tryNext();
          }
        })
        .catch(tryNext);
    }
    tryNext();
  }

  updateGoal(FALLBACK);
  refresh();
  setInterval(refresh, REFRESH_MS);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) refresh();
  });

  // ---- Menu mobile ----
  var toggle = document.querySelector(".nav-toggle");
  var links = document.getElementById("nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // ---- Apparition au défilement ----
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("visible");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("visible"); });
  }
  // Sécurité : tout afficher après 2,5 s même si l'animation ne s'est pas déclenchée
  setTimeout(function () {
    reveals.forEach(function (el) { el.classList.add("visible"); });
  }, 2500);

  // ---- Année du pied de page ----
  var y = document.getElementById("year");
  if (y) y.textContent = String(new Date().getFullYear());
})();

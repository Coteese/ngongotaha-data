/* =========================================================
   NGONGOTAHA AFC - content.js
   Loads site-content.json from the club data repo and fills in:
   top bar, latest news, sponsors, senior teams + coaches, hire page,
   development articles, sponsors page and upcoming programs.
   (The shop is handled by shop.js, which reads window.SiteContentPromise.)

   If the data can't be loaded, the page keeps the content that is
   already written in its HTML, so nothing ever goes blank.

   Add this ONE line at the bottom of every page, just before </body>:
       <script src="content.js"></script>
   ========================================================= */
(function () {
  "use strict";

  var DATA_URL = "https://coteese.github.io/ngongotaha-data/site-content.json";
  var CACHE_KEY = "ngoSiteContentCache";

  function $(s, r) { return (r || document).querySelector(s); }

  /* Add ?debug=1 to any page address to see a green status box explaining what this script is doing. */
  var DEBUG = /[?&]debug\b/.test(location.search), dbox = null;
  function log(msg) {
    if (!DEBUG) { return; }
    if (!dbox) {
      dbox = document.createElement("pre");
      dbox.style.cssText = "position:fixed;z-index:99999;bottom:8px;left:8px;right:8px;max-height:45vh;overflow:auto;margin:0;padding:10px;background:#000;color:#0f0;font:12px/1.4 monospace;white-space:pre-wrap;border:1px solid #0f0";
      document.body.appendChild(dbox);
    }
    dbox.textContent += msg + "\n";
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* Blank line = new paragraph. **bold** is supported. */
  function rich(t) {
    return String(t || "").split(/\n\s*\n/).map(function (p) { return p.trim(); })
      .filter(Boolean).map(function (p) {
        return "<p>" + esc(p).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br>") + "</p>";
      }).join("");
  }

  function bg(u) { return "background-image:url('" + esc(u) + "')"; }
  function shown(a) { return (a || []).filter(function (x) { return x.visible !== false; }); }

  /* ---------------- TOP BAR ---------------- */

  function navLink(i) {
    return '<a href="' + esc(i.url) + '"' + (i.newTab ? ' target="_blank" rel="noopener noreferrer"' : "") + ">" + esc(i.label) + "</a>";
  }

  function renderNav(d) {
    var box = $(".nav-links");
    if (!box || !Array.isArray(d.navTop) || !d.navTop.length) { return; }

    var links = shown(d.navDropdown);
    var cells = shown(d.navTop).map(function (i) {
      if (i.dropdown) {
        /* only the links belonging to this dropdown; older links belong to Teams (n7) */
        var kids = links.filter(function (k) { return (k.menu || "n7") === i.id; });
        if (!kids.length) { return ""; }
        return '<div class="dropdown"><button class="dropbtn" data-ngo="1" type="button" aria-haspopup="true" aria-expanded="false">' +
          esc(i.label) + '</button><div class="dropdown-content">' + kids.map(navLink).join("") + "</div></div>";
      }
      return navLink(i);
    }).filter(Boolean);

    var html = "";
    for (var x = 0; x < cells.length; x += 2) {
      html += '<div style="display:flex;flex-direction:column;align-items:center;">' + cells[x] + (cells[x + 1] || "") + "</div>";
    }
    box.innerHTML = html;
  }

  /* Dropdown behaviour for the rebuilt top bar (works on phone and desktop). */
  (function () {
    var mq = window.matchMedia("(max-width: 900px)");

    function closeAll() {
      document.querySelectorAll(".dropdown.mobile-open").forEach(function (d) {
        d.classList.remove("mobile-open");
        var b = d.querySelector(".dropbtn");
        if (b) { b.setAttribute("aria-expanded", "false"); }
      });
    }

    function place(d) {
      var m = d.querySelector(".dropdown-content"), b = d.querySelector(".dropbtn"), nav = document.getElementById("navbar");
      if (!mq.matches) { m.style.top = m.style.left = m.style.transform = ""; return; }
      var br = b.getBoundingClientRect(), nr = nav ? nav.getBoundingClientRect() : br, w = m.offsetWidth || 190;
      m.style.top = (Math.max(br.bottom, nr.bottom) + 6) + "px";
      m.style.left = Math.max(10, Math.min(br.left + br.width / 2 - w / 2, window.innerWidth - w - 10)) + "px";
      m.style.transform = "none";
    }

    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest(".dropbtn[data-ngo]");
      if (!b) { if (!(e.target.closest && e.target.closest(".dropdown[data-open]"))) { closeAll(); } return; }
      e.preventDefault();
      var d = b.parentNode, was = d.classList.contains("mobile-open");
      closeAll();
      if (!was) { d.classList.add("mobile-open"); b.setAttribute("aria-expanded", "true"); place(d); }
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeAll(); } });
    window.addEventListener("resize", function () {
      document.querySelectorAll(".dropdown.mobile-open").forEach(place);
    });
    document.addEventListener("mouseover", function (e) {
      var d = e.target.closest && e.target.closest(".dropdown");
      if (d && d.querySelector(".dropbtn[data-ngo]")) { place(d); }
    });
    var nl = $(".nav-links");
    if (nl) { nl.addEventListener("scroll", closeAll, { passive: true }); }
  })();

  /* ---------------- HOME: LATEST NEWS ---------------- */

  function renderNews(d) {
    var grid = $(".latest-news-section .latest-news-grid");
    if (!grid || !Array.isArray(d.news)) { return; }
    var a = shown(d.news);

    if (typeof newsArticles !== "undefined") {   /* the popup reads from java.js */
      Object.keys(newsArticles).forEach(function (k) { delete newsArticles[k]; });
      a.forEach(function (x) {
        newsArticles[x.id] = { image: x.image, kicker: x.kicker, date: x.date, title: x.title, story: rich(x.body || x.summary) };
      });
    }

    grid.innerHTML = a.map(function (x) {
      return '<button type="button" class="latest-news-card' + (x.featured ? " latest-history" : "") + '" onclick="openNews(\'' + esc(x.id) + '\')">' +
        '<div class="latest-news-image"><img src="' + esc(x.image) + '" alt="" loading="lazy">' +
        (x.date ? '<div class="latest-news-date">' + esc(x.date) + "</div>" : "") + "</div>" +
        '<div class="latest-news-content"><span class="latest-news-kicker">' + esc(x.kicker) + "</span><h3>" + esc(x.title) + "</h3><p>" +
        esc(x.summary) + '</p><span class="read-story">Read full story \u2192</span></div></button>';
    }).join("");
  }

  /* ---------------- HOME: SPONSORS ---------------- */

  function renderSponsors(d) {
    var g = $(".sponsors-group");
    if (!g || !Array.isArray(d.sponsors)) { return; }
    g.innerHTML = shown(d.sponsors).map(function (s) {
      var im = '<img src="' + esc(s.image) + '" alt="' + esc(s.name) + '">';
      return s.link
        ? '<a href="' + esc(s.link) + '" target="_blank" rel="noopener noreferrer" class="sponsor-item">' + im + "</a>"
        : '<div class="sponsor-item">' + im + "</div>";
    }).join("");
    setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 60);
  }

  /* ---------------- SENIORS PAGE ---------------- */

  function personCard(kicker, title, body, image) {
    return '<article class="latest-news-card"><div class="latest-news-image"><img src="' + esc(image) + '" alt="' + esc(title) +
      '" loading="lazy"></div><div class="latest-news-content"><span class="latest-news-kicker">' + esc(kicker) + "</span><h3>" +
      esc(title) + "</h3>" + body + "</div></article>";
  }

  function renderSenior(d) {
    if (!document.body.classList.contains("page-senior")) { return; }

    var teams = $("main > .section .latest-news-grid:not(#scorersGrid)");
    if (teams && Array.isArray(d.seniorTeams)) {
      teams.innerHTML = shown(d.seniorTeams).map(function (x) {
        return personCard(x.kicker, x.title, rich(x.text), x.image);
      }).join("");
    }

    var coaches = $(".senior-coaches-grid");
    if (coaches && Array.isArray(d.coaches)) {
      coaches.innerHTML = shown(d.coaches).map(function (x) {
        return personCard(x.team, x.name, "<p><strong>" + esc(x.role) + "</strong></p>" + rich(x.bio), x.image);
      }).join("");
    }
  }

  /* ---------------- HIRE PAGE ---------------- */

  function renderHire(d) {
    if (!$(".hire-hero")) { return; }
    var h = d.hire || {};

    if (h.tagline) { $(".hire-hero h2").textContent = h.tagline; }
    if (h.intro) { $(".hire-hero p").textContent = h.intro; }

    if (Array.isArray(d.hireOptions)) {
      $(".hire-options").innerHTML = d.hireOptions.map(function (o) {
        return '<div class="hire-option"><div class="hire-option-image" style="' + bg(o.image) + '"></div><div class="hire-option-overlay"></div>' +
          '<div class="hire-option-content"><span class="hire-option-kicker">' + esc(o.kicker) + "</span><h3>" + esc(o.title) +
          "</h3><p>" + esc(o.text) + "</p></div></div>";
      }).join("");
    }

    if (Array.isArray(d.hireCastles)) {
      $(".castle-grid").innerHTML = shown(d.hireCastles).map(function (c) {
        return '<div class="castle-card" data-ngo="1" data-castle="' + esc(c.name) + '"><div class="castle-image" style="' + bg(c.image) +
          '"></div><div class="castle-checkbox">\u2713</div><div class="castle-info"><h3>' + esc(c.name) + "</h3><p>" + esc(c.text) + "</p></div></div>";
      }).join("");
      if (typeof updateCastleSummary === "function") { updateCastleSummary(); }
    }

    if (h.roomsTitle) {
      $(".rooms-preview-text").innerHTML = "<h3>" + esc(h.roomsTitle) + "</h3>" + rich(h.roomsText);
    }
    if (h.roomsImage) { $(".rooms-preview-image").style.backgroundImage = "url('" + h.roomsImage.replace(/'/g, "%27") + "')"; }

    if (Array.isArray(d.hireInfo)) {
      $(".hire-info-grid").innerHTML = d.hireInfo.map(function (c) {
        return '<div class="hire-info-card"><div class="hire-info-icon">' + esc(c.icon) + "</div><h3>" + esc(c.title) + "</h3><p>" + esc(c.text) + "</p></div>";
      }).join("");
    }
  }

  /* ---------------- DEVELOPMENT PAGE: ARTICLES ---------------- */

  function renderPathway(d) {
    var box = $("#pathwayArticles");
    if (!box || !Array.isArray(d.pathwayArticles)) { return; }
    var a = shown(d.pathwayArticles), sec = $("#pdArticlesSection");
    if (sec) { sec.hidden = !a.length; }
    box.innerHTML = a.map(function (x) {
      return '<article class="latest-news-card"><div class="latest-news-image"><img src="' + esc(x.image) + '" alt="" loading="lazy"></div>' +
        '<div class="latest-news-content">' + (x.kicker ? '<span class="latest-news-kicker">' + esc(x.kicker) + "</span>" : "") +
        "<h3>" + esc(x.title) + "</h3>" + rich(x.text) +
        (x.link ? '<a class="read-story" href="' + esc(x.link) + '" target="_blank" rel="noopener noreferrer">' + esc(x.linkLabel || "Read more") + " \u2192</a>" : "") +
        "</div></article>";
    }).join("");
    if (window.pdObserve) { window.pdObserve(box); }
  }

  /* ---------------- SPONSORS PAGE ---------------- */

  function renderSponsorsPage(d) {
    var grid = $("#sponsorsGrid");
    if (!grid || !Array.isArray(d.sponsors)) { return; }
    var a = shown(d.sponsors), sec = $("#sponsorsSection");
    if (sec) { sec.hidden = !a.length; }
    grid.innerHTML = a.map(function (s, n) {
      var im = '<img src="' + esc(s.image) + '" alt="' + esc(s.name) + '" loading="lazy">';
      var cls = "sp-card pd-reveal", st = ' style="--d:' + ((n % 4) * 0.08).toFixed(2) + 's"';
      return s.link
        ? '<a class="' + cls + '"' + st + ' href="' + esc(s.link) + '" target="_blank" rel="noopener noreferrer" title="' + esc(s.name) + '">' + im + "</a>"
        : '<div class="' + cls + '"' + st + ">" + im + "</div>";
    }).join("");
    if (window.pdObserve) { window.pdObserve(grid); }
  }

  /* ---------------- PROGRAMS PAGE ---------------- */

  function renderPrograms(d) {
    var list = $("#programsList");
    if (!list || !Array.isArray(d.programs)) { return; }
    var a = shown(d.programs), empty = $("#programsEmpty");
    if (empty) { empty.hidden = a.length > 0; }
    list.innerHTML = a.map(function (x) {
      var img = '<img src="' + esc(x.image) + '" alt="' + esc(x.title) + ' poster" loading="lazy">';
      var poster = x.link
        ? '<a class="prog-poster" href="' + esc(x.link) + '" target="_blank" rel="noopener noreferrer">' + img + "</a>"
        : '<div class="prog-poster">' + img + "</div>";
      return '<article class="prog pd-reveal">' + poster + '<div class="prog-info">' +
        (x.kicker ? '<span class="prog-kicker">' + esc(x.kicker) + "</span>" : "") +
        "<h3>" + esc(x.title) + "</h3>" +
        (x.keyInfo ? '<div class="prog-keylabel">Key info</div><div class="prog-key">' + rich(x.keyInfo) + "</div>" : "") +
        (x.link ? '<a class="registration-button prog-btn" href="' + esc(x.link) + '" target="_blank" rel="noopener noreferrer">' + esc(x.linkLabel || "Register now") + "</a>" : "") +
        "</div></article>";
    }).join("");
    if (window.pdObserve) { window.pdObserve(list); }
  }

  document.addEventListener("click", function (e) {
    var c = e.target.closest && e.target.closest(".castle-card[data-ngo]");
    if (!c) { return; }
    c.classList.toggle("selected");
    if (typeof updateCastleSummary === "function") { updateCastleSummary(); }
  });

  /* ---------------- RUN ---------------- */

  function apply(d) {
    if (!d || typeof d !== "object") { log("apply: no data to use"); return; }
    ["navTop", "navDropdown", "news", "sponsors", "seniorTeams", "coaches", "hire", "hireOptions", "hireCastles", "hireInfo", "shopProducts", "pathwayArticles", "programs"].forEach(function (k) {
      log("data." + k + ": " + (Array.isArray(d[k]) ? d[k].length + " items" : (d[k] ? "present" : "MISSING")));
    });
    [[".nav-links", "top bar"], [".latest-news-section .latest-news-grid", "news grid"], [".sponsors-group", "sponsor group"]].forEach(function (c) {
      if (document.querySelector(c[0])) { log("page has " + c[1] + ": yes"); }
    });
    [renderNav, renderNews, renderSponsors, renderSenior, renderHire, renderPathway, renderSponsorsPage, renderPrograms].forEach(function (fn) {
      try { fn(d); } catch (err) { if (window.console) { console.warn("content.js:", fn.name, err); } }
    });
  }

  log("content.js loaded from " + (document.currentScript ? document.currentScript.src : "?"));
  var cached = null;
  try { cached = JSON.parse(localStorage.getItem(CACHE_KEY)); } catch (e) { /* ignore */ }

  window.SiteContent = cached;
  apply(cached);   /* instant, from the last visit */

  window.SiteContentPromise = new Promise(function (resolve) {
    var finished = false;
    function finish(d) { if (!finished) { finished = true; resolve(d); } }
    setTimeout(function () { finish(cached); }, 4000);

    fetch(DATA_URL + "?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) { throw new Error("HTTP " + r.status); } return r.text(); })
      .then(function (txt) {
        var fresh = JSON.parse(txt);
        window.SiteContent = fresh;
        var changed = true;
        try {
          changed = txt !== localStorage.getItem(CACHE_KEY + "Raw");
          localStorage.setItem(CACHE_KEY, txt); localStorage.setItem(CACHE_KEY + "Raw", txt);
        } catch (e) { /* storage blocked: carry on without a saved copy */ }
        log("fetched site-content.json OK (" + txt.length + " characters)");
        if (changed || !cached) { apply(fresh); }
        finish(fresh);
      })
      .catch(function (err) {
        log("FAILED to fetch site-content.json: " + err.message);
        if (window.console) { console.warn("content.js: could not load site-content.json (" + err.message + "). Has it been created in the admin yet?"); }
        finish(cached);
      });
  });
})();

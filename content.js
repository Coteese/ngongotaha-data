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
  /* Teams switched off in the admin (Teams Page > Teams on/off) are hidden everywhere they appear. */
  var TEAMS_ON = {};
  var TEAM_PAGES = { "senior-teams.html": "senior", "junior-teams.html": "junior", "youth.html": "youth", "womens-teams.html": "womens" };
  var TEAM_IDS = { pm1: "junior", pm2: "junior", pm3: "junior", pm4: "junior", pm5: "junior", pm6: "youth", pm7: "bay1", pm8: "seniorMen", pm9: "senior" };
  function teamOf(x) {
    if (x.team) { return x.team; }
    if (TEAM_IDS[x.id]) { return TEAM_IDS[x.id]; }
    return TEAM_PAGES[String(x.link || x.url || "").split(/[#?]/)[0]] || "";
  }
  function isOff(x) { var t = teamOf(x); return !!t && TEAMS_ON[t] === false; }
  function shown(a) { return (a || []).filter(function (x) { return x.visible !== false && !isOff(x); }); }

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

    var coaches = $(".senior-coaches-grid"), cs = $("#coachesSection");
    if (coaches && Array.isArray(d.coaches)) {
      var list = shown(d.coaches);
      coaches.innerHTML = list.map(function (x) {
        return personCard(x.team, x.name, "<p><strong>" + esc(x.role) + "</strong></p>" + rich(x.bio), x.image);
      }).join("");
      /* No coaches listed: the whole Coaching Team section is hidden. */
      if (cs) { cs.style.display = list.length ? "" : "none"; }
    }
  }

  /* ---------------- EDITABLE WORDING ----------------
     Any element with data-edit="group.key" takes its words from d.group.key.
     Blank = hide that bit; not saved yet = keep the wording already on the page. */

  function renderEditable(d) {
    document.querySelectorAll("[data-edit]").forEach(function (n) {
      var parts = n.getAttribute("data-edit").split(".");
      var g = d[parts[0]];
      if (!g || typeof g !== "object" || !Object.prototype.hasOwnProperty.call(g, parts[1])) { return; }
      var v = String(g[parts[1]] == null ? "" : g[parts[1]]).trim();
      if (v) { n.textContent = v; n.style.display = ""; } else { n.style.display = "none"; }
    });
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

  /* ---------------- TEAMS PAGE ---------------- */

  function renderTeams(d) {
    var grid = $("#teamsGrid");
    if (!grid) { return; }
    var t = d.teamsPage || {};
    if (t.intro && $("#tlIntro")) { $("#tlIntro").textContent = t.intro; }
    if (t.ctaHeading && $("#tlCtaHeading")) { $("#tlCtaHeading").textContent = t.ctaHeading; }
    if (t.ctaText && $("#tlCtaText")) { $("#tlCtaText").textContent = t.ctaText; }
    if (!Array.isArray(d.teamsCards)) { return; }
    var a = shown(d.teamsCards), sec = $("#tlSection");
    if (sec) { sec.hidden = !a.length; }
    grid.innerHTML = a.map(function (x, n) {
      return '<a class="tl-card pd-reveal" style="--d:' + (n * 0.1).toFixed(1) + "s;" + bg(x.image) + '" href="' + esc(x.link || "#") + '">' +
        '<div class="tl-card-body"><span class="tl-kicker">' + esc(x.kicker) + "</span><h3>" + esc(x.title) + "</h3>" +
        (x.text ? "<p>" + esc(x.text) + "</p>" : "") +
        '<span class="tl-link">' + esc(x.linkLabel || "View teams") + " <span>\u2192</span></span></div></a>";
    }).join("");
    if (window.pdObserve) { window.pdObserve(grid); }
  }

  /* ---------------- TEAMS PAGE: PATHWAY MAP ---------------- */

  var FORMS = {
    "3v3": [[1, 2]], "5v5": [[1], [2, 2]], "7v7": [[1], [2, 3, 1]], "9v9": [[1], [3, 3, 2]], "11v11": [[1], [4, 4, 2]]
  };
  var FORMS_FLAT = { "3v3": [1, 2], "5v5": [1, 2, 2], "7v7": [1, 2, 3, 1], "9v9": [1, 3, 3, 2], "11v11": [1, 4, 4, 2] };

  function pitchSvg(fmt, dashed) {
    var W = 160, H = 100, o = "", sw = dashed ? ' stroke-dasharray="5 4"' : "";
    o += '<rect x="2" y="2" width="156" height="96" fill="#222" stroke="#fff" stroke-width="2"' + sw + "/>";
    o += '<line x1="80" y1="2" x2="80" y2="98" stroke="#fff" stroke-width="1.5"/>';
    if (fmt !== "play") {
      o += '<circle cx="80" cy="50" r="11" fill="none" stroke="#fff" stroke-width="1.3"/>';
      o += '<rect x="2" y="32" width="16" height="36" fill="none" stroke="#fff" stroke-width="1.3"/><rect x="142" y="32" width="16" height="36" fill="none" stroke="#fff" stroke-width="1.3"/>';
    }
    var dots = [];
    if (fmt === "play") {
      dots = [[30, 30, 0], [48, 68, 0], [64, 40, 0], [100, 28, 1], [118, 62, 1], [132, 40, 1]];
    } else {
      var lines = FORMS_FLAT[fmt] || FORMS_FLAT["11v11"];
      lines.forEach(function (n, li) {
        var x = li === 0 && lines[0] === 1 && fmt !== "3v3" ? 10 : 16 + li * (58 / Math.max(lines.length - 1, 1));
        for (var k = 0; k < n; k++) {
          var y = 12 + (k + 0.5) * (76 / n);
          dots.push([x, y, 0]); dots.push([W - x, y, 1]);
        }
      });
    }
    dots.forEach(function (d) {
      o += '<circle cx="' + d[0].toFixed(1) + '" cy="' + d[1].toFixed(1) + '" r="4" fill="' + (d[2] ? "#fff" : "#ff6a00") + '"/>';
    });
    return '<svg class="pm-pitch" viewBox="0 0 160 100" role="img" aria-hidden="true">' + o + "</svg>";
  }

  function renderPathMap(d) {
    var grid = $("#pmGrid");
    if (!grid || !Array.isArray(d.pathwayMap)) { return; }
    var all = shown(d.pathwayMap);
    var steps = all.filter(function (x) { return x.kind !== "extra"; });
    var extras = all.filter(function (x) { return x.kind === "extra"; });

    function card(x, n) {
      var top = x.kind === "top";
      return '<a class="pm-card pd-reveal' + (top ? " pm-top" : "") + '" style="--d:' + ((n % 4) * 0.08).toFixed(2) + 's" href="' + esc(x.link || "#") + '">' +
        (top ? "" : pitchSvg(x.format, !!x.tag)) +
        '<div class="pm-label">' + esc(x.label) + (x.tag ? '<span class="pm-tag">' + esc(x.tag) + "</span>" : "") + "</div>" +
        "<h3>" + esc(x.title) + "</h3>" + (x.text ? "<p>" + esc(x.text) + "</p>" : "") +
        '<span class="pm-go">' + esc(x.linkLabel || "Find out more") + " <span>\u2192</span></span></a>";
    }

    var sec = $("#pmSection");
    if (sec) { sec.hidden = !all.length; }
    grid.innerHTML = steps.map(card).join("");

    var ex = $("#pmExtra");
    if (ex) {
      ex.hidden = !extras.length;
      $("#pmExtraGrid").innerHTML = extras.map(function (x, n) {
        return '<a class="pm-card pd-reveal" style="--d:' + (n * 0.1).toFixed(1) + 's" href="' + esc(x.link || "#") + '">' + pitchSvg(x.format, false) +
          '<div class="pm-body"><div class="pm-label">' + esc(x.label) + "</div><h3>" + esc(x.title) + "</h3>" +
          (x.text ? "<p>" + esc(x.text) + "</p>" : "") + '<span class="pm-go">' + esc(x.linkLabel || "Find out more") + " <span>\u2192</span></span></div></a>";
      }).join("");
    }
    if (window.pdObserve) { window.pdObserve(sec || document); }
  }

  /* ---------------- TEAMS ON/OFF: homepage cards + direct page visits ---------------- */

  function renderTeamToggles(d) {
    document.querySelectorAll("[data-team]").forEach(function (n) {
      n.hidden = TEAMS_ON[n.getAttribute("data-team")] === false;
      n.style.display = n.hidden ? "none" : "";
    });

    var f = location.pathname.split("/").pop() || "index.html";
    if (!/\.\w+$/.test(f)) { f += ".html"; }
    var team = TEAM_PAGES[f], main = $("main:not(#ngoTeamOff)"), note = $("#ngoTeamOff");
    if (!team || !main) { return; }
    var off = TEAMS_ON[team] === false;
    main.style.display = off ? "none" : "";
    if (off && !note) {
      note = document.createElement("main");
      note.id = "ngoTeamOff";
      note.className = "content";
      note.innerHTML = '<section class="section registration-box" style="text-align:center"><h2>This Page Isn\'t Available Right Now</h2>' +
        '<p>We don\'t have this team running at the moment. Have a look at the rest of our teams.</p>' +
        '<a class="registration-button" href="teams.html">See All Teams</a></section>';
      main.parentNode.insertBefore(note, main);
    }
    if (note) { note.style.display = off ? "" : "none"; }
  }

  /* ---------------- YOUTH PAGE ---------------- */

  function renderYouth(d) {
    if (!$("#ytCards")) { return; }
    var y = d.youthPage || {};
    function set(id, v) { var e = $(id); if (e && v) { e.textContent = v; } }
    set("#ytHeroText", y.heroText); set("#ytBadge", y.badge); set("#ytHeading", y.heading); set("#ytIntro", y.intro);
    if ($("#ytBadge")) { $("#ytBadge").hidden = y.badge === ""; }
    var ns = $("#ytNoticeSection");
    if (ns) { ns.hidden = !(y.noticeTitle || y.noticeText); set("#ytNoticeTitle", y.noticeTitle); set("#ytNoticeText", y.noticeText); }

    var a = shown(d.youthSections), cs = $("#ytCardsSection");
    if (cs) { cs.hidden = !a.length; }
    $("#ytCards").innerHTML = a.map(function (x, n) {
      return '<article class="yt-card pd-reveal" style="--d:' + ((n % 3) * 0.1).toFixed(1) + 's">' +
        (x.image ? '<div class="yt-card-img" style="' + bg(x.image) + '"></div>' : "") +
        '<div class="yt-card-body">' + (x.kicker ? '<span class="yt-kicker">' + esc(x.kicker) + "</span>" : "") +
        "<h3>" + esc(x.title) + "</h3>" + rich(x.text) + "</div></article>";
    }).join("");

    set("#ytEoiHeading", y.eoiHeading); set("#ytEoiText", y.eoiText); set("#ytEoiNote", y.eoiNote);
    var b = $("#ytEoiBtn");
    if (b) {
      if (y.eoiLink) { b.href = y.eoiLink; }
      if (y.eoiLabel) { b.textContent = y.eoiLabel; }
    }
    if (window.pdObserve) { window.pdObserve(document); }
  }

  /* ---------------- CONTACT PAGE ---------------- */

  function renderContact(d) {
    if (!$("#ctEmails")) { return; }
    var c = d.contactInfo || {};

    var emails = shown(d.contactEmails), es = $("#ctEmailsSection");
    if (es) { es.hidden = !emails.length; }
    if ($("#ctIntro")) { $("#ctIntro").textContent = c.intro || ""; $("#ctIntro").hidden = !c.intro; }
    $("#ctEmails").innerHTML = emails.map(function (x) {
      return '<a class="ct-email" href="mailto:' + esc(x.email) + '"><small>' + esc(x.label) + "</small><strong>" + esc(x.email) + "</strong>" +
        (x.text ? "<span>" + esc(x.text) + "</span>" : "") + "</a>";
    }).join("");

    var people = shown(d.contactPeople), ps = $("#ctPeopleSection");
    if (ps) { ps.hidden = !people.length; }
    $("#ctPeople").innerHTML = people.map(function (x) {
      var ph = x.image ? '<div class="ct-photo" role="img" aria-label="' + esc(x.name) + '" style="' + bg(x.image) + '"></div>'
        : '<div class="ct-photo">' + esc(String(x.name || "?").charAt(0)) + "</div>";
      return '<article class="ct-person pd-reveal">' + ph + '<div class="ct-person-body"><span class="ct-role">' + esc(x.role) + "</span><h3>" + esc(x.name) + "</h3>" +
        (x.bio ? "<p>" + esc(x.bio) + "</p>" : "") +
        (x.email ? '<a href="mailto:' + esc(x.email) + '">' + esc(x.email) + "</a>" : "") +
        (x.phone ? '<a href="tel:' + esc(String(x.phone).replace(/[^0-9+]/g, "")) + '">' + esc(x.phone) + "</a>" : "") +
        "</div></article>";
    }).join("");

    var cards = [];
    if (c.phone) { cards.push(["Phone", '<a href="tel:' + esc(String(c.phone).replace(/[^0-9+]/g, "")) + '">' + esc(c.phone) + "</a>"]); }
    if (c.address) { cards.push(["Address", esc(c.address).replace(/\n/g, "<br>")]); }
    if (c.hours) { cards.push(["When to reach us", esc(c.hours).replace(/\n/g, "<br>")]); }
    var fs = $("#ctFindSection");
    if ($("#ctFind")) { $("#ctFind").innerHTML = cards.map(function (x) { return '<div class="ct-find-card"><b>' + x[0] + "</b><p>" + x[1] + "</p></div>"; }).join(""); }

    var btns = [];
    if (c.mapLink) { btns.push(["Get directions", c.mapLink]); }
    if (c.facebook) { btns.push(["Facebook", c.facebook]); }
    if (c.instagram) { btns.push(["Instagram", c.instagram]); }
    if ($("#ctButtons")) {
      $("#ctButtons").innerHTML = btns.map(function (b) {
        return '<a class="registration-button" href="' + esc(b[1]) + '" target="_blank" rel="noopener noreferrer">' + b[0] + "</a>";
      }).join("");
    }
    if (fs) { fs.hidden = !cards.length && !btns.length; }
    if (window.pdObserve) { window.pdObserve(document); }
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
    TEAMS_ON = (d.teamsOn && typeof d.teamsOn === "object") ? d.teamsOn : {};
    ["navTop", "navDropdown", "news", "sponsors", "seniorTeams", "coaches", "hire", "hireOptions", "hireCastles", "hireInfo", "shopProducts", "pathwayArticles", "programs", "teamsCards", "pathwayMap", "teamsOn", "seniorPage", "youthPage", "youthSections", "contactEmails", "contactPeople", "contactInfo"].forEach(function (k) {
      log("data." + k + ": " + (Array.isArray(d[k]) ? d[k].length + " items" : (d[k] ? "present" : "MISSING")));
    });
    [[".nav-links", "top bar"], [".latest-news-section .latest-news-grid", "news grid"], [".sponsors-group", "sponsor group"]].forEach(function (c) {
      if (document.querySelector(c[0])) { log("page has " + c[1] + ": yes"); }
    });
    [renderNav, renderNews, renderSponsors, renderSenior, renderHire, renderPathway, renderSponsorsPage, renderPrograms, renderTeams, renderPathMap, renderYouth, renderTeamToggles, renderEditable, renderContact].forEach(function (fn) {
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

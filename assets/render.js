/* Self-hosted math (KaTeX) and diagrams (Mermaid): no third-party CDN needed. */
(function () {
  var base = (document.currentScript && document.currentScript.src || "").replace(/render\.js.*$/, "");
  function renderMath() {
    if (!window.katex) return;
    document.querySelectorAll(".arithmatex:not([data-done])").forEach(function (el) {
      var t = el.textContent.trim(), display = false;
      if (t.indexOf("\\[") === 0) { display = true; t = t.slice(2, -2); }
      else if (t.indexOf("\\(") === 0) { t = t.slice(2, -2); }
      el.setAttribute("data-done", "1");
      try { window.katex.render(t, el, { displayMode: display, throwOnError: false, strict: "ignore", trust: false }); }
      catch (e) { /* leave source text */ }
    });
  }
  var mermaidLoading = null;
  function loadMermaid() {
    if (window.mermaid) return Promise.resolve();
    if (mermaidLoading) return mermaidLoading;
    mermaidLoading = new Promise(function (ok, bad) {
      var s = document.createElement("script"); s.src = base + "vendor/mermaid.min.js"; s.onload = ok; s.onerror = bad;
      document.head.appendChild(s);
    });
    return mermaidLoading;
  }
  var seq = 0;
  function renderDiagrams() {
    var nodes = document.querySelectorAll("pre.mdiagram:not([data-done])");
    if (!nodes.length) return;
    loadMermaid().then(function () {
      var dark = document.body.getAttribute("data-md-color-scheme") === "slate";
      window.mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: "base", themeVariables: dark ? { darkMode: true, primaryColor: "#16315f", primaryTextColor: "#eaf1ff", lineColor: "#5eead4", secondaryColor: "#0f3d3a", tertiaryColor: "#241a05" } : { primaryColor: "#e6f4f1", primaryBorderColor: "#0d9488", primaryTextColor: "#0b1f44", lineColor: "#0d9488", secondaryColor: "#fff4d6", tertiaryColor: "#eef2fb", fontSize: "15px" },
        fontFamily: "Inter, system-ui, sans-serif", flowchart: { useMaxWidth: true, htmlLabels: true }, timeline: { useMaxWidth: false, padding: 14 } });
      nodes.forEach(function (pre) {
        pre.setAttribute("data-done", "1");
        var src = pre.textContent;
        window.mermaid.render("mmd" + (++seq), src).then(function (r) {
          var d = document.createElement("div"); d.className = "diagram"; d.innerHTML = r.svg; pre.replaceWith(d);
        }).catch(function () { /* keep source visible */ });
      });
    });
  }
  function run() { renderMath(); renderDiagrams(); }
  if (window.document$) { window.document$.subscribe(run); } else { document.addEventListener("DOMContentLoaded", run); }
  window.addEventListener("load", run);
})();

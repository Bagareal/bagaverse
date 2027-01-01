/* Night Dial: the dial is a scroll-snapping track; the needle is fixed in the middle.
   Tuning = scrolling. Close to a station the text resolves, in between it is static.
   Optional: without JavaScript every station is visible and the dial is a row of links. */
(function () {
  var stage = document.getElementById("stage"), track = document.getElementById("track");
  if (!stage || !track) return;
  var set = document.querySelector(".set"), knob = document.querySelector("#knob i");
  var ro = document.getElementById("ro"), led = document.getElementById("led"), cv = document.getElementById("cv");
  var sts = [].slice.call(stage.querySelectorAll(".st")), marks = [].slice.call(track.querySelectorAll(".mk"));
  var N = sts.length, f0 = parseFloat(stage.dataset.f0), step = parseFloat(stage.dataset.step);
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W = marks[0].parentNode.offsetWidth || 120;
  var cur = -1, locked = false, drag = null, ledText = { on: stage.dataset.on, search: stage.dataset.search, stand: led.textContent };

  var idxOf = function (id) { for (var i = 0; i < N; i++) if (sts[i].id === id) return i; return 0; };
  function tune(i, smooth) {
    i = Math.max(0, Math.min(N - 1, i));
    track.scrollTo({ left: i * W, behavior: smooth && !reduce ? "smooth" : "auto" });
  }
  function show(i, lock) {
    if (i !== cur) {
      if (cur >= 0) { sts[cur].classList.remove("on"); marks[cur].removeAttribute("aria-current"); marks[cur].classList.remove("cur"); }
      sts[i].classList.add("on"); marks[i].setAttribute("aria-current", "true"); marks[i].classList.add("cur");
      stage.scrollTop = 0; cur = i;
    }
    if (lock !== locked) {
      locked = lock; set.classList.toggle("lock", lock);
      if (lock) { try { history.replaceState(null, "", i ? "#" + sts[i].id : location.pathname + location.search); } catch (e) {} }
    }
    led.textContent = lock ? (i ? ledText.on : ledText.stand) : ledText.search;
    led.className = "led" + (lock && i ? "" : " off");
    draw(true);
  }
  function onScroll() {
    var x = track.scrollLeft, i = Math.max(0, Math.min(N - 1, Math.round(x / W)));
    ro.textContent = (f0 + step * x / W).toFixed(2);
    knob.style.transform = "rotate(" + (x * 0.9) + "deg)";
    show(i, Math.abs(x - i * W) < 8 && !drag);
  }
  track.addEventListener("scroll", onScroll, { passive: true });

  /* drag with the mouse, wheel turns the dial */
  track.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag = { x: e.clientX, s: track.scrollLeft, moved: false };
  });
  window.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 4) { drag.moved = true; track.classList.add("drag"); }
    if (drag.moved) track.scrollLeft = drag.s - dx;
  });
  window.addEventListener("pointerup", function () {
    if (!drag) return;
    var moved = drag.moved; drag = null; track.classList.remove("drag");
    if (moved) { track.dataset.swallow = "1"; setTimeout(function () { delete track.dataset.swallow; }, 0); tune(Math.round(track.scrollLeft / W), true); }
  });
  track.addEventListener("click", function (e) { if (track.dataset.swallow) { e.preventDefault(); e.stopPropagation(); } }, true);
  track.addEventListener("wheel", function (e) {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { track.scrollLeft += e.deltaY; e.preventDefault(); }
  }, { passive: false });
  marks.forEach(function (m, i) { m.addEventListener("focus", function () { if (i !== cur) tune(i, true); }); });
  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight") { tune(cur + 1, true); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { tune(cur - 1, true); e.preventDefault(); }
  });
  window.addEventListener("hashchange", function () {
    var i = idxOf((location.hash || "#hello").slice(1));
    if (i !== cur || !locked) tune(i, true);
  });
  window.addEventListener("resize", function () { W = marks[0].parentNode.offsetWidth || 120; sizeCanvas(); tune(cur, false); });

  /* signal scope: static between stations, a clean wave on a station */
  var ctx = cv && cv.getContext("2d"), amp = 0, t = 0, raf = 0;
  function sizeCanvas() { if (cv) { cv.width = cv.clientWidth || 300; } }
  function draw(once) {
    if (!ctx) return;
    var w = cv.width, h = cv.height, mid = h / 2, target = locked ? 1 : 0;
    amp += (target - amp) * (once ? 1 : 0.08);
    ctx.fillStyle = "rgba(6,17,22," + (reduce || once ? 1 : 0.28) + ")"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = locked ? "#ffb347" : "#7fa3a6"; ctx.lineWidth = 2; ctx.beginPath();
    var k = 1 + (cur > 0 ? cur : 0);
    for (var x = 0; x <= w; x += 3) {
      var y;
      if (locked) y = mid + Math.sin(x * 0.02 * (1 + k * 0.13) + t) * 13 * amp + Math.sin(x * 0.07 + t * 1.7 * k * 0.3) * 7 * amp + Math.sin(x * 0.005 + k) * 5;
      else y = mid + (Math.random() - 0.5) * 42;
      x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  function loop() { t += 0.09; draw(false); raf = requestAnimationFrame(loop); }
  sizeCanvas();
  if (!reduce) { raf = requestAnimationFrame(loop); document.addEventListener("visibilitychange", function () { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(loop); }); }

  /* the page itself never scrolls: undo the browser's jump to #fragment targets */
  function pin() { if (window.scrollY || document.body.scrollTop) { window.scrollTo(0, 0); document.body.scrollTop = 0; } }
  window.addEventListener("scroll", pin); window.addEventListener("load", pin);
  var start = idxOf((location.hash || "#hello").slice(1));
  track.scrollLeft = start * W; onScroll(); if (!track.scrollLeft && !start) show(0, true);
})();

/* Cobalt Reel: lets a vertical mouse wheel scroll the reel sideways on wide screens. Optional; the page works without it. */
(function () {
  var r = document.getElementById("reel");
  if (!r || !window.matchMedia) return;
  var wide = window.matchMedia("(min-width: 901px)");
  r.addEventListener("wheel", function (ev) {
    if (!wide.matches || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
    var max = r.scrollWidth - r.clientWidth;
    if ((ev.deltaY < 0 && r.scrollLeft <= 0) || (ev.deltaY > 0 && r.scrollLeft >= max - 1)) return;
    ev.preventDefault();
    r.scrollBy({ left: ev.deltaY, behavior: "auto" });
  }, { passive: false });
})();

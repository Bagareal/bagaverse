/* Typing Dots: when a chat opens, its messages arrive one by one with a typing indicator.
   Optional: without JavaScript every chat is fully visible and reachable through the :target CSS rules. */
(function () {
  var threads = document.getElementById("threads");
  if (!threads) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var typingWord = threads.getAttribute("data-typing") || "typing";
  var skipWord = threads.getAttribute("data-skip") || "Show all";
  var chats = [].slice.call(document.querySelectorAll(".chat"));
  var timers = [], skipBtn = null, done = {};

  function clear() { timers.forEach(clearTimeout); timers = []; if (skipBtn) { skipBtn.remove(); skipBtn = null; } }
  function current() {
    var id = (location.hash || "").slice(1);
    var el = id && document.getElementById(id);
    return el && el.classList.contains("thread") ? el : document.getElementById("hello");
  }
  function mark(th) {
    chats.forEach(function (a) { a.classList.toggle("on", th.id !== "hello" && a.getAttribute("href").slice(-th.id.length - 1) === "#" + th.id); });
    var on = document.querySelector(".chat.on");
    if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest" });
  }
  function bottom(box) { box.scrollTop = box.scrollHeight; }
  function open() {
    clear();
    var th = current();
    mark(th);
    var box = th.querySelector(".msgs");
    var msgs = [].slice.call(box.querySelectorAll(".m"));
    var who = th.querySelector(".who p");
    var status = who.innerHTML;
    function finish() {
      clear(); done[th.id] = true;
      msgs.forEach(function (m) { m.classList.remove("pend"); });
      [].forEach.call(box.querySelectorAll(".typing"), function (t) { t.remove(); });
      who.innerHTML = status; bottom(box);
    }
    if (reduce || done[th.id] || th.offsetParent === null) { msgs.forEach(function (m) { m.classList.remove("pend"); }); return; }
    msgs.forEach(function (m) { m.classList.add("pend"); });
    skipBtn = document.createElement("button");
    skipBtn.type = "button"; skipBtn.className = "skip"; skipBtn.textContent = skipWord;
    skipBtn.addEventListener("click", finish);
    th.appendChild(skipBtn);
    var i = 0;
    function next() {
      if (i >= msgs.length) { finish(); return; }
      var m = msgs[i], incoming = m.classList.contains("in");
      if (!incoming) {
        timers.push(setTimeout(function () { m.classList.remove("pend"); bottom(box); i++; next(); }, i === 0 ? 150 : 450));
        return;
      }
      var dots = document.createElement("div");
      dots.className = "m in typing"; dots.setAttribute("aria-hidden", "true");
      dots.innerHTML = "<i></i><i></i><i></i>";
      box.insertBefore(dots, m);
      who.textContent = typingWord + "…"; bottom(box);
      var wait = i === 0 ? 450 : 500 + Math.min(900, (m.textContent || "").length * 4);
      timers.push(setTimeout(function () {
        dots.remove(); who.innerHTML = status; m.classList.remove("pend"); bottom(box); i++; next();
      }, wait));
    }
    next();
  }
  window.addEventListener("hashchange", open);
  open();
})();

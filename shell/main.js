/* NH.main — boot the game. */
(function () {
  window.NH = window.NH || {};

  function updateHud() {
    var st = NH.play.state();
    var left = 0;
    NH.people.forEach(function (p) { if (!NH.play.machine(p.id).fixed) left++; });
    document.getElementById("hud-trial").textContent =
      st.fixed + " جهاز اتصلح · " + left + " مستني";
    document.getElementById("hud-points").textContent = st.points + " نقطة";
  }

  NH.refreshAll = function () { updateHud(); };

  NH.boot = function () {
    var saved = NH.progress.load();
    if (saved && saved.reset) {
      NH.play.init();
      NH.ui.toast(saved.reason + " بدأنا من الأول.", "bad");
    } else {
      NH.play.init(saved);
    }
    NH.office.init();
    NH.case.init();
    NH.refreshAll();
  };

  window.addEventListener("DOMContentLoaded", NH.boot);
})();

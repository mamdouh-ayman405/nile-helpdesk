/* NH.progress — one versioned save in localStorage. */
(function () {
  window.NH = window.NH || {};
  var KEY = "nile-helpdesk.save";
  var VERSION = 4;
  var timer = null;

  NH.progress = {
    version: VERSION,
    load: function () {
      var raw;
      try { raw = localStorage.getItem(KEY); } catch (e) { return null; }
      if (!raw) return null;
      var data;
      try { data = JSON.parse(raw); } catch (e) { return { reset: true, reason: "الملف المحفوظ بايظ." }; }
      if (!data || data.v !== VERSION) return { reset: true, reason: "نسخة الحفظ قديمة." };
      return data;
    },
    save: function () {
      if (!NH.play) return;
      var data = Object.assign({ v: VERSION, at: Date.now() }, NH.play.snapshot());
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
    },
    saveSoon: function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(NH.progress.save, 400);
    },
    clear: function () { try { localStorage.removeItem(KEY); } catch (e) {} }
  };
})();

/* NH.art — the only code that turns a logical name into pixels.

   The room asks for "desk", the player asks for "walk_down"; this decides which
   file that is, how big it is and which cell of a sheet it comes from. Nothing
   outside this file needs to know a file name or a frame coordinate.
*/
(function () {
  window.NH = window.NH || {};
  var ART = null;
  var SCALE = 3;              // one art pixel is three screen units, everywhere

  function def() { return ART || (ART = NH.ART); }
  function url(src) { return def().base + src; }

  function tile(name) {
    var t = def().tiles[name];
    if (!t) { console.warn("NH.art: no tile", name); return ""; }
    return url(t.src);
  }

  /* a prop or an actor frame, as a plain box: url + width + height (+ sheet info) */
  function box(name) {
    var a = def();
    if (a.props[name]) {
      var p = a.props[name];
      return { url: url(p.src), w: p.size[0], h: p.size[1], sheet: null, fps: 0, anims: null };
    }
    if (a.actors[name]) {
      var s = a.actors[name];
      return {
        url: url(s.src), w: s.frame[0] * SCALE, h: s.frame[1] * SCALE, fps: s.fps || 4,
        sheet: { cols: s.grid[0], rows: s.grid[1], fw: s.frame[0], fh: s.frame[1] },
        anims: s.anims
      };
    }
    console.warn("NH.art: no art called", name);
    return { url: "", w: 48, h: 48, sheet: null, fps: 0, anims: null };
  }

  function frames(name, anim) {
    var b = box(name);
    return (b.anims && b.anims[anim]) || null;
  }

  function hasAnim(name, anim) {
    if (frames(name, anim)) return true;
    var def = NH.ART.actors[name];
    return !!(def && def.flipAnim && def.flipAnim[anim] && frames(name, def.flipAnim[anim]));
  }

  /* a sheet that only has front / back / side is mirrored for the fourth way */
  function resolve(name, anim) {
    var def = NH.ART.actors[name];
    if (def && def.flipAnim && def.flipAnim[anim]) {
      return { anim: def.flipAnim[anim], flip: true };
    }
    return { anim: anim, flip: false };
  }

  /* paint one frame of a sheet (or a whole still) onto an element */
  function applySprite(el, name, anim, index) {
    if (!el) return;
    var b = box(name);
    var r = b.sheet ? resolve(name, anim) : { anim: anim, flip: false };
    el.style.width = b.w + "px";
    el.style.height = b.h + "px";
    el.style.backgroundImage = b.url ? "url(" + b.url + ")" : "none";
    el.style.transform = r.flip ? "scaleX(-1)" : "";
    if (!b.sheet) {
      el.style.backgroundSize = "100% 100%";
      el.style.backgroundPosition = "0 0";
      return;
    }
    /* the sheet is scaled so one art pixel is the same size as on screen */
    var k = b.w / b.sheet.fw;
    el.style.backgroundSize = (b.sheet.cols * b.sheet.fw * k) + "px " + (b.sheet.rows * b.sheet.fh * k) + "px";
    var list = (b.anims && b.anims[r.anim]) || [[0, 0]];
    var f = list[Math.abs(index || 0) % list.length] || [0, 0];
    el.style.backgroundPosition = (-f[0] * b.sheet.fw * k) + "px " + (-f[1] * b.sheet.fh * k) + "px";
  }

  NH.art = {
    tile: tile,
    box: box,
    frames: frames,
    hasAnim: hasAnim,
    applySprite: applySprite,
    audit: function () {
      var a = def(), missing = [];
      Object.keys(a.tiles).forEach(function (k) { if (!a.tiles[k].src) missing.push("tile:" + k); });
      Object.keys(a.props).forEach(function (k) { if (!a.props[k].src) missing.push("prop:" + k); });
      Object.keys(a.actors).forEach(function (k) { if (!a.actors[k].src) missing.push("actor:" + k); });
      return missing;
    }
  };
})();

/* NH.office — the room: tap to walk, tap a person or a machine to use it.

   The grid and everything standing on it come from content/room.js, and every
   picture comes from content/art.js by logical name. Nothing in here knows a
   file name, a frame coordinate or the size of a drawing, so a new art pack or
   a bigger room is data, not code.
*/
(function () {
  window.NH = window.NH || {};

  var ROOM = NH.ROOM;
  var TILE = ROOM.tile || 48;
  var COLS = ROOM.cols;
  var ROWS = ROOM.rows.length;
  var W = COLS * TILE, H = ROWS * TILE;
  var DIRS = ["down", "up", "right", "left"];
  var WALK_SPEED = 430;          // screen units per second
  var REACH = 150;               // how close you must stand to use something

  var FLOOR_TOP = 0;
  for (var fr = 0; fr < ROWS; fr++) {
    if (ROOM.rows[fr].indexOf("f") !== -1) { FLOOR_TOP = fr * TILE; break; }
  }
  var FLOOR_BOTTOM = H - TILE / 2;

  var layout = [];               // resolved props: tile position + pixel rect
  var actors = {};               // id -> { sprite, art, anim, frame, t }
  var state = { x: 0, y: 0, tx: 0, ty: 0, facing: 0, frame: 0, moving: false, last: 0, anim: "idle_down" };
  var scene, player, sprite, pending = null;
  var tickN = 0;

  function tilePx(t) { return t * TILE; }
  function tileCentre(t) { return t * TILE + TILE / 2; }

  /* ---------------- the floor: runs of identical tiles are drawn as one strip ---------------- */
  function buildFloor() {
    var host = document.getElementById("floor");
    host.innerHTML = "";
    ROOM.rows.forEach(function (row, r) {
      var c = 0;
      while (c < row.length) {
        var ch = row[c], run = 1;
        while (c + run < row.length && row[c + run] === ch) run++;
        if (NH.art.tile(ch)) {
          var d = document.createElement("div");
          d.className = "tile";
          d.style.left = tilePx(c) + "px";
          d.style.top = tilePx(r) + "px";
          d.style.width = tilePx(run) + "px";
          d.style.height = TILE + "px";
          d.style.backgroundImage = "url(" + NH.art.tile(ch) + ")";
          host.appendChild(d);
        }
        c += run;
      }
    });
  }

  /* ---------------- what stands in the room ---------------- */
  function resolve(list) {
    return list.map(function (p) {
      var b = NH.art.box(p.art);
      var o = {};
      for (var k in p) o[k] = p[k];
      o.x = tilePx(p.at[0]) + (p.dx || 0);
      o.y = tilePx(p.at[1]) + (p.dy || 0);
      o.w = b.w;
      o.h = b.h;
      if (p.stand) o.stand = [tileCentre(p.stand[0]), tileCentre(p.stand[1])];
      return o;
    });
  }

  function propList() {
    var out = ROOM.props.slice();
    var m = ROOM.myDesk;
    if (m) {
      out.push({ id: "desk-me", art: "desk_mine", at: m.desk, z: 6, kind: "guide",
                 label: "دفتر الأعطال", stand: m.stand });
      if (m.monitor) out.push({ id: "monitor-me", art: "monitor", at: m.monitor, z: 7, deco: true, idle: "screen" });
      if (m.chair) out.push({ id: "chair-me", art: "chair", at: m.chair, z: 5, deco: true });
      if (m.tower) out.push({ id: "tower-me", art: "tower", at: m.tower, z: 5, deco: true, idle: "led" });
    }
    NH.people.forEach(function (p) {
      var s = p.spot;
      out.push({ id: "desk-" + p.id, art: "desk", at: s.desk, z: 3, deco: true, person: p.id });
      /* the chair sits behind the desk with the employee on it: the chair is drawn
         behind the person, the person behind the desk, so the desk hides their legs */
      if (s.chair) out.push({ id: "chair-" + p.id, art: "chair", at: s.chair, z: 1,
                              dx: -30, dy: 10, deco: true });
      out.push({ id: "emp-" + p.id, art: p.art || "employee", at: s.seat, z: 2, kind: "person",
                 person: p.id, stand: s.stand, label: p.name, anim: "idle", dy: 8 });
      out.push({ id: "tower-" + p.id, art: "tower", at: s.tower, z: 2, kind: "tower",
                 person: p.id, stand: s.towerStand, label: "جهاز " + p.name, idle: "led" });
    });
    return resolve(out);
  }

  function buildProps() {
    var host = document.getElementById("props");
    host.innerHTML = "";
    actors = {};
    layout = propList();
    layout.forEach(function (p) {
      var d = document.createElement("div");
      d.className = "prop";
      d.style.left = p.x + "px";
      d.style.top = p.y + "px";
      d.style.width = p.w + "px";
      d.style.height = p.h + "px";
      d.style.zIndex = p.z || 2;
      d.dataset.id = p.id;
      if (p.idle) d.classList.add("idle-" + p.idle);
      var art = document.createElement("div");
      art.className = "art";
      d.appendChild(art);
      NH.art.applySprite(art, p.art, p.anim || "idle", 0);
      if (p.label) {
        var tag = document.createElement("span");
        tag.className = "tag";
        tag.textContent = p.label;
        d.appendChild(tag);
      }
      if (NH.ART.actors[p.art]) {
        actors[p.id] = { sprite: art, art: p.art, anim: p.anim || "idle", frame: 0, t: 0 };
      }
      d.addEventListener("click", function (e) {
        e.stopPropagation();
        if (p.deco) {
          if (p.talk) bubble(p.talk, p.x + p.w / 2, p.y);
          else if (p.person) bubble(NH.play.person(p.person).hello, p.x + p.w / 2, p.y);
          return;
        }
        hideHint();
        walkTo(p.stand[0], p.stand[1], function () {
          if (p.kind === "person") talkTo(p.person);
          else if (p.kind === "tower") NH.case.open(p.person);
          else if (p.kind === "guide") NH.case.guide();
        });
      });
      host.appendChild(d);
    });
  }

  /* ---------------- walking ---------------- */
  function hideHint() {
    var h = document.getElementById("hint");
    if (h) h.classList.add("hidden");
  }

  function facingRow(dx, dy) {
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 2 : 3;
    return dy > 0 ? 0 : 1;
  }

  function fit() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var s = Math.min(vw / W, vh / H);
    scene.style.width = W + "px";
    scene.style.height = H + "px";
    scene.style.transform = "scale(" + s + ") translate(" + ((vw / s - W) / 2) + "px," + ((vh / s - H) / 2) + "px)";
  }

  function walkTo(x, y, cb) {
    state.tx = Math.max(TILE / 2, Math.min(W - TILE / 2, x));
    state.ty = Math.max(FLOOR_TOP + TILE, Math.min(FLOOR_BOTTOM, y));
    pending = cb || null;
    hidePlacard();
  }

  function playAnim(name) {
    if (state.anim === name) return;
    state.anim = name;
    state.frame = 0;
  }

  function tick(ts) {
    var dt = Math.min(0.05, (ts - (state.last || ts)) / 1000);
    state.last = ts;
    var dx = state.tx - state.x, dy = state.ty - state.y;
    var dist = Math.hypot(dx, dy);
    if (dist > 4) {
      var sp = WALK_SPEED * dt;
      state.x += (dx / dist) * Math.min(sp, dist);
      state.y += (dy / dist) * Math.min(sp, dist);
      state.facing = facingRow(dx, dy);
      state.frame += dt * 7;
      state.moving = true;
      playAnim("walk_" + DIRS[state.facing]);
    } else if (state.moving) {
      state.x = state.tx; state.y = state.ty;
      state.moving = false; state.frame = 0;
      playAnim("idle_" + DIRS[state.facing]);
      if (pending) { var cb = pending; pending = null; cb(); }
      else showPlacard(nearest());
    }
    if (++tickN % 15 === 0) {
      if (state.moving || document.querySelector(".dialog-wrap")) hidePlacard();
      else showPlacard(nearest());
    }
    player.style.transform = "translate3d(" + state.x.toFixed(1) + "px," + state.y.toFixed(1) + "px,0)";
    NH.art.applySprite(sprite, "player", state.anim, Math.floor(state.frame));

    for (var id in actors) {
      var a = actors[id];
      var list = NH.art.frames(a.art, a.anim);
      if (!list || list.length < 2) continue;
      a.t += dt;
      var fps = NH.art.box(a.art).fps || 4;
      if (a.t * fps >= 1) { a.t = 0; a.frame = (a.frame + 1) % list.length; }
      NH.art.applySprite(a.sprite, a.art, a.anim, a.frame);
    }
    requestAnimationFrame(tick);
  }

  function bubble(text, x, y) {
    var b = document.getElementById("bubble");
    b.textContent = text;
    b.style.left = Math.min(W - 360, Math.max(20, x - 60)) + "px";
    b.style.top = (y - 150) + "px";
    b.classList.remove("hidden");
    clearTimeout(b._t);
    b._t = setTimeout(function () { b.classList.add("hidden"); }, 3200);
  }

  /* ---------------- the placard: what is under your feet ---------------- */
  function actionFor(p) {
    if (p.kind === "person") {
      var per = NH.play.person(p.person);
      return { name: per.name + " · " + per.role, act: "اتكلم مع " + per.name,
               run: function () { talkTo(p.person); } };
    }
    if (p.kind === "tower") {
      var q = NH.play.person(p.person);
      return { name: "جهاز " + q.name + " · " + q.host, act: "افتح الجهاز",
               run: function () { NH.case.open(p.person); } };
    }
    if (p.kind === "guide") {
      return { name: "مكتبي · دفتر الأعطال", act: "افتح الدفتر",
               run: function () { NH.case.guide(); } };
    }
    if (p.talk) {
      return { name: "حاجة في المكتب", act: "بص",
               run: function () { bubble(p.talk, p.x + p.w / 2, p.y); } };
    }
    return null;
  }

  function nearest() {
    var best = null, bestD = 1e9;
    layout.forEach(function (p) {
      var a = actionFor(p);
      if (!a) return;
      var ax = p.stand ? p.stand[0] : p.x + p.w / 2;
      var ay = p.stand ? p.stand[1] : p.y + p.h;
      var d = Math.hypot(state.x - ax, state.y - ay);
      if (d < REACH && d < bestD) { bestD = d; best = p; }
    });
    return best;
  }

  function showPlacard(p) {
    var box = document.getElementById("placard");
    if (!box) return;
    var a = p ? actionFor(p) : null;
    if (!a) { box.classList.add("hidden"); return; }
    box.querySelector(".pl-name").textContent = a.name;
    var btn = box.querySelector(".pl-act");
    btn.textContent = a.act;
    btn.onclick = function (e) { e.stopPropagation(); box.classList.add("hidden"); a.run(); };
    box.classList.remove("hidden");
  }

  function hidePlacard() {
    var box = document.getElementById("placard");
    if (box) box.classList.add("hidden");
  }

  /* ---------------- talking ---------------- */
  function propById(id) {
    for (var i = 0; i < layout.length; i++) if (layout[i].id === id) return layout[i];
    return null;
  }

  function talkTo(pid) {
    var p = NH.play.person(pid);
    var m = NH.play.machine(pid);
    var seat = propById("emp-" + pid);
    if (m.fixed) {
      bubble(p.name + ": الجهاز شغال تمام، شكراً.",
             seat ? seat.x + seat.w / 2 : state.x, seat ? seat.y : state.y);
      return;
    }
    var f = NH.play.hear(pid);
    var go = document.createElement("button");
    go.className = "btn primary";
    go.textContent = "بص على الجهاز";
    go.addEventListener("click", function () { NH.ui.closeDialog(); NH.case.open(pid); });
    var later = document.createElement("button");
    later.className = "btn";
    later.textContent = "بعدين";
    later.addEventListener("click", function () { NH.ui.closeDialog(); });
    var words = document.createElement("p");
    words.style.margin = "0 0 10px";
    words.textContent = "«" + f.symptom + "»";
    var col = document.createElement("div");
    col.className = "col";
    col.appendChild(go);
    col.appendChild(later);
    NH.ui.dialog({
      title: p.name + " · " + p.role,
      body: [words, col],
      noFoot: true,
      onOk: function () { return true; }
    });
  }

  NH.office = {
    init: function () {
      scene = document.getElementById("scene");
      player = document.getElementById("player");
      sprite = document.getElementById("sprite");
      /* the player's box follows the art manifest, so a taller sheet just works */
      var pb = NH.art.box("player");
      player.style.width = pb.w + "px";
      player.style.height = pb.h + "px";
      player.style.marginLeft = (-pb.w / 2) + "px";
      player.style.marginTop = (-pb.h) + "px";
      buildFloor();
      buildProps();
      var spawn = ROOM.spawn || [Math.floor(COLS / 2), ROWS - 1];
      state.x = state.tx = tileCentre(spawn[0]);
      state.y = state.ty = tileCentre(spawn[1]);
      state.anim = "idle_down";
      fit();
      window.addEventListener("resize", fit);
      scene.addEventListener("click", function (e) {
        hideHint();
        var r = scene.getBoundingClientRect();
        var s = r.width / W;
        walkTo((e.clientX - r.left) / s, (e.clientY - r.top) / s);
      });
      requestAnimationFrame(tick);
    },

    /* hooks the rest of the game (or a future scene) can drive */
    setActorAnim: function (propId, anim) {
      var a = actors[propId];
      if (!a || !NH.art.hasAnim(a.art, anim)) return false;
      a.anim = anim; a.frame = 0; a.t = 0;
      NH.art.applySprite(a.sprite, a.art, anim, 0);
      return true;
    },
    actorAnim: function (propId) {
      return actors[propId] ? actors[propId].anim : null;
    },
    playerAnim: function () { return state.anim; },
    size: function () { return { w: W, h: H, tile: TILE, cols: COLS, rows: ROWS }; },

    highlight: function (on) {
      var d = document.querySelector('.prop[data-id="desk-me"]');
      if (d) d.classList.toggle("live", !!on);
    },
    refresh: function () { buildProps(); },
    show: function () {
      document.getElementById("office").classList.remove("hidden");
      fit();
    }
  };
})();

/* Every picture the room uses, by logical name.

   This is the one place that knows a file name, a frame size or a sheet layout,
   so swapping art means rewriting this file - the room, the people and the
   player only ever ask for names like "desk", "floor" or "walk_down".

   tiles  : one cell of the room grid, tiled by the renderer
   props  : a standalone drawing, size in screen units (1 art pixel = 3 units)
   actors : a sprite sheet, frame [w, h] in art pixels, grid [cols, rows], and
            named animations made of [column, row] frame coordinates.
            flipAnim says "this animation is that one, mirrored".

   Art: CC0 packs, see CREDITS.md.
*/
(function () {
  window.NH = window.NH || {};
  var P = "assets/art/pack/";

  function actor(src, fw, fh, rows, opts) {
    var a = {
      src: P + src, frame: [fw, fh], grid: [3, rows], fps: (opts && opts.fps) || 7,
      anims: {
        walk_down:  [[0, 0], [1, 0], [2, 0]],
        walk_up:    [[0, 1], [1, 1], [2, 1]],
        walk_left:  [[0, 2], [1, 2], [2, 2]],
        walk_right: [[0, 3], [1, 3], [2, 3]],
        idle_down:  [[0, 0]],
        idle_up:    [[0, 1]],
        idle_left:  [[0, 2]],
        idle_right: [[0, 3]],
        idle:       [[0, 0]]
      }
    };
    return a;
  }

  NH.ART = {
    base: "",   // every src below is already a path from the page

    tiles: {
      w: { src: P + "wall.png" },       // wallpaper above the wainscot
      b: { src: P + "base.png" },       // wainscot where the wall meets the floor
      f: { src: P + "floor_a.png" },    // office tile
      g: { src: P + "floor_b.png" }     // the tile next to it
    },

    props: {
      desk:      { src: P + "desk.png", size: [96, 72] },
      desk_mine: { src: P + "desk_mine.png", size: [96, 72] },
      chair:     { src: P + "chair.png", size: [48, 48] },
      tower:     { src: P + "tower.png", size: [48, 96] },
      plant:     { src: P + "plant.png", size: [48, 48] },
      coffee:    { src: P + "coffee.png", size: [48, 48] },
      bin:       { src: P + "bin.png", size: [48, 48] },
      printer:   { src: P + "printer.png", size: [48, 48] },
      rug:       { src: P + "rug.png", size: [432, 336] },
      rug_small: { src: P + "rug_small.png", size: [240, 144] },
      table:     { src: P + "table.png", size: [96, 48] },
      filing:    { src: P + "filing.png", size: [48, 48] },
      shelf:     { src: P + "shelf.png", size: [48, 48] },
      vending:   { src: P + "vending.png", size: [48, 48] },
      poster:    { src: P + "poster.png", size: [48, 48] },
      painting:  { src: P + "painting.png", size: [48, 48] },
      armchair:  { src: P + "armchair.png", size: [48, 48] },
      doormat:   { src: P + "doormat.png", size: [48, 48] },
      clock:     { src: P + "clock.png", size: [48, 48] },
      board:     { src: P + "board.png", size: [48, 48] },
      window:    { src: P + "window.png", size: [192, 48] },
      door:      { src: P + "door.png", size: [48, 96] },
      case_inside: { src: "assets/art/case_inside.png", size: [720, 960] },
      case_panel:  { src: "assets/art/case_panel.png", size: [720, 960] }
    },

    actors: {
      player:       actor("char_player.png", 16, 18, 4),
      employee:     actor("char_noah.png", 16, 18, 4, { fps: 6 }),
      emp_kaylee:   actor("char_kaylee.png", 16, 19, 4, { fps: 6 }),
      emp_noah:     actor("char_noah.png", 16, 18, 4, { fps: 6 }),
      emp_luke:     actor("char_luke.png", 16, 16, 4, { fps: 6 }),
      emp_zack:     actor("char_zack.png", 16, 20, 4, { fps: 6 })
    }
  };
})();

/* The office floor plan: a tile grid plus what stands on it.

   rows  : one string per row of the grid, one character per cell. The character
           is a tile name from content/art.js (w wall, b wainscot, f/g floor), so
           a wider room, a break area or an extra aisle is edited here.
   props : everything that stands in the room. "at" is [column, row] of the
           prop's top-left corner, the rest is behaviour. dx/dy nudge a prop off
           the grid, in screen units.
   myDesk: the player's own desk, in the same tile coordinates.
   spawn : where the player starts, [column, row].

   The two side columns are the same wainscot tile as the wall base, so the room
   is framed and reads as a room seen from the front. The floor is 35 rows tall
   because the room has to fill a phone standing up, not lying down.
*/
(function () {
  window.NH = window.NH || {};

  var COLS = 15;                 // floor cells between the two side columns
  var FLOOR_ROWS = 35;
  var SIDE = "b";                // the oak column down the left and right edge
  var rows = [];
  var r, c;

  function band(ch) {
    var s = SIDE;
    for (c = 0; c < COLS; c++) s += ch;
    return s + SIDE;
  }

  rows.push(band("w"));          // the wall above the wainscot
  rows.push(band("b"));          // the wainscot: windows, clock, board, pictures
  for (r = 0; r < FLOOR_ROWS; r++) rows.push(band(r % 2 ? "g" : "f"));

  NH.ROOM = {
    tile: 48,
    cols: COLS + 2,
    rows: rows,

    props: [
      /* ---- on the wall ---- */
      { id: "poster", art: "poster", at: [4, 0], z: 2, deco: true },
      { id: "painting", art: "painting", at: [11, 0], z: 2, deco: true },
      { id: "clock", art: "clock", at: [1, 1], z: 2, deco: true },
      { id: "window-a", art: "window", at: [2, 1], z: 1, deco: true },
      { id: "window-b", art: "window", at: [6, 1], z: 1, deco: true },
      { id: "board", art: "board", at: [10, 1], z: 1, deco: true },
      { id: "door", art: "door", at: [13, 0], z: 1, deco: true },
      { id: "doormat", art: "doormat", at: [13, 2], z: 0, deco: true },

      /* ---- the corners ---- */
      { id: "plant-nw", art: "plant", at: [1, 2], z: 3, deco: true, idle: "sway" },
      { id: "plant-ne", art: "plant", at: [15, 2], z: 3, deco: true, idle: "sway" },
      { id: "plant-sw", art: "plant", at: [1, 35], z: 3, deco: true, idle: "sway" },
      { id: "plant-se", art: "plant", at: [15, 35], z: 3, deco: true, idle: "sway" },
      { id: "plant", art: "plant", at: [14, 9], z: 3, deco: true, idle: "sway",
        talk: "نبات المكتب. بيتسقى يوم الحد." },

      /* ---- along the walls ---- */
      { id: "vending", art: "vending", at: [2, 7], z: 3, deco: true,
        talk: "الماكينة واخدة الفلوس ومش بترجع الباقي." },
      { id: "printer", art: "printer", at: [5, 8], z: 3, deco: true,
        talk: "الطابعة بتاكل الورق من غير سبب." },
      { id: "filing", art: "filing", at: [14, 5], z: 3, deco: true,
        talk: "دولاب الملفات. محدش فتحه من سنة." },
      { id: "shelf", art: "shelf", at: [14, 13], z: 3, deco: true },
      { id: "coffee", art: "coffee", at: [2, 19], z: 3, deco: true,
        talk: "البن خلص. زي كل يوم." },
      { id: "armchair", art: "armchair", at: [13, 22], z: 3, deco: true },
      { id: "bin", art: "bin", at: [12, 31], z: 8, deco: true },

      /* ---- the break corner: a rug, a table, two chairs ---- */
      { id: "rug-break", art: "rug_small", at: [6, 18], z: 0, deco: true },
      { id: "table", art: "table", at: [7, 18], z: 3, deco: true,
        talk: "ترابيزة الفطار. محدش بيلم حاجة." },
      { id: "chair-b1", art: "chair", at: [7, 19], z: 2, deco: true },
      { id: "chair-b2", art: "chair", at: [8, 19], z: 2, deco: true },

      /* ---- the floor under my own desk ---- */
      { id: "rug", art: "rug", at: [3, 24], z: 0, deco: true }
    ],

    myDesk: {
      desk: [6, 27], chair: [7, 30], tower: [11, 25],
      stand: [8, 31]
    },

    spawn: [8, 31]
  };
})();

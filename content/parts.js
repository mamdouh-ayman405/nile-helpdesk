/* قطع الغيار. كل قطعة ليها نوع، وكل نوع بيدخل مكان واحد بس في الجهاز. */
(function () {
  window.NH = window.NH || {};
  var P = [
    { id: "ram-4", name: "رام 4 جيجا", kind: "ram", note: "شغالة" },
    { id: "ram-8", name: "رام 8 جيجا", kind: "ram", note: "شغالة" },
    { id: "ram-16", name: "رام 16 جيجا", kind: "ram", note: "شغالة" },
    { id: "hdd-500", name: "هارد 500", kind: "storage", note: "بطيء" },
    { id: "ssd-256", name: "SSD 256", kind: "storage", note: "سريع" },
    { id: "psu-400", name: "باور 400 وات", kind: "psu", note: "قديم" },
    { id: "psu-600", name: "باور 600 وات", kind: "psu", note: "جديد" },
    { id: "cooler-stock", name: "مبرد ستوك", kind: "cooler", note: "صغير" },
    { id: "cooler-tower", name: "مبرد برج", kind: "cooler", note: "كبير" },
    { id: "ram-4-dead", name: "رام 4 جيجا", kind: "ram", broken: true },
    { id: "hdd-dead", name: "هارد 500", kind: "storage", broken: true }
  ];
  var byId = {};
  P.forEach(function (p) { byId[p.id] = p; });
  NH.parts = {
    list: P,
    byId: byId,
    tray: P.filter(function (p) { return !p.broken; }),
    ofKind: function (k) {
      return P.filter(function (p) { return p.kind === k && !p.broken; });
    }
  };
})();

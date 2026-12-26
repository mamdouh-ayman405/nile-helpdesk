/* الأعطال: كل عطل بيقول عَرَضه بكلام صاحبه، وبيتصلح بقطعة في مكان واحد. */
(function () {
  window.NH = window.NH || {};
  NH.faults = [
    { id: "ram-dead", slot: "ram1", accept: ["ram-4", "ram-8", "ram-16"],
      symptom: "الجهاز بيزوّد صوت بيب ويقف قبل ما يفتح خالص.",
      tell: "صوت البيب معناه الرام.", start: { ram1: "ram-4-dead" } },
    { id: "storage-dead", slot: "storage", accept: ["ssd-256", "hdd-500"],
      symptom: "بيقولي مفيش نظام تشغيل، والهارد مش بيقرا حاجة.",
      tell: "الهارد بايظ.", start: { storage: "hdd-dead" } },
    { id: "psu-weak", slot: "psu", accept: ["psu-600"],
      symptom: "بيقفل لوحده فجأة وأنا في نص الشغل، من غير أي إنذار.",
      tell: "الباور مش قادر يشيل الحمل.", start: { psu: "psu-400" } },
    { id: "cooler-gone", slot: "cooler", accept: ["cooler-stock", "cooler-tower"],
      symptom: "صوته عالي جدًا وبيعمل هنج بعد نص ساعة شغل.",
      tell: "المبرد مش راكب على المعالج.", start: { cooler: null } },
    { id: "ram-missing", slot: "ram2", accept: ["ram-4", "ram-8", "ram-16"],
      symptom: "كل حاجة بطيئة، وبرامج كتير بتقفل لوحدها.",
      tell: "الجهاز ناقصه رام.", start: { ram2: null } },
    { id: "slow-hdd", slot: "storage", accept: ["ssd-256"],
      symptom: "الجهاز بياخد ربع ساعة يفتح، وأنا بستنى كل يوم.",
      tell: "الهارد قديم وبطيء.", start: { storage: "hdd-500" } }
  ];
  NH.faultById = function (id) {
    for (var i = 0; i < NH.faults.length; i++) if (NH.faults[i].id === id) return NH.faults[i];
    return null;
  };
})();

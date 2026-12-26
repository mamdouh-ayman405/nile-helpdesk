/* الموظفين: كل واحد قاعد على مكتبه، وله جهاز تحت المكتب.

   كل الأماكن هنا بإحداثيات شبكة الأرضية (عمود، صف) من content/room.js،
   مش بكسلات، فتكبير الأوضة أو تغيير التخطيط مش محتاج كود.

   desk / seat / chair : الزاوية العليا اليسرى للرسمة على الشبكة
   stand / towerStand  : النقطة اللي بيقف عليها اللاعب عشان يتكلم أو يفتح الجهاز

   الإحداثيات ممكن تبقى نصية (2.5) عشان الموظف يقعد في نص المكتب بالظبط.
*/
(function () {
  window.NH = window.NH || {};
  NH.people = [
    { id: "hoda", name: "هدى", role: "محاسبة", host: "PC-14", art: "emp_kaylee",
      spot: { desk: [2, 4], seat: [2.5, 3], chair: [2.5, 3], tower: [6, 4],
              stand: [4, 8], towerStand: [6, 8] },
      hello: "أنا هدى، المحاسبة." },
    { id: "karim", name: "كريم", role: "مبيعات", host: "PC-22", art: "emp_noah",
      spot: { desk: [9, 4], seat: [9.5, 3], chair: [9.5, 3], tower: [13, 4],
              stand: [12, 8], towerStand: [13, 8] },
      hello: "كريم، المبيعات." },
    { id: "salma", name: "سلمى", role: "تحرير", host: "PC-07", art: "emp_luke",
      spot: { desk: [2, 12], seat: [2.5, 11], chair: [2.5, 11], tower: [6, 12],
              stand: [4, 16], towerStand: [6, 16] },
      hello: "سلمى، التحرير." },
    { id: "ahmed", name: "أحمد", role: "مخزن", host: "PC-31", art: "emp_zack",
      spot: { desk: [9, 12], seat: [9.5, 11], chair: [9.5, 11], tower: [13, 12],
              stand: [12, 16], towerStand: [13, 16] },
      hello: "أحمد، المخزن." }
  ];
})();

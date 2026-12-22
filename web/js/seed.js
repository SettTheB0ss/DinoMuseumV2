/* DinoMuseum web — стартовые данные.
 *
 * Перенесено из сид-данных оригинального WPF-приложения:
 *   - ExhibitsViewModel.InitializeData()  (12 экспонатов)
 *   - StaffViewModel.SeedData()           (6 сотрудников)
 *   - ToursViewModel.SeedData()           (4 маршрута и экскурсии текущей недели)
 * Дополнительно генерируются выполненные экскурсии за прошлые месяцы,
 * чтобы раздел «Отчёты» (статистика и популярность) выглядел как в «боевой» базе,
 * а посещения за неделю (таблица Attendances из dinomuseum.db) — за последние 7 дней.
 *
 * Даты относительные (как в WPF): экскурсии — на текущую неделю, экспонаты —
 * «поступили» N дней назад. Поэтому веб-версия при первом запуске всегда
 * получает свежие данные, на какую бы дату её ни открыли.
 */
(function (global) {
  'use strict';

  var Util = (typeof module !== 'undefined' && module.exports)
    ? require('./util.js')
    : global.Util;

  var TIME_SLOTS = [10, 12, 14, 16, 18];
  var GUIDES = ['Иванова Мария Александровна', 'Петров Сергей Владимирович', 'Сидорова Елена Николаевна'];

  function daysAgoISODateTime(days) {
    var d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString();
  }

  function buildExhibits() {
    var raw = [
      { name: 'Ти-Рекс', period: 'Мел', hall: 'Зал А-3', daysAgo: 0, height: 4.5, length: 12.0, age: '68-66 млн лет', weight: '8-9 тонн', discoveryLocation: '1902, Монтана, США', image: 'images/t-rex.jpg', description: 'Один из крупнейших наземных хищников всех времен. Обладал мощными челюстями и острыми зубами.' },
      { name: 'Трицератопс', period: 'Мел', hall: 'Зал А-2', daysAgo: 2, height: 3.0, length: 9.0, age: '68-66 млн лет', weight: '6-12 тонн', discoveryLocation: '1887, Колорадо, США', image: 'images/triceratops.jpg', description: 'Травоядный динозавр с тремя рогами и массивным костяным воротником.' },
      { name: 'Велоцираптор', period: 'Мел', hall: 'Зал Б-1', daysAgo: 5, height: 0.5, length: 2.0, age: '75-71 млн лет', weight: '15-20 кг', discoveryLocation: '1923, Монголия', image: 'images/velociraptor.jpg', description: 'Быстрый и умный хищник, охотившийся в стаях.' },
      { name: 'Аллозавр', period: 'Юра', hall: 'Зал А-2', daysAgo: 10, height: 4.0, length: 10.0, age: '155-145 млн лет', weight: '1.5-2 тонны', discoveryLocation: '1877, Колорадо, США', image: 'images/allosaurus.jpg', description: 'Крупный хищник юрского периода с мощными челюстями.' },
      { name: 'Брахиозавр', period: 'Юра', hall: 'Зал Б-1', daysAgo: 15, height: 13.0, length: 26.0, age: '154-153 млн лет', weight: '28-58 тонн', discoveryLocation: '1900, Колорадо, США', image: 'images/brachiosaurus.jpg', description: 'Один из самых высоких динозавров с длинной шеей для питания листвой деревьев.' },
      { name: 'Платеозавр', period: 'Юра', hall: 'Зал Б-2', daysAgo: 20, height: 2.5, length: 8.0, age: '214-204 млн лет', weight: '600-4000 кг', discoveryLocation: 'Швабия, Германия', image: 'images/plateosaurus.jpg', description: 'Ранний травоядный динозавр с длинной шеей.' },
      { name: 'Птеранадон', period: 'Юра', hall: 'Зал Б-2', daysAgo: 20, height: 1.8, length: 6.0, age: '86-84 млн лет', weight: '20-30 кг', discoveryLocation: '1876, Канзас, США', image: 'images/pteranodon.jpeg', description: 'Крупный летающий ящер с характерным гребнем на голове.' },
      { name: 'Дипладок', period: 'Юра', hall: 'Зал Б-2', daysAgo: 20, height: 4.0, length: 27.0, age: '154-152 млн лет', weight: '10-16 тонн', discoveryLocation: '1877, Колорадо, США', image: 'images/diplodocus.jpg', description: 'Травоядный динозавр с очень длинным хвостом и шеей.' },
      { name: 'Целофизис', period: 'Юра', hall: 'Зал Б-2', daysAgo: 20, height: 1.0, length: 3.0, age: '216-203 млн лет', weight: '15-30 кг', discoveryLocation: '1881, Нью-Мексико, США', image: 'images/coelophysis.jpg', description: 'Один из первых динозавров, небольшой и быстрый хищник.' },
      { name: 'Стегозавр', period: 'Юра', hall: 'Зал Б-2', daysAgo: 20, height: 4.0, length: 9.0, age: '155-150 млн лет', weight: '2-3 тонны', discoveryLocation: '1877, Колорадо, США', image: 'images/stegosaurus.jpg', description: 'Травоядный динозавр с характерными костными пластинами вдоль спины.' },
      { name: 'Постозух', period: 'Юра', hall: 'Зал А-3', daysAgo: 20, height: 2.0, length: 4.5, age: '228-202 млн лет', weight: '250-300 кг', discoveryLocation: '1985, Техас, США', image: 'images/postosuchus.jpg', description: 'Крупный хищник триасового периода, предшественник динозавров. Был одним из доминирующих хищников своего времени.' },
      { name: 'Археоптерикс', period: 'Юра', hall: 'Зал Б-2', daysAgo: 20, height: 0.5, length: 0.5, age: '150-148 млн лет', weight: '0.8-1 кг', discoveryLocation: '1861, Бавария, Германия', image: 'images/archaeopteryx.png', description: 'Переходная форма между динозаврами и птицами. Обладал как перьями, так и зубами.' }
    ];
    return raw.map(function (e, i) {
      return {
        id: i + 1,
        name: e.name,
        period: e.period,
        hall: e.hall,
        status: 'Экспозиция',
        height: e.height,
        length: e.length,
        description: e.description,
        imagePath: e.image,
        acquisitionDate: daysAgoISODateTime(e.daysAgo),
        age: e.age,
        weight: e.weight,
        discoveryLocation: e.discoveryLocation
      };
    });
  }

  function buildStaff() {
    var raw = [
      { fullName: 'Иванова Мария Александровна', role: 'Гид', isAvailable: true, email: 'ivanova@dinomuseum.ru', phone: '+7 (495) 123-45-67', specialization: 'Триасовый период, детские экскурсии', experience: '8 лет в музее', education: 'МГУ, Биологический факультет', achievements: 'Лучший гид года 2024, 2025', workSchedule: '10:00-18:00' },
      { fullName: 'Петров Сергей Владимирович', role: 'Гид', isAvailable: true, email: 'petrov@dinomuseum.ru', phone: '+7 (495) 123-45-68', specialization: 'Юрский период', experience: '5 лет в музее', education: 'СПбГУ, Геологический факультет', achievements: '', workSchedule: '10:00-18:00' },
      { fullName: 'Сидорова Елена Николаевна', role: 'Гид', isAvailable: true, email: 'sidorova@dinomuseum.ru', phone: '+7 (495) 123-45-69', specialization: 'Меловой период', experience: '6 лет в музее', education: 'МГУ, Палеонтология', achievements: '', workSchedule: '10:00-18:00' },
      { fullName: 'Кузнецов Андрей Иванович', role: 'Хранитель', isAvailable: false, email: 'kuznetsov@dinomuseum.ru', phone: '+7 (495) 123-45-70', specialization: 'Коллекция окаменелостей', experience: '12 лет в музее', education: '', achievements: '', workSchedule: '09:00-17:00' },
      { fullName: 'Морозова Ольга Петровна', role: 'Реставратор', isAvailable: false, email: 'morozova@dinomuseum.ru', phone: '+7 (495) 123-45-71', specialization: 'Реставрация костных структур', experience: '10 лет в музее', education: '', achievements: '', workSchedule: '10:00-18:00' },
      { fullName: 'Волков Дмитрий Сергеевич', role: 'Реставратор', isAvailable: false, email: 'volkov@dinomuseum.ru', phone: '+7 (495) 123-45-72', specialization: 'Консервация образцов', experience: '7 лет в музее', education: '', achievements: '', workSchedule: '10:00-18:00' }
    ];
    return raw.map(function (s, i) {
      var staff = { id: i + 1 };
      Object.keys(s).forEach(function (k) { staff[k] = s[k]; });
      return staff;
    });
  }

  function buildRoutes() {
    var raw = [
      { name: 'Триас: Начало эры', duration: 45, description: 'Знакомство с первыми динозаврами триасового периода.', halls: 'Зал А-1 → Зал А-2 → Зал А-3' },
      { name: 'Меловой период', duration: 50, description: 'История последних динозавров мелового периода.', halls: 'Зал В-1 → Зал В-2 → Зал В-3' },
      { name: 'Юрские хищники', duration: 60, description: 'Подробный рассказ о хищных динозаврах юрского периода.', halls: 'Зал Б-1 → Зал Б-2 → Зал Б-3' },
      { name: 'Детская экскурсия', duration: 40, description: 'Увлекательная экскурсия для детей с играми.', halls: 'Детский зал → Зал А-3 → Интерактивная зона' }
    ];
    return raw.map(function (r, i) {
      return { id: i + 1, name: r.name, duration: r.duration, description: r.description, halls: r.halls, routeDetails: r.halls };
    });
  }

  var TOUR_TITLES = {
    'Триас: Начало эры': ['Триасовый период', 'Триасовый период: Первые гиганты', 'Начало эры динозавров'],
    'Меловой период': ['Меловой период', 'Меловой закат динозавров', 'Гиганты мелового периода'],
    'Юрские хищники': ['Юрские хищники', 'Хищники юрского периода', 'Юрский период: расцвет рептилий'],
    'Детская экскурсия': ['Детская экскурсия', 'Палеонтология для детей']
  };

  function mkTour(id, dateISO, hour, guideName, route) {
    return {
      id: id,
      title: TOUR_TITLES[route.name][0],
      date: dateISO,
      hour: hour,
      guideName: guideName,
      routeName: route.name,
      maxParticipants: route.name === 'Детская экскурсия' ? 25 : 20,
      currentParticipants: 0,
      description: route.description,
      duration: route.duration,
      routeDetails: route.halls
    };
  }

  function buildTours(routes) {
    var tours = [];
    var nextId = 1;
    var monday = Util.mondayOf(new Date());
    var byName = {};
    routes.forEach(function (r) { byName[r.name] = r; });

    function push(t) { t.id = nextId++; tours.push(t); return t; }
    function iso(dayOffset) { return Util.toISODate(Util.addDays(monday, dayOffset)); }

    // Экскурсии текущей недели — точно как в ToursViewModel.SeedData()
    var t1 = push(mkTour(0, iso(2), 10, 'Иванова Мария Александровна', byName['Триас: Начало эры']));
    t1.title = 'Триасовый период';
    var t2 = push(mkTour(0, iso(4), 10, 'Сидорова Елена Николаевна', byName['Меловой период']));
    t2.title = 'Меловой период';
    var t3 = push(mkTour(0, iso(3), 14, 'Петров Сергей Владимирович', byName['Юрские хищники']));
    t3.title = 'Юрские хищники'; t3.maxParticipants = 15;
    var t4 = push(mkTour(0, iso(5), 16, 'Иванова Мария Александровна', byName['Детская экскурсия']));
    t4.title = 'Детская экскурсия'; t4.maxParticipants = 25;

    // Две экскурсии на следующую неделю — для блока «Ближайшие экскурсии».
    push(mkTour(0, iso(8), 12, 'Петров Сергей Владимирович', byName['Юрские хищники']));
    push(mkTour(0, iso(11), 14, 'Сидорова Елена Николаевна', byName['Меловой период']));

    // Выполненные экскурсии за прошлые месяцы (для «Отчётов»).
    // Детерминированный ГПСЧ, чтобы данные были стабильны при пересоздании.
    var seedRand = 42;
    function rand() { seedRand = (seedRand * 1103515245 + 12345) % 2147483648; return seedRand / 2147483648; }
    var today = new Date();
    var occupied = {};
    tours.forEach(function (t) { occupied[t.date + '|' + t.hour + '|' + t.guideName] = true; });

    for (var monthsAgo = 5; monthsAgo >= 1; monthsAgo--) {
      var base = new Date(today.getFullYear(), today.getMonth() - monthsAgo, 1);
      var count = 3 + (monthsAgo % 2); // 3–4 экскурсии в месяц
      for (var i = 0; i < count; i++) {
        var day = 2 + Math.floor(rand() * 26);
        var date = new Date(base.getFullYear(), base.getMonth(), day);
        if (date >= today) continue;
        var hour = TIME_SLOTS[Math.floor(rand() * TIME_SLOTS.length)];
        var guide = GUIDES[Math.floor(rand() * GUIDES.length)];
        var route = routes[Math.floor(rand() * routes.length)];
        var key = Util.toISODate(date) + '|' + hour + '|' + guide;
        if (occupied[key]) continue;
        occupied[key] = true;
        var tour = mkTour(0, Util.toISODate(date), hour, guide, route);
        tour.title = TOUR_TITLES[route.name][Math.floor(rand() * TOUR_TITLES[route.name].length)];
        tour.currentParticipants = Math.floor(tour.maxParticipants * (0.3 + rand() * 0.6));
        push(tour);
      }
    }

    return tours;
  }

  function buildAttendances() {
    // Значения — из таблицы Attendances в dinomuseum.db, даты — последние 7 дней.
    var values = [150, 200, 167, 240, 289, 420, 400];
    var today = new Date();
    return values.map(function (v, i) {
      return { id: i + 1, date: Util.toISODate(Util.addDays(today, i - (values.length - 1))), visitorsCount: v };
    });
  }

  function buildSeedData() {
    var routes = buildRoutes();
    return {
      exhibits: buildExhibits(),
      tours: buildTours(routes),
      staff: buildStaff(),
      routes: routes,
      attendances: buildAttendances()
    };
  }

  var api = { buildSeedData: buildSeedData, TIME_SLOTS: TIME_SLOTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.Seed = api;
})(typeof window !== 'undefined' ? window : globalThis);

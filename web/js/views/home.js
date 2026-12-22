/* Главная (порт MainViewModel + HomeView.xaml):
 * счётчики, посещаемость за неделю, ближайшие экскурсии, создание экскурсии. */
(function (global) {
  'use strict';

  var Util = global.Util;
  var esc = Util.esc;

  function render(container) {
    var state = global.Store.getState();
    var today = new Date();
    var todayISO = Util.toISODate(today);

    // --- Счётчики (MainViewModel.LoadCounters) ---
    var totalExhibits = state.exhibits.length;
    var underRestoration = state.exhibits.filter(function (e) { return e.status === 'Реставрация'; }).length;
    var toursToday = state.tours.filter(function (t) { return t.date === todayISO; }).length;
    var availableGuides = state.staff.filter(function (s) {
      return (s.role === 'Гид' || s.Role === 'Гид') && (s.isAvailable || s.IsAvailable);
    }).length;

    // --- Посещаемость за неделю (LoadWeeklyAttendance) ---
    var weekStart = Util.mondayOf(today);
    var weekStartISO = Util.toISODate(weekStart);
    var weekEndISO = Util.toISODate(Util.addDays(weekStart, 7));
    var weekly = Util.DAYS_SHORT.map(function (dayName, i) {
      var dayISO = Util.toISODate(Util.addDays(weekStart, i));
      var visitors = state.tours
        .filter(function (t) { return t.date >= weekStartISO && t.date < weekEndISO && t.date === dayISO; })
        .reduce(function (sum, t) { return sum + (t.maxParticipants || 0); }, 0);
      // AttendanceToHeightConverter: высота = visitors/100*140, минимум 10
      var height = Math.max((visitors / 100) * 140, 10);
      return { dayName: dayName, visitors: visitors, height: height };
    });

    // --- Ближайшие экскурсии (LoadUpcomingTours: 7 дней, первые 5) ---
    var in7ISO = Util.toISODate(Util.addDays(today, 7));
    var upcoming = state.tours
      .filter(function (t) { return t.date >= todayISO && t.date <= in7ISO; })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.hour - b.hour; })
      .slice(0, 5);

    var bars = weekly.map(function (d) {
      return '<div class="bar-col" title="' + esc(d.dayName) + ': ' + d.visitors + ' посетителей">' +
        '<div class="bar-value">' + d.visitors + '</div>' +
        '<div class="bar" style="height:' + d.height + 'px"></div>' +
        '<div class="bar-day">' + esc(d.dayName) + '</div></div>';
    }).join('');

    var upcomingHtml = upcoming.length
      ? upcoming.map(function (t) {
          return '<button type="button" class="upcoming-item" data-tour-id="' + t.id + '">' +
            '<span class="upcoming-hour">' + t.hour + ':00</span>' +
            '<span class="upcoming-main"><span class="upcoming-title">' + esc(t.title) + '</span>' +
            '<span class="upcoming-sub">Гид: ' + esc(t.guideName) + '</span></span>' +
            '<span class="upcoming-date">' + Util.fmtDM(t.date) + '</span></button>';
        }).join('')
      : '<p class="empty-text">Нет ближайших экскурсий</p>';

    container.innerHTML =
      '<div class="page-head"><h1>Панель управления</h1><p class="page-sub">Обзор основных показателей музея</p></div>' +

      '<div class="stats-grid">' +
        statCard('📦', '', 'Всего экспонатов', totalExhibits) +
        statCard('📅', 'Сегодня', 'Экскурсий сегодня', toursToday) +
        statCard('👤', 'Онлайн', 'Свободных гидов', availableGuides) +
        statCard('🔧', 'В работе', 'На реставрации', underRestoration) +
      '</div>' +

      '<div class="card chart-card">' +
        '<h2 class="card-title">Посещаемость за неделю</h2>' +
        '<p class="card-sub">Количество посетителей по дням</p>' +
        '<div class="chart-bars">' + bars + '</div>' +
      '</div>' +

      '<div class="section-head"><h2 class="section-title">Ближайшие экскурсии</h2>' +
      '<button type="button" class="btn btn-gold" id="home-new-tour">+ Новая экскурсия</button></div>' +
      '<div class="upcoming-list">' + upcomingHtml + '</div>';

    container.querySelector('#home-new-tour').addEventListener('click', function () {
      global.UI.openCreateTourModal(function () { render(container); });
    });

    container.querySelectorAll('[data-tour-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tour = state.tours.find(function (t) { return t.id === +btn.dataset.tourId; });
        if (!tour) return;
        global.UI.openTourDetail(tour, {
          header: 'Информация об экскурсии',
          labels: { time: '🕐 Время начала', duration: '⏱ Продолжительность' },
          showDelete: false
        });
      });
    });
  }

  function statCard(icon, badge, label, value) {
    var badgeClass = badge === 'Онлайн' ? 'badge-online' : 'badge-gold';
    return '<div class="card stat-card">' +
      '<div class="stat-top"><span class="stat-icon">' + icon + '</span>' +
      (badge ? '<span class="stat-badge ' + badgeClass + '">' + badge + '</span>' : '') +
      '</div><div class="stat-label">' + label + '</div>' +
      '<div class="stat-value">' + value + '</div></div>';
  }

  global.Views = global.Views || {};
  global.Views.home = { render: render };
})(typeof window !== 'undefined' ? window : globalThis);

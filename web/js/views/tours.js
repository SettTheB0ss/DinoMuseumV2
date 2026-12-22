/* Экскурсии (порт ToursViewModel + ToursView.xaml):
 * недельный календарь (слоты 10–18), навигация по неделям,
 * боковая форма создания с проверкой «гид занят», детали и удаление.
 * Веб-улучшение: клик по пустому слоту подставляет дату и время в форму. */
(function (global) {
  'use strict';

  var Util = global.Util;
  var esc = Util.esc;

  function render(container) {
    var state = global.Store.getState();
    var weekStart = Util.mondayOf(new Date());

    container.innerHTML =
      '<div class="page-head"><h1>Планирование экскурсий</h1>' +
      '<p class="page-sub">Расписание и создание новых экскурсий</p></div>' +
      '<div class="tours-layout">' +
        '<div class="tours-main">' +
          '<div class="section-head"><h2 class="section-title">Расписание на неделю</h2>' +
          '<div class="week-nav">' +
            '<button type="button" class="btn btn-square" id="week-prev" aria-label="Предыдущая неделя">&lt;</button>' +
            '<span class="week-pill" id="week-label"></span>' +
            '<button type="button" class="btn btn-square" id="week-next" aria-label="Следующая неделя">&gt;</button>' +
          '</div></div>' +
          '<div class="card calendar-card"><div class="scroll-x"><table class="calendar" id="calendar"></table></div></div>' +
        '</div>' +
        '<aside class="card tours-form-card"><h2 class="card-heading">Создание экскурсии</h2>' +
        '<div id="tours-form-slot"></div></aside>' +
      '</div>';

    var tableEl = container.querySelector('#calendar');
    var labelEl = container.querySelector('#week-label');

    var formApi = global.UI.buildTourForm(container.querySelector('#tours-form-slot'), {
      variant: 'tours',
      onSubmit: function (tour) {
        // ToursViewModel.SaveTour: проверка конфликта гида
        var conflict = state.tours.some(function (t) {
          return t.date === tour.date && t.hour === tour.hour && t.guideName === tour.guideName;
        });
        if (conflict) {
          global.UI.toast('Гид занят в это время!', 'error');
          return false;
        }
        return global.Store.addTour(tour).then(function () {
          global.UI.toast('Экскурсия успешно сохранена и добавлена в календарь!');
          renderCalendar();
          return true;
        }).catch(function (err) {
          global.UI.toast('Ошибка при сохранении: ' + err.message, 'error');
          return false;
        });
      }
    });

    function weekDisplay() {
      var end = Util.addDays(weekStart, 6);
      return weekStart.getDate() + ' - ' + end.getDate() + ' ' + Util.MONTH_GEN[end.getMonth()] + ' ' + end.getFullYear();
    }

    function renderCalendar() {
      labelEl.textContent = weekDisplay();
      var weekStartISO = Util.toISODate(weekStart);
      var weekEndISO = Util.toISODate(Util.addDays(weekStart, 7));
      var weekTours = state.tours.filter(function (t) { return t.date >= weekStartISO && t.date < weekEndISO; });

      var head = '<thead><tr><th class="time-col"></th>' +
        Util.DAYS_SHORT.map(function (d, i) {
          var day = Util.addDays(weekStart, i);
          return '<th>' + d + '<span class="cal-daynum">' + day.getDate() + '</span></th>';
        }).join('') + '</tr></thead>';

      var body = '<tbody>' + global.UI.TIME_SLOTS.map(function (hour) {
        var cells = Util.DAYS_SHORT.map(function (_, i) {
          var dayISO = Util.toISODate(Util.addDays(weekStart, i));
          var tour = weekTours.find(function (t) { return t.date === dayISO && t.hour === hour; });
          if (tour) {
            return '<td class="cell-filled" data-tour-id="' + tour.id + '" tabindex="0" role="button" title="Подробнее: ' + esc(tour.title) + '">' +
              '<div class="cell-title">' + esc(tour.title) + '</div>' +
              '<div class="cell-guide">' + esc(Util.shortName(tour.guideName)) + '</div></td>';
          }
          return '<td class="cell-empty" data-date="' + dayISO + '" data-hour="' + hour + '" title="Создать экскурсию в это время">' +
            '<span class="cell-plus">+</span></td>';
        }).join('');
        return '<tr><td class="time-col">' + hour + ':00</td>' + cells + '</tr>';
      }).join('') + '</tbody>';

      tableEl.innerHTML = head + body;

      tableEl.querySelectorAll('[data-tour-id]').forEach(function (cell) {
        function open() {
          var tour = state.tours.find(function (t) { return t.id === +cell.dataset.tourId; });
          if (!tour) return;
          global.UI.openTourDetail(tour, {
            header: 'Детали экскурсии',
            showDelete: true,
            onChanged: function () { renderCalendar(); }
          });
        }
        cell.addEventListener('click', open);
        cell.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(); }
        });
      });

      tableEl.querySelectorAll('.cell-empty').forEach(function (cell) {
        cell.addEventListener('click', function () {
          formApi.setDateHour(cell.dataset.date, cell.dataset.hour);
          var formCard = container.querySelector('.tours-form-card');
          if (formCard && formCard.scrollIntoView) formCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      });
    }

    container.querySelector('#week-prev').addEventListener('click', function () {
      weekStart = Util.addDays(weekStart, -7);
      renderCalendar();
    });
    container.querySelector('#week-next').addEventListener('click', function () {
      weekStart = Util.addDays(weekStart, 7);
      renderCalendar();
    });

    renderCalendar();
  }

  global.Views = global.Views || {};
  global.Views.tours = { render: render };
})(typeof window !== 'undefined' ? window : globalThis);

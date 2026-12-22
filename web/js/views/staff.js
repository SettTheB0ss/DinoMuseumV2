/* Персонал (порт StaffViewModel + StaffView.xaml):
 * список сотрудников, панель выбранного сотрудника с навигацией ◀ ▶,
 * экскурсии гида на сегодня/неделю, график работы на неделю, профиль. */
(function (global) {
  'use strict';

  var Util = global.Util;
  var esc = Util.esc;

  function render(container) {
    var state = global.Store.getState();
    var staffList = state.staff;
    var selectedId = staffList.length ? staffList[0].id : null;

    container.innerHTML =
      '<div class="page-head"><h1>Управление персоналом</h1>' +
      '<p class="page-sub">Список сотрудников и их расписание</p></div>' +
      '<h2 class="section-title section-title-gap">Сотрудники музея</h2>' +
      '<div class="staff-layout">' +
        '<div class="staff-list" id="staff-list"></div>' +
        '<div class="staff-side">' +
          '<div class="card" id="staff-panel"></div>' +
          '<div class="card staff-week-card"><h3 class="card-heading">График работы на неделю</h3>' +
          '<div id="staff-week"></div></div>' +
        '</div>' +
      '</div>';

    var listEl = container.querySelector('#staff-list');
    var panelEl = container.querySelector('#staff-panel');
    var weekEl = container.querySelector('#staff-week');

    function byId(id) { return staffList.find(function (s) { return s.id === id; }); }

    function availBadge(s) {
      var available = !!(s.isAvailable !== undefined ? s.isAvailable : s.IsAvailable);
      return available
        ? '<span class="avail avail-yes">✓ Свободен</span>'
        : '<span class="avail avail-no">✗ Занят</span>';
    }

    function toursOfGuideOn(dateISO, guideName) {
      return state.tours
        .filter(function (t) { return t.date === dateISO && t.guideName === guideName; })
        .sort(function (a, b) { return a.hour - b.hour; });
    }

    function renderList() {
      listEl.innerHTML = staffList.map(function (s) {
        var selected = s.id === selectedId ? ' is-selected' : '';
        return '<button type="button" class="card staff-card' + selected + '" data-staff-id="' + s.id + '">' +
          '<span class="avatar">👤</span>' +
          '<span class="staff-card-main"><span class="staff-name">' + esc(s.fullName || s.FullName) + '</span>' +
          '<span class="staff-role">' + esc(s.role || s.Role) + '</span></span>' +
          availBadge(s) + '</button>';
      }).join('');

      listEl.querySelectorAll('[data-staff-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedId = +btn.dataset.staffId;
          renderList();
          renderPanel();
          openProfile(byId(selectedId));
        });
      });
    }

    function renderPanel() {
      var s = byId(selectedId);
      if (!s) { panelEl.innerHTML = '<p class="empty-text">Выберите сотрудника</p>'; return; }
      var todayISO = Util.todayISO();
      var todayTours = toursOfGuideOn(todayISO, s.fullName || s.FullName);
      var todayHtml = todayTours.length
        ? todayTours.map(function (t) {
            return '<div class="mini-tour"><span class="mini-tour-title">' + esc(t.title) + '</span>' +
              '<span class="mini-tour-sub">' + t.hour + ':00</span></div>';
          }).join('')
        : '<p class="empty-text-italic">Нет экскурсий</p>';

      panelEl.innerHTML =
        '<div class="profile-head">' +
          '<span class="avatar avatar-lg">👤</span>' +
          '<span class="profile-head-main"><span class="profile-short">' + esc(Util.shortName(s.fullName || s.FullName)) + '</span>' +
          '<span class="staff-role">' + esc(s.role || s.Role) + '</span></span>' +
          '<span class="profile-nav">' +
            '<button type="button" class="btn btn-square" id="staff-prev" aria-label="Предыдущий сотрудник">◀</button>' +
            '<button type="button" class="btn btn-square" id="staff-next" aria-label="Следующий сотрудник">▶</button>' +
          '</span>' +
        '</div>' +
        '<div class="profile-fields">' +
          profileField('Специализация', s.specialization) +
          profileField('Опыт работы', s.experience) +
        '</div>' +
        '<div class="detail-label-gold">🕒 Сегодня</div>' +
        '<p class="profile-shift">Смена: 10:00 - 18:00</p>' + todayHtml +
        '<button type="button" class="btn btn-gold btn-block profile-more" id="staff-more">Открыть профиль</button>';

      panelEl.querySelector('#staff-prev').addEventListener('click', function () { step(-1); });
      panelEl.querySelector('#staff-next').addEventListener('click', function () { step(1); });
      panelEl.querySelector('#staff-more').addEventListener('click', function () { openProfile(s); });
    }

    function step(delta) {
      if (!staffList.length) return;
      var idx = staffList.findIndex(function (x) { return x.id === selectedId; });
      var next = staffList[(idx + delta + staffList.length) % staffList.length];
      selectedId = next.id;
      renderList();
      renderPanel();
    }

    function profileField(label, value) {
      return '<div class="profile-field"><div class="detail-label-gold-sm">' + esc(label) + '</div>' +
        '<div class="profile-field-value">' + esc(value || '—') + '</div></div>';
    }

    function openProfile(s) {
      if (!s) return;
      var today = new Date();
      var weekStart = Util.mondayOf(today);
      var weekEndISO = Util.toISODate(Util.addDays(weekStart, 7));
      var weekStartISO = Util.toISODate(weekStart);
      var weeklyTours = state.tours
        .filter(function (t) {
          return t.date >= weekStartISO && t.date < weekEndISO && t.guideName === (s.fullName || s.FullName);
        })
        .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.hour - b.hour; });

      var weeklyHtml = weeklyTours.length
        ? weeklyTours.map(function (t) {
            var d = Util.parseISODate(t.date);
            return '<div class="mini-tour mini-tour-row">' +
              '<span class="mini-tour-date"><strong>' + Util.fmtDM(t.date) + '</strong><br>' +
              '<span>' + Util.WEEKDAY_FULL[d.getDay()] + '</span></span>' +
              '<span class="mini-tour-main"><span class="mini-tour-title">' + esc(t.title) + '</span>' +
              '<span class="mini-tour-sub">Время: ' + t.hour + ':00</span></span></div>';
          }).join('')
        : '<p class="empty-text-italic">Нет экскурсий на этой неделе</p>';

      var html =
        '<div class="modal-head"><h2 class="modal-title">Профиль сотрудника</h2>' +
        '<button type="button" class="icon-btn" data-close aria-label="Закрыть">✕</button></div>' +
        '<div class="profile-modal-head"><span class="avatar avatar-lg">👤</span>' +
        '<span><span class="profile-modal-name">' + esc(s.fullName || s.FullName) + '</span>' +
        '<span class="staff-role">' + esc(s.role || s.Role) + '</span></span>' +
        availBadge(s) + '</div>' +
        '<div class="profile-modal-grid">' +
          profileField('✉ Email', s.email) +
          profileField('📞 Телефон', s.phone) +
          profileField('🎓 Специализация', s.specialization) +
          profileField('⏱ Опыт', s.experience) +
          profileField('🎓 Образование', s.education) +
          profileField('🏆 Достижения', s.achievements) +
        '</div>' +
        '<div class="detail-label-gold">📅 График на неделю</div>' +
        '<p class="profile-shift">Смена: 10:00-18:00</p>' +
        '<div class="detail-label-gold">📅 Экскурсии на неделю</div>' + weeklyHtml;

      global.UI.openModal(html, { wide: true });
    }

    function renderWeek() {
      var monday = Util.mondayOf(new Date());
      weekEl.innerHTML = Util.DAYS_SHORT.map(function (dayName, i) {
        var dayISO = Util.toISODate(Util.addDays(monday, i));
        var count = state.tours.filter(function (t) { return t.date === dayISO; }).length;
        var isWeekend = i >= 6;
        return '<div class="schedule-row' + (isWeekend ? ' is-weekend' : '') + '">' +
          '<span class="schedule-day">' + dayName + '</span>' +
          '<span class="schedule-hours">' + (isWeekend ? 'Выходной' : '10:00-18:00') + '</span>' +
          '<span class="schedule-count">' + count + ' экс.</span></div>';
      }).join('');
    }

    renderList();
    renderPanel();
    renderWeek();
  }

  global.Views = global.Views || {};
  global.Views.staff = { render: render };
})(typeof window !== 'undefined' ? window : globalThis);

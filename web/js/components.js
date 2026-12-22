/* DinoMuseum web — общие UI-компоненты: модальные окна, тосты,
 * подтверждение удаления, форма экскурсии и карточка экскурсии.
 * Аналоги MessageBox и диалогов из WPF-версии. */
(function (global) {
  'use strict';

  var Util = global.Util;
  var esc = Util.esc;
  var TIME_SLOTS = [10, 12, 14, 16, 18];

  /* ---------- Модальные окна ---------- */

  var currentClose = null;

  function closeModal() {
    if (currentClose) { var c = currentClose; currentClose = null; c(); }
  }

  function openModal(html, opts) {
    opts = opts || {};
    closeModal();
    var root = document.getElementById('modal-root');
    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = '<div class="modal-card' + (opts.wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div>';
    root.appendChild(overlay);

    function close() {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (currentClose === close) currentClose = null;
      document.removeEventListener('keydown', onKey);
      if (opts.onClose) opts.onClose();
    }
    function onKey(e) { if (e.key === 'Escape') close(); }

    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) close(); });
    overlay.querySelectorAll('[data-close]').forEach(function (btn) {
      btn.addEventListener('click', close);
    });
    document.addEventListener('keydown', onKey);
    currentClose = close;

    return { content: overlay.querySelector('.modal-card'), close: close, overlay: overlay };
  }

  /* ---------- Тосты (замена MessageBox «успех/ошибка») ---------- */

  function toast(msg, type) {
    var root = document.getElementById('toast-root');
    if (!root) return;
    var el = document.createElement('div');
    el.className = 'toast' + (type ? ' toast-' + type : '');
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () { el.classList.add('toast-hide'); }, 3200);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3600);
  }

  /* ---------- Подтверждение (замена MessageBox Yes/No) ---------- */

  function confirmDialog(title, text, confirmText) {
    return new Promise(function (resolve) {
      var html =
        '<div class="modal-head"><h2 class="modal-title">' + esc(title) + '</h2>' +
        '<button type="button" class="icon-btn" data-close aria-label="Закрыть">✕</button></div>' +
        '<p class="confirm-text">' + esc(text).replace(/\n/g, '<br>') + '</p>' +
        '<div class="modal-actions">' +
        '<button type="button" class="btn btn-outline" id="confirm-no">Отмена</button>' +
        '<button type="button" class="btn btn-danger" id="confirm-yes">' + esc(confirmText || 'Удалить') + '</button>' +
        '</div>';
      var m = openModal(html);
      var done = false;
      function finish(v) { if (!done) { done = true; m.close(); resolve(v); } }
      m.content.querySelector('#confirm-yes').addEventListener('click', function () { finish(true); });
      m.content.querySelector('#confirm-no').addEventListener('click', function () { finish(false); });
      m.overlay.querySelector('[data-close]').addEventListener('click', function () { finish(false); });
    });
  }

  /* ---------- Форма экскурсии (Главная — модалка, Экскурсии — боковая панель) ---------- */

  function guidesOf(state) {
    return state.staff.filter(function (s) { return s.Role === 'Гид' || s.role === 'Гид'; })
      .map(function (s) { return s.fullName || s.FullName; });
  }

  function buildTourForm(container, opts) {
    var state = global.Store.getState();
    var guides = guidesOf(state);
    var routes = state.routes;
    var variant = opts.variant || 'home'; // 'home' | 'tours'

    var guideOptions = guides.length
      ? guides.map(function (g) { return '<option value="' + esc(g) + '">' + esc(g) + '</option>'; }).join('')
      : '<option value="Нет доступных гидов">Нет доступных гидов</option>';
    var routeOptions = routes.map(function (r) {
      return '<option value="' + esc(r.name) + '">' + esc(r.name) + '</option>';
    }).join('');

    container.innerHTML =
      '<form class="tour-form" novalidate>' +
      '<div class="field"><label for="tf-date">Дата экскурсии</label>' +
      '<input type="date" id="tf-date" value="' + Util.todayISO() + '"></div>' +
      '<div class="field"><label for="tf-hour">Время</label>' +
      '<select id="tf-hour">' + TIME_SLOTS.map(function (h) {
        return '<option value="' + h + '">' + h + ':00</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label for="tf-title">Тема экскурсии</label>' +
      '<input type="text" id="tf-title" placeholder="Например: Юрские хищники"></div>' +
      '<div class="field"><label for="tf-guide">Гид</label>' +
      '<select id="tf-guide"><option value="">Выберите гида</option>' + guideOptions + '</select></div>' +
      '<div class="field"><label for="tf-route">Маршрут</label>' +
      '<select id="tf-route"><option value="">Выберите маршрут</option>' + routeOptions + '</select></div>' +
      '<div class="field"><label for="tf-desc">Описание экскурсии</label>' +
      '<textarea id="tf-desc" rows="3" placeholder="Описание экскурсии"></textarea></div>' +
      '<div class="field"><label for="tf-max">Максимум участников</label>' +
      '<input type="number" id="tf-max" min="1" value="20"></div>' +
      '<button type="submit" class="btn btn-gold btn-block">💾 Сохранить экскурсию</button>' +
      '</form>';

    var form = container.querySelector('.tour-form');
    var dateEl = container.querySelector('#tf-date');
    var hourEl = container.querySelector('#tf-hour');
    var titleEl = container.querySelector('#tf-title');
    var guideEl = container.querySelector('#tf-guide');
    var routeEl = container.querySelector('#tf-route');
    var descEl = container.querySelector('#tf-desc');
    var maxEl = container.querySelector('#tf-max');

    function findRoute() {
      return routes.find(function (r) { return r.name === routeEl.value; }) || null;
    }

    // ToursViewModel.UpdateRouteFields: при выборе маршрута подставляются описание,
    // длительность и детали маршрута.
    routeEl.addEventListener('change', function () {
      var route = findRoute();
      if (variant === 'tours' && route) descEl.value = route.description || '';
    });

    function reset() {
      dateEl.value = Util.todayISO();
      hourEl.value = '10';
      titleEl.value = '';
      guideEl.value = '';
      routeEl.value = '';
      descEl.value = '';
      maxEl.value = '20';
    }

    function setDateHour(dateISO, hour) {
      dateEl.value = dateISO;
      hourEl.value = String(hour);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var title = titleEl.value.trim();
      var guideName = guideEl.value;
      var routeName = routeEl.value;
      var route = findRoute();

      if (variant === 'home') {
        // MainViewModel.SaveTourFromHome
        if (!title || !guideName || !routeName) {
          toast('Заполните тему, выберите гида и маршрут!', 'warning');
          return;
        }
      } else {
        // ToursViewModel.SaveTour
        if (!title) { toast('Введите тему экскурсии!', 'warning'); return; }
        if (!guideName || guideName === 'Нет доступных гидов') { toast('Выберите гида!', 'warning'); return; }
      }

      var tour = {
        title: title,
        date: dateEl.value || Util.todayISO(),
        hour: parseInt(hourEl.value, 10),
        guideName: guideName,
        routeName: routeName || '',
        maxParticipants: parseInt(maxEl.value, 10) || 20,
        currentParticipants: 0,
        description: descEl.value.trim(),
        duration: route ? route.duration : 60,
        routeDetails: route ? (route.routeDetails || route.halls) : 'Стандартный маршрут'
      };

      var result = opts.onSubmit(tour);
      if (result && typeof result.then === 'function') {
        result.then(function (ok) { if (ok !== false) reset(); });
      } else if (result !== false) {
        reset();
      }
    });

    return { reset: reset, setDateHour: setDateHour, raw: { dateEl: dateEl, hourEl: hourEl } };
  }

  /* Создать экскурсию из модального окна (страница «Главная») */
  function openCreateTourModal(onSaved) {
    var html =
      '<div class="modal-head"><h2 class="modal-title">Создание экскурсии</h2>' +
      '<button type="button" class="icon-btn" data-close aria-label="Закрыть">✕</button></div>' +
      '<div id="create-tour-form-slot"></div>';
    var m = openModal(html);
    buildTourForm(m.content.querySelector('#create-tour-form-slot'), {
      variant: 'home',
      onSubmit: function (tour) {
        return global.Store.addTour(tour).then(function () {
          m.close();
          toast('Экскурсия успешно создана!');
          if (onSaved) onSaved();
          return true;
        }).catch(function (err) {
          toast('Ошибка при сохранении: ' + err.message, 'error');
          return false;
        });
      }
    });
  }

  /* ---------- Карточка экскурсии (детали) ---------- */

  function openTourDetail(tour, opts) {
    opts = opts || {};
    var header = opts.header || 'Детали экскурсии';
    var labels = opts.labels || { time: '🕒 Время', duration: '🕒 Длительность' };

    var html =
      '<div class="modal-head"><h2 class="modal-title">' + esc(header) + '</h2>' +
      '<div class="modal-head-actions">' +
      (opts.showDelete ? '<button type="button" class="btn btn-danger btn-icon-text" id="tour-delete" title="Удалить экскурсию" aria-label="Удалить экскурсию">🗑</button>' : '') +
      '<button type="button" class="icon-btn" data-close aria-label="Закрыть">✕</button>' +
      '</div></div>' +
      '<h3 class="detail-name">' + esc(tour.title) + '</h3>' +
      '<p class="detail-desc">' + esc(tour.description || '—') + '</p>' +
      '<div class="detail-grid detail-grid-4">' +
      '<div><div class="detail-label">' + labels.time + '</div><div class="detail-value">' + tour.hour + ':00</div></div>' +
      '<div><div class="detail-label">' + labels.duration + '</div><div class="detail-value">' + tour.duration + ' мин</div></div>' +
      '<div><div class="detail-label">👥 Участники</div><div class="detail-value">' + tour.maxParticipants + ' чел.</div></div>' +
      '<div><div class="detail-label">👤 Гид</div><div class="detail-value">' + esc(Util.shortName(tour.guideName)) + '</div></div>' +
      '</div>' +
      '<div class="detail-section"><div class="detail-label-gold">📍 Маршрут</div>' +
      '<div class="detail-text">' + esc(tour.routeDetails || '—') + '</div></div>' +
      '<div class="detail-section"><div class="detail-label-gold">📅 Дата</div>' +
      '<div class="detail-text">' + Util.fmtFull(tour.date) + (tour.routeName ? ' • ' + esc(tour.routeName) : '') + '</div></div>';

    var m = openModal(html);
    var delBtn = m.content.querySelector('#tour-delete');
    if (delBtn) {
      delBtn.addEventListener('click', function () {
        confirmDialog(
          'Подтверждение удаления',
          'Вы действительно хотите удалить экскурсию "' + tour.title + '"?\n\nЭто действие нельзя отменить.',
          'Удалить'
        ).then(function (yes) {
          if (!yes) return;
          return global.Store.deleteTour(tour.id).then(function () {
            m.close();
            toast('Экскурсия успешно удалена!');
            if (opts.onChanged) opts.onChanged();
          });
        }).catch(function (err) { toast('Ошибка при удалении: ' + err.message, 'error'); });
      });
    }
  }

  global.UI = {
    openModal: openModal,
    closeModal: closeModal,
    toast: toast,
    confirmDialog: confirmDialog,
    buildTourForm: buildTourForm,
    openCreateTourModal: openCreateTourModal,
    openTourDetail: openTourDetail,
    TIME_SLOTS: TIME_SLOTS
  };
})(typeof window !== 'undefined' ? window : globalThis);

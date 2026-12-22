/* DinoMuseum web — точка входа: маршрутизация по хэшу, инициализация хранилища. */
(function () {
  'use strict';

  var ROUTES = {
    '': 'home',
    '/': 'home',
    '/exhibits': 'exhibits',
    '/tours': 'tours',
    '/staff': 'staff',
    '/reports': 'reports'
  };

  function currentRoute() {
    var hash = window.location.hash || '#/';
    var path = hash.replace(/^#/, '');
    return ROUTES[path] || 'home';
  }

  function render() {
    var route = currentRoute();
    document.querySelectorAll('[data-nav]').forEach(function (el) {
      el.classList.toggle('active', el.dataset.nav === route);
    });
    document.title = 'DinoMuseum — ' + {
      home: 'Главная', exhibits: 'Экспонаты', tours: 'Экскурсии', staff: 'Персонал', reports: 'Отчеты'
    }[route];
    var page = document.getElementById('page');
    page.innerHTML = '';
    window.scrollTo(0, 0);
    window.Views[route].render(page);
  }

  function init() {
    window.Store.init().then(function (mode) {
      var storageEl = document.getElementById('storage-mode');
      if (storageEl) {
        storageEl.textContent = mode === 'api'
          ? '💾 Данные: сервер (web/data.json)'
          : '💾 Данные: локально в браузере';
      }
      render();
    });
  }

  window.addEventListener('hashchange', render);

  var resetBtn = document.getElementById('reset-data');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      window.UI.confirmDialog(
        'Сброс данных',
        'Восстановить все данные к исходным?\n\nВсе созданные и изменённые записи будут удалены.',
        'Сбросить'
      ).then(function (yes) {
        if (!yes) return null;
        return window.Store.reset().then(function () {
          window.UI.toast('Данные сброшены к исходным');
          render();
        });
      }).catch(function (err) {
        window.UI.toast('Ошибка сброса: ' + err.message, 'error');
      });
    });
  }

  init();
})();

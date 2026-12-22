/* Экспонаты (порт ExhibitsViewModel + ExhibitsView.xaml):
 * поиск, фильтр по периоду, сортировка, добавление (с загрузкой фото),
 * карточка экспоната, «на реставрацию», удаление. */
(function (global) {
  'use strict';

  var Util = global.Util;
  var esc = Util.esc;

  var PERIODS = ['Триас', 'Юра', 'Мел'];
  var HALLS = ['Зал А-1', 'Зал А-2', 'Зал А-3', 'Зал Б-1', 'Зал Б-2', 'Зал Б-3', 'Зал В-1', 'Зал В-2', 'Зал В-3'];
  var STATUSES = ['Экспозиция', 'Реставрация', 'Хранение'];
  var SORTS = [
    { key: 'name', label: 'Название' },
    { key: 'period', label: 'Период' },
    { key: 'hall', label: 'Зал' },
    { key: 'status', label: 'Статус' }
  ];
  var BUNDLED_IMAGES = [
    'images/t-rex.jpg', 'images/triceratops.jpg', 'images/velociraptor.jpg', 'images/allosaurus.jpg',
    'images/brachiosaurus.jpg', 'images/plateosaurus.jpg', 'images/pteranodon.jpeg', 'images/diplodocus.jpg',
    'images/coelophysis.jpg', 'images/stegosaurus.jpg', 'images/postosuchus.jpg', 'images/archaeopteryx.png'
  ];

  function statusClass(status) {
    if (status === 'Экспозиция') return 'st-exposition';
    if (status === 'Реставрация') return 'st-restoration';
    if (status === 'Хранение') return 'st-storage';
    return 'st-other';
  }

  function fmtNum(v) {
    if (v === null || v === undefined || v === '') return '—';
    return String(v).replace('.', ',');
  }

  function render(container) {
    var state = global.Store.getState();
    var searchText = '';
    var selectedPeriod = '';
    var sortBy = null;

    container.innerHTML =
      '<div class="page-head page-head-row"><div>' +
      '<h1>Учет экспонатов</h1>' +
      '<p class="page-sub">Управление коллекцией музея • <span id="ex-total">' + state.exhibits.length + '</span> экспонатов</p>' +
      '</div><button type="button" class="btn btn-gold" id="ex-add">+ Добавить экспонат</button></div>' +

      '<div class="toolbar">' +
        '<div class="search-box"><span class="search-icon">🔍</span>' +
        '<input type="text" id="ex-search" placeholder="Поиск по названию или залу…" aria-label="Поиск экспонатов"></div>' +
        '<div class="filter-chips" id="ex-periods">' +
          '<button type="button" class="btn btn-filter is-active" data-period="">Все</button>' +
          PERIODS.map(function (p) {
            return '<button type="button" class="btn btn-filter" data-period="' + esc(p) + '">' + esc(p) + '</button>';
          }).join('') +
          '<button type="button" class="btn btn-filter" id="ex-clear">✕ Сбросить все</button>' +
        '</div>' +
        '<div class="sort-wrap">' +
          '<button type="button" class="btn btn-filter sort-btn" id="ex-sort-btn" aria-haspopup="true">↕️ Сортировка<span id="ex-sort-label"></span></button>' +
          '<div class="sort-menu" id="ex-sort-menu" hidden>' +
            '<div class="sort-menu-title">Сортировать по:</div>' +
            SORTS.map(function (s) {
              return '<button type="button" data-sort="' + s.key + '">' + esc(s.label) + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div id="ex-grid-slot"></div>';

    var searchEl = container.querySelector('#ex-search');
    var gridSlot = container.querySelector('#ex-grid-slot');
    var sortMenu = container.querySelector('#ex-sort-menu');
    var sortLabel = container.querySelector('#ex-sort-label');

    function applyAndRender() {
      var q = searchText.trim().toLowerCase();
      var list = state.exhibits.filter(function (e) {
        var matchSearch = !q ||
          (e.name || '').toLowerCase().indexOf(q) !== -1 ||
          (e.hall || '').toLowerCase().indexOf(q) !== -1;
        var matchPeriod = !selectedPeriod || e.period === selectedPeriod;
        return matchSearch && matchPeriod;
      });
      if (sortBy) {
        list = list.slice().sort(function (a, b) {
          var av = String(a[sortBy] || ''), bv = String(b[sortBy] || '');
          return av.localeCompare(bv, 'ru');
        });
      }

      if (!list.length) {
        gridSlot.innerHTML = '<div class="card empty-card"><div class="empty-icon">🦴</div>' +
          '<p>Экспонаты не найдены</p><button type="button" class="btn btn-gold" id="ex-empty-reset">Сбросить фильтры</button></div>';
        var resetBtn = gridSlot.querySelector('#ex-empty-reset');
        if (resetBtn) resetBtn.addEventListener('click', clearFilters);
        return;
      }

      gridSlot.innerHTML = '<div class="exhibits-grid">' + list.map(function (e) {
        var img = e.imagePath
          ? '<img class="exhibit-img" src="' + esc(e.imagePath) + '" alt="' + esc(e.name) + '" loading="lazy">'
          : '<div class="exhibit-img exhibit-img-placeholder">🦴</div>';
        return '<article class="card exhibit-card" data-exhibit-id="' + e.id + '" tabindex="0" role="button" aria-label="Карточка экспоната ' + esc(e.name) + '">' +
          img +
          '<div class="exhibit-body"><h3 class="exhibit-name">' + esc(e.name) + '</h3>' +
          '<p class="exhibit-period">' + esc(e.period) + ' период</p>' +
          '<div class="exhibit-row"><span class="exhibit-hall">' + esc(e.hall) + '</span>' +
          '<span class="badge-status ' + statusClass(e.status) + '">' + esc(e.status) + '</span></div></div></article>';
      }).join('') + '</div>';

      gridSlot.querySelectorAll('[data-exhibit-id]').forEach(function (card) {
        card.addEventListener('click', function () { openDetails(+card.dataset.exhibitId); });
        card.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openDetails(+card.dataset.exhibitId); }
        });
      });
    }

    function clearFilters() {
      searchText = '';
      selectedPeriod = '';
      sortBy = null;
      searchEl.value = '';
      sortLabel.textContent = '';
      container.querySelectorAll('#ex-periods [data-period]').forEach(function (b) {
        b.classList.toggle('is-active', b.dataset.period === '');
      });
      sortMenu.hidden = true;
      applyAndRender();
    }

    function openDetails(id) {
      var e = state.exhibits.find(function (x) { return x.id === id; });
      if (!e) return;

      var img = e.imagePath
        ? '<img class="detail-img" src="' + esc(e.imagePath) + '" alt="' + esc(e.name) + '">'
        : '<div class="detail-img detail-img-placeholder">🦴</div>';

      var html =
        '<div class="modal-head"><h2 class="modal-title">Карточка экспоната</h2>' +
        '<span class="modal-subtitle-gold">' + esc(e.name) + '</span>' +
        '<button type="button" class="icon-btn detail-close" data-close aria-label="Закрыть">✕</button></div>' +
        '<div class="detail-exhibit-layout">' + img +
        '<div class="detail-exhibit-main">' +
          '<h3 class="detail-name">' + esc(e.name) + '</h3>' +
          '<p class="detail-desc">' + esc(e.description || '—') + '</p>' +
          '<p class="detail-status">Статус: <strong>' + esc(e.status) + '</strong></p>' +
          '<div class="detail-grid">' +
            field('Период', e.period) +
            field('Возраст', e.age) +
            field('Вес', e.weight) +
            field('Высота', e.height !== null && e.height !== undefined && e.height !== '' ? fmtNum(e.height) + ' м' : '—') +
            field('Длина', e.length !== null && e.length !== undefined && e.length !== '' ? fmtNum(e.length) + ' м' : '—') +
            field('Расположение', e.hall) +
          '</div>' +
          '<div class="detail-section"><div class="detail-label-gold">📍 Место обнаружения</div>' +
          '<div class="detail-text">' + esc(e.discoveryLocation || '—') + '</div></div>' +
          '<div class="detail-section"><div class="detail-label-gold">📅 Дата поступления</div>' +
          '<div class="detail-text">' + Util.fmtFull(e.acquisitionDate) + '</div></div>' +
        '</div></div>' +
        '<div class="modal-actions modal-actions-split">' +
          '<button type="button" class="btn btn-danger" id="ex-delete">🗑 Удалить экспонат</button>' +
          '<button type="button" class="btn btn-gold" id="ex-restore">🔧 На реставрацию</button>' +
        '</div>';

      var m = global.UI.openModal(html, { wide: true });

      m.content.querySelector('#ex-restore').addEventListener('click', function () {
        global.Store.updateExhibit(e.id, { status: 'Реставрация' }).then(function (updated) {
          if (updated) Object.assign(e, updated);
          m.close();
          global.UI.toast('Экспонат перемещён на реставрацию');
          applyAndRender();
        }).catch(function (err) { global.UI.toast('Ошибка: ' + err.message, 'error'); });
      });

      m.content.querySelector('#ex-delete').addEventListener('click', function () {
        global.UI.confirmDialog(
          'Подтверждение удаления',
          'Вы уверены, что хотите удалить экспонат "' + e.name + '"?\n\nЭто действие нельзя отменить.',
          'Удалить'
        ).then(function (yes) {
          if (!yes) return;
          return global.Store.deleteExhibit(e.id).then(function () {
            m.close();
            var totalEl = container.querySelector('#ex-total');
            if (totalEl) totalEl.textContent = String(state.exhibits.length);
            global.UI.toast('Экспонат успешно удален!');
            applyAndRender();
          });
        }).catch(function (err) { global.UI.toast('Ошибка при удалении: ' + err.message, 'error'); });
      });
    }

    function field(label, value) {
      return '<div><div class="detail-label-simple">' + esc(label) + '</div>' +
        '<div class="detail-value">' + esc(value === null || value === undefined || value === '' ? '—' : value) + '</div></div>';
    }

    function openAddModal() {
      var uploadedDataUrl = null;

      var html =
        '<div class="modal-head"><h2 class="modal-title">Добавление нового экспоната</h2>' +
        '<button type="button" class="icon-btn" data-close aria-label="Закрыть">✕</button></div>' +
        '<form id="ex-add-form" novalidate>' +
        '<div class="field"><label for="nf-name">Название экспоната</label>' +
        '<input type="text" id="nf-name" placeholder="Название экспоната"></div>' +
        '<div class="form-row">' +
          '<div class="field"><label for="nf-period">Период</label>' +
          '<select id="nf-period">' + PERIODS.map(function (p) { return '<option>' + esc(p) + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label for="nf-hall">Зал</label>' +
          '<select id="nf-hall">' + HALLS.map(function (h) { return '<option>' + esc(h) + '</option>'; }).join('') + '</select></div>' +
        '</div>' +
        '<div class="field"><label for="nf-status">Статус</label>' +
        '<select id="nf-status">' + STATUSES.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select></div>' +
        '<div class="form-row">' +
          '<div class="field"><label for="nf-height">Высота, м</label><input type="number" step="any" id="nf-height" placeholder="Например: 4.5"></div>' +
          '<div class="field"><label for="nf-length">Длина, м</label><input type="number" step="any" id="nf-length" placeholder="Например: 12"></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label for="nf-age">Возраст</label><input type="text" id="nf-age" placeholder="Например: 68-66 млн лет"></div>' +
          '<div class="field"><label for="nf-weight">Вес</label><input type="text" id="nf-weight" placeholder="Например: 8-9 тонн"></div>' +
        '</div>' +
        '<div class="field"><label for="nf-discovery">Место обнаружения</label>' +
        '<input type="text" id="nf-discovery" placeholder="Например: 1902, Монтана, США"></div>' +
        '<div class="field"><label for="nf-desc">Описание</label>' +
        '<textarea id="nf-desc" rows="3" placeholder="Описание экспоната"></textarea></div>' +
        '<div class="field"><label for="nf-image">Изображение</label>' +
        '<div class="image-picker">' +
          '<input type="file" id="nf-file" accept="image/*" class="file-input">' +
          '<select id="nf-gallery" aria-label="Выбрать из имеющихся изображений">' +
            '<option value="">— из галереи музея —</option>' +
            BUNDLED_IMAGES.map(function (src) {
              var label = src.replace('images/', '');
              return '<option value="' + esc(src) + '">' + esc(label) + '</option>';
            }).join('') +
          '</select>' +
        '</div><div class="file-name" id="nf-filename"></div>' +
        '<img id="nf-preview" class="add-preview" alt="" hidden></div>' +
        '<button type="submit" class="btn btn-gold btn-block">💾 Добавить экспонат</button>' +
        '</form>';

      var m = global.UI.openModal(html);
      var fileEl = m.content.querySelector('#nf-file');
      var galleryEl = m.content.querySelector('#nf-gallery');
      var previewEl = m.content.querySelector('#nf-preview');
      var fileNameEl = m.content.querySelector('#nf-filename');

      function showPreview(src, label) {
        if (src) { previewEl.src = src; previewEl.hidden = false; }
        else { previewEl.removeAttribute('src'); previewEl.hidden = true; }
        fileNameEl.textContent = label || '';
      }

      fileEl.addEventListener('change', function () {
        var file = fileEl.files && fileEl.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          uploadedDataUrl = String(reader.result);
          galleryEl.value = '';
          showPreview(uploadedDataUrl, '📁 ' + file.name);
        };
        reader.readAsDataURL(file);
      });

      galleryEl.addEventListener('change', function () {
        uploadedDataUrl = null;
        fileEl.value = '';
        showPreview(galleryEl.value || null, galleryEl.value ? '🖼 ' + galleryEl.value.replace('images/', '') : '');
      });

      m.content.querySelector('#ex-add-form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var name = m.content.querySelector('#nf-name').value.trim();
        if (!name) { global.UI.toast('Введите название экспоната!', 'warning'); return; }

        function num(id) {
          var v = m.content.querySelector(id).value.trim();
          if (v === '') return null;
          var n = parseFloat(v.replace(',', '.'));
          return isNaN(n) ? null : n;
        }

        var exhibit = {
          name: name,
          period: m.content.querySelector('#nf-period').value,
          hall: m.content.querySelector('#nf-hall').value,
          status: m.content.querySelector('#nf-status').value,
          height: num('#nf-height'),
          length: num('#nf-length'),
          age: m.content.querySelector('#nf-age').value.trim() || null,
          weight: m.content.querySelector('#nf-weight').value.trim() || null,
          discoveryLocation: m.content.querySelector('#nf-discovery').value.trim() || null,
          description: m.content.querySelector('#nf-desc').value.trim(),
          imagePath: uploadedDataUrl || galleryEl.value || null,
          acquisitionDate: new Date().toISOString()
        };

        global.Store.addExhibit(exhibit).then(function () {
          m.close();
          var totalEl = container.querySelector('#ex-total');
          if (totalEl) totalEl.textContent = String(state.exhibits.length);
          global.UI.toast('Экспонат успешно добавлен!');
          applyAndRender();
        }).catch(function (err) {
          global.UI.toast('Ошибка при сохранении: ' + err.message, 'error');
        });
      });
    }

    // --- События тулбара ---
    searchEl.addEventListener('input', function () { searchText = searchEl.value; applyAndRender(); });

    container.querySelectorAll('#ex-periods [data-period]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedPeriod = btn.dataset.period || '';
        container.querySelectorAll('#ex-periods [data-period]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        applyAndRender();
      });
    });

    container.querySelector('#ex-clear').addEventListener('click', clearFilters);
    container.querySelector('#ex-add').addEventListener('click', openAddModal);

    var sortBtn = container.querySelector('#ex-sort-btn');
    sortBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      sortMenu.hidden = !sortMenu.hidden;
    });
    sortMenu.querySelectorAll('[data-sort]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        sortBy = btn.dataset.sort;
        var found = SORTS.find(function (s) { return s.key === sortBy; });
        sortLabel.textContent = found ? ': ' + found.label : '';
        sortMenu.hidden = true;
        applyAndRender();
      });
    });
    document.addEventListener('click', function (ev) {
      if (!sortMenu.hidden && !sortMenu.contains(ev.target) && ev.target !== sortBtn) sortMenu.hidden = true;
    });

    applyAndRender();
  }

  global.Views = global.Views || {};
  global.Views.exhibits = { render: render };
})(typeof window !== 'undefined' ? window : globalThis);

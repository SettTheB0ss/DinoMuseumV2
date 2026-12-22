/* Отчёты (порт ReportsViewModel + ReportsView.xaml):
 * тематические маршруты, интерактивная карта музея с подсветкой пути,
 * популярность экспонатов, статистика выполненных экскурсий за 6 месяцев. */
(function (global) {
  'use strict';

  var Util = global.Util;
  var esc = Util.esc;

  // Маркеры карты (ReportsViewModel.ResetMarkers): позиция левого верхнего угла кружка 40x40
  var MARKERS = [
    { name: 'Целофизис', x: 75, y: 55, hall: 'A' },
    { name: 'Платеозавр', x: 75, y: 175, hall: 'A' },
    { name: 'Постозух', x: 75, y: 295, hall: 'A' },
    { name: 'Аллозавр', x: 225, y: 35, hall: 'B' },
    { name: 'Стегозавр', x: 225, y: 115, hall: 'B' },
    { name: 'Брахиозавр', x: 260, y: 175, hall: 'B' },
    { name: 'Диплодок', x: 225, y: 255, hall: 'B' },
    { name: 'Археоптерикс', x: 225, y: 335, hall: 'B' },
    { name: 'Детская зона', x: 225, y: 175, hall: 'B' },
    { name: 'Ти-Рекс', x: 375, y: 75, hall: 'C' },
    { name: 'Трицератопс', x: 375, y: 175, hall: 'C' },
    { name: 'Велоцираптор', x: 375, y: 275, hall: 'C' },
    { name: 'Птеранодон', x: 375, y: 375, hall: 'C' }
  ];

  // Центральные точки пути (ReportsViewModel.UpdateMapForRoute)
  var ROUTE_COORDS = {
    'Целофизис': [105, 80], 'Платеозавр': [105, 200], 'Постозух': [105, 320],
    'Аллозавр': [255, 60], 'Стегозавр': [255, 140], 'Брахиозавр': [290, 200],
    'Диплодок': [255, 280], 'Археоптерикс': [255, 360], 'Детская зона': [255, 200],
    'Ти-Рекс': [405, 100], 'Трицератопс': [405, 200], 'Велоцираптор': [405, 300], 'Птеранодон': [405, 400]
  };

  // Порт логики выбора экспонатов по ключевым словам названия маршрута
  function routeMarkerNames(routeName) {
    var n = (routeName || '').toLowerCase();
    if (n.indexOf('триас') !== -1 || n.indexOf('начало') !== -1) return ['Целофизис', 'Платеозавр', 'Постозух'];
    if (n.indexOf('мел') !== -1 || n.indexOf('последние') !== -1) return ['Ти-Рекс', 'Трицератопс', 'Велоцираптор', 'Птеранодон'];
    if (n.indexOf('юр') !== -1 || n.indexOf('хищник') !== -1 || n.indexOf('расцвет') !== -1) return ['Аллозавр', 'Стегозавр', 'Брахиозавр', 'Диплодок', 'Археоптерикс'];
    if (n.indexOf('детск') !== -1 || n.indexOf('палеонтология') !== -1) return ['Целофизис', 'Аллозавр', 'Детская зона', 'Ти-Рекс'];
    return [];
  }

  function render(container) {
    var state = global.Store.getState();
    var selectedRouteId = null;
    var legendVisible = false;

    container.innerHTML =
      '<div class="page-head"><h1>Маршруты и Отчеты</h1>' +
      '<p class="page-sub">Аналитика и визуализация данных</p></div>' +

      '<div class="reports-top">' +
        '<div class="card"><h2 class="card-heading">Тематические маршруты</h2>' +
          '<div id="routes-list"></div>' +
          '<p class="hint-box"><span class="hint-icon">ℹ</span> Нажмите на маршрут, чтобы подсветить экспонаты и путь на карте</p>' +
        '</div>' +
        '<div class="card">' +
          '<div class="section-head"><h2 class="card-heading" style="margin:0">Интерактивная карта музея</h2>' +
          '<div class="map-actions">' +
            '<button type="button" class="btn btn-outline btn-small" id="map-reset">Сброс</button>' +
            '<button type="button" class="btn btn-outline btn-small" id="map-legend" aria-pressed="false">Легенда</button>' +
          '</div></div>' +
          '<div class="map-wrap" id="map-wrap"></div>' +
        '</div>' +
      '</div>' +

      '<div class="reports-bottom">' +
        '<div class="card"><h2 class="card-heading">Популярность экспонатов</h2><div id="popularity"></div></div>' +
        '<div class="card"><h2 class="card-heading">Выполненные экскурсии</h2><div id="tour-stats"></div></div>' +
      '</div>';

    /* --- Маршруты --- */
    function routeInfos() {
      return state.routes.map(function (r) {
        var halls = r.halls || r.routeDetails || '';
        return {
          id: r.id, name: r.name, duration: r.duration,
          exhibitCount: halls ? halls.split('→').length : 0
        };
      });
    }

    function renderRoutes() {
      var list = container.querySelector('#routes-list');
      list.innerHTML = routeInfos().map(function (r) {
        var selected = r.id === selectedRouteId ? ' selected' : '';
        return '<button type="button" class="route-item' + selected + '" data-route-id="' + r.id + '">' +
          '<span class="route-item-main"><span class="route-name">' + esc(r.name) + '</span>' +
          '<span class="route-count">' + r.exhibitCount + ' экспонатов</span></span>' +
          '<span class="route-duration"><span class="route-duration-num">' + r.duration + '</span><span class="route-duration-unit">мин</span></span>' +
          '</button>';
      }).join('');

      list.querySelectorAll('[data-route-id]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = +btn.dataset.routeId;
          selectedRouteId = (selectedRouteId === id) ? null : id;
          renderRoutes();
          renderMap();
        });
      });
    }

    /* --- Карта (SVG) --- */
    function renderMap() {
      var wrap = container.querySelector('#map-wrap');
      var selected = routeInfos().find(function (r) { return r.id === selectedRouteId; }) || null;
      var highlighted = selected ? routeMarkerNames(selected.name) : [];
      var points = highlighted.map(function (n) { return ROUTE_COORDS[n]; }).filter(Boolean);

      var path = points.length > 1
        ? '<polyline points="' + points.map(function (p) { return p[0] + ',' + p[1]; }).join(' ') + '" fill="none" stroke="#C9A66B" stroke-width="4" stroke-dasharray="6 4" stroke-linejoin="round" stroke-linecap="round"/>'
        : '';

      var markers = MARKERS.map(function (mk) {
        var isHi = highlighted.indexOf(mk.name) !== -1;
        var cx = mk.x + 20, cy = mk.y + 20;
        var fill = isHi ? '#C9A66B' : '#E8D5B5';
        var opacity = isHi ? 1 : 0.3;
        var label = '';
        if (isHi) {
          var w = mk.name.length * 6.8 + 14;
          label = '<g><rect x="' + (cx - w / 2) + '" y="' + (cy + 26) + '" width="' + w + '" height="20" rx="6" fill="#FFFFFF" stroke="#EEE"/>' +
            '<text x="' + cx + '" y="' + (cy + 40) + '" text-anchor="middle" font-size="11" font-weight="bold" fill="#2D3748">' + esc(mk.name) + '</text></g>';
        }
        return '<g opacity="' + opacity + '">' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="20" fill="' + fill + '" stroke="#FFFFFF" stroke-width="2" ' +
          (isHi ? 'style="filter:drop-shadow(0 0 8px #C9A66B)"' : '') + '/>' +
          '<path transform="translate(' + (cx - 8) + ',' + (cy - 12) + ') scale(0.66)" fill="#FFFFFF" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/>' +
          '</g><title>' + esc(mk.name) + '</title>' + label;
      }).join('');

      var legend = legendVisible
        ? '<div class="legend"><div class="legend-title">Отделы музея:</div>' +
          '<div class="legend-row"><span class="swatch" style="background:#E8D5B5"></span>Зал А - Триас</div>' +
          '<div class="legend-row"><span class="swatch" style="background:#C9A66B"></span>Зал Б - Юра</div>' +
          '<div class="legend-row"><span class="swatch" style="background:#8B7355"></span>Зал В - Мел</div></div>'
        : '';

      wrap.innerHTML = legend +
        '<svg viewBox="0 0 500 515" class="museum-map" role="img" aria-label="Интерактивная карта музея">' +
        '<rect x="50" y="20" width="110" height="440" rx="8" fill="#FAF5E6"/>' +
        '<rect x="200" y="20" width="110" height="440" rx="8" fill="#F5EFE0"/>' +
        '<rect x="350" y="20" width="110" height="440" rx="8" fill="#EBE0CC"/>' +
        '<g><rect x="222" y="2" width="56" height="24" rx="8" fill="#D4EDDA"/>' +
        '<text x="250" y="18" text-anchor="middle" font-size="13" font-weight="bold" fill="#28A745">ВХОД</text></g>' +
        '<text x="105" y="478" text-anchor="middle" font-size="14" font-weight="bold" fill="#2D3748">ЗАЛ А</text>' +
        '<text x="255" y="478" text-anchor="middle" font-size="14" font-weight="bold" fill="#2D3748">ЗАЛ Б</text>' +
        '<text x="405" y="478" text-anchor="middle" font-size="14" font-weight="bold" fill="#2D3748">ЗАЛ В</text>' +
        '<g><rect x="218" y="486" width="64" height="24" rx="8" fill="#F8D7DA"/>' +
        '<text x="250" y="502" text-anchor="middle" font-size="13" font-weight="bold" fill="#DC3545">ВЫХОД</text></g>' +
        path + markers +
        '</svg>';
    }

    container.querySelector('#map-reset').addEventListener('click', function () {
      selectedRouteId = null;
      legendVisible = false;
      container.querySelector('#map-legend').setAttribute('aria-pressed', 'false');
      container.querySelector('#map-legend').classList.remove('is-active');
      renderRoutes();
      renderMap();
    });

    container.querySelector('#map-legend').addEventListener('click', function () {
      legendVisible = !legendVisible;
      this.setAttribute('aria-pressed', String(legendVisible));
      this.classList.toggle('is-active', legendVisible);
      renderMap();
    });

    /* --- Популярность экспонатов (порт LoadExhibitPopularity) --- */
    function renderPopularity() {
      var todayISO = Util.todayISO();
      var pastTours = state.tours.filter(function (t) { return t.date < todayISO; });
      var items = state.exhibits.map(function (e) {
        var views = pastTours
          .filter(function (t) {
            return (t.routeDetails || '').toLowerCase().indexOf((e.hall || '').toLowerCase()) !== -1;
          })
          .reduce(function (sum, t) { return sum + (t.maxParticipants || 0); }, 0);
        return { name: e.name, views: views };
      }).sort(function (a, b) { return b.views - a.views; });

      var maxViews = items.reduce(function (m, x) { return Math.max(m, x.views); }, 0) || 1;
      container.querySelector('#popularity').innerHTML =
        '<div class="pop-chart">' + items.map(function (item) {
          var h = Math.max((item.views / 100) * 140, 10); // PopularityToHeightConverter
          return '<div class="pop-col" title="' + esc(item.name) + ' — Просмотры: ' + item.views + '">' +
            '<div class="pop-value">' + item.views + '</div>' +
            '<div class="pop-bar" style="height:' + h + 'px"></div>' +
            '<div class="pop-name">' + esc(item.name) + '</div></div>';
        }).join('') + '</div>' +
        '<p class="chart-note">Максимум: ' + maxViews + ' просмотров</p>';
    }

    /* --- Статистика экскурсий за 6 месяцев (порт LoadTourStatistics + график) --- */
    function renderTourStats() {
      var today = new Date();
      var todayISO = Util.todayISO();
      var stats = [];
      for (var i = 5; i >= 0; i--) {
        var monthDate = new Date(today.getFullYear(), today.getMonth() - i, 1);
        var monthStart = Util.toISODate(monthDate);
        var monthEnd = Util.toISODate(new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1));
        var count = state.tours.filter(function (t) {
          return t.date >= monthStart && t.date < monthEnd && t.date < todayISO;
        }).length;
        stats.push({ month: Util.MONTH_SHORT[monthDate.getMonth()], year: monthDate.getFullYear(), count: count });
      }

      var maxCount = Math.max.apply(null, [7].concat(stats.map(function (s) { return s.count; })));
      var W = 310, H = 190;
      function x(i) { return 25 + (i / (stats.length - 1)) * 250; }
      function y(v) { return H - (v / maxCount) * H; }

      var grid = '';
      for (var g = 0; g <= 5; g++) {
        var gv = Math.round((maxCount * g / 5 / 2)) * 2;
        var gy = y(gv);
        grid += '<line x1="20" x2="285" y1="' + gy + '" y2="' + gy + '" stroke="#EEE" stroke-width="1"/>' +
          '<text x="292" y="' + (gy + 3) + '" font-size="10" fill="#999" text-anchor="start">' + gv + '</text>';
      }

      var points = stats.map(function (s, i) { return x(i) + ',' + y(s.count); }).join(' ');
      var dots = stats.map(function (s, i) {
        return '<circle cx="' + x(i) + '" cy="' + y(s.count) + '" r="4.5" fill="#C9A66B" stroke="#FFF" stroke-width="1.5">' +
          '<title>' + esc(s.month) + ' ' + s.year + ': Экскурсий: ' + s.count + '</title></circle>';
      }).join('');
      var labels = stats.map(function (s, i) {
        return '<text x="' + x(i) + '" y="' + (H + 16) + '" text-anchor="middle" font-size="11" fill="#777">' + esc(s.month) + '</text>';
      }).join('');

      container.querySelector('#tour-stats').innerHTML =
        '<svg viewBox="0 0 ' + W + ' ' + (H + 22) + '" class="line-chart" role="img" aria-label="Выполненные экскурсии по месяцам">' +
        grid +
        '<polyline points="' + points + '" fill="none" stroke="#C9A66B" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>' +
        dots + labels + '</svg>';
    }

    renderRoutes();
    renderMap();
    renderPopularity();
    renderTourStats();
  }

  global.Views = global.Views || {};
  global.Views.reports = { render: render };
})(typeof window !== 'undefined' ? window : globalThis);

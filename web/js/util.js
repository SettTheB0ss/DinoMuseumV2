/* DinoMuseum web — общие утилиты (работает и в браузере, и в Node для сервера). */
(function (global) {
  'use strict';

  function pad2(n) { return String(n).padStart(2, '0'); }

  /** Date -> 'yyyy-mm-dd' в локальной таймзоне (без сдвига из-за UTC). */
  function toISODate(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  /** 'yyyy-mm-dd...' -> локальный Date в полночь. */
  function parseISODate(s) {
    if (!s) return null;
    var p = String(s).slice(0, 10).split('-');
    if (p.length !== 3) return null;
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  function addDays(d, n) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() + n);
    return x;
  }

  /** Понедельник недели, к которой относится дата (порт GetMonday из WPF). */
  function mondayOf(d) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var diff = (x.getDay() + 6) % 7; // Mon=0 ... Sun=6
    x.setDate(x.getDate() - diff);
    return x;
  }

  function sameDay(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  /** 'yyyy-mm-dd' -> 'dd.mm' */
  function fmtDM(iso) {
    var d = parseISODate(iso);
    if (!d) return '';
    return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1);
  }

  /** 'yyyy-mm-dd' -> 'dd.mm.yyyy' */
  function fmtFull(iso) {
    var d = parseISODate(iso);
    if (!d) return '';
    return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '.' + d.getFullYear();
  }

  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** Порт FullNameToShortConverter: 'Иванова Мария Александровна' -> 'Иванова М.А.' */
  function shortName(full) {
    if (!full) return '';
    var parts = String(full).split(' ').filter(Boolean);
    if (parts.length >= 3) return parts[0] + ' ' + parts[1][0] + '.' + parts[2][0] + '.';
    if (parts.length === 2) return parts[0] + ' ' + parts[1][0] + '.';
    return full;
  }

  var DAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  var MONTH_GEN = ['Января', 'Февраля', 'Марта', 'Апреля', 'Мая', 'Июня', 'Июля', 'Августа', 'Сентября', 'Октября', 'Ноября', 'Декабря'];
  var MONTH_SHORT = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
  var WEEKDAY_FULL = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];

  function todayISO() { return toISODate(new Date()); }

  var api = {
    pad2: pad2,
    toISODate: toISODate,
    parseISODate: parseISODate,
    addDays: addDays,
    mondayOf: mondayOf,
    sameDay: sameDay,
    fmtDM: fmtDM,
    fmtFull: fmtFull,
    esc: esc,
    shortName: shortName,
    DAYS_SHORT: DAYS_SHORT,
    MONTH_GEN: MONTH_GEN,
    MONTH_SHORT: MONTH_SHORT,
    WEEKDAY_FULL: WEEKDAY_FULL,
    todayISO: todayISO
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.Util = api;
})(typeof window !== 'undefined' ? window : globalThis);

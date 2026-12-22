/* DinoMuseum web — слой данных.
 *
 * Два режима (автоматически):
 *  1) API-режим — рядом работает web/server.js: данные хранятся на сервере
 *     в web/data.json и доступны всем посетителям.
 *  2) Статический режим — открыт как статический сайт (например, GitHub Pages)
 *     или просто файл: данные хранятся в localStorage браузера.
 */
(function (global) {
  'use strict';

  var LS_KEY = 'dinomuseum-v2-state';
  var mode = 'local'; // 'api' | 'local'
  var state = null;
  var initPromise = null;

  function nextId(coll) {
    var max = 0;
    (coll || []).forEach(function (x) { if (x.id > max) max = x.id; });
    return max + 1;
  }

  function fetchJson(url, options) {
    if (typeof fetch !== 'function') return Promise.reject(new Error('fetch не поддерживается'));
    var opts = options || {};
    var controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = null;
    if (controller) {
      timer = setTimeout(function () { controller.abort(); }, 2500);
      opts.signal = controller.signal;
    }
    return fetch(url, opts).then(function (res) {
      if (timer) clearTimeout(timer);
      var ct = res.headers && res.headers.get ? (res.headers.get('content-type') || '') : '';
      if (!res.ok || ct.indexOf('application/json') === -1) {
        throw new Error('Недопустимый ответ: ' + res.status);
      }
      return res.json();
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  function loadLocal() {
    try {
      var raw = global.localStorage.getItem(LS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.exhibits)) { state = parsed; return; }
      }
    } catch (e) { /* localStorage может быть недоступен — просто пересеем */ }
    state = global.Seed.buildSeedData();
    saveLocal();
  }

  function saveLocal() {
    try { global.localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* квота/приватный режим */ }
  }

  function refreshFromApi() {
    return fetchJson('api/state').then(function (data) {
      state = data;
      return data;
    });
  }

  function init() {
    if (initPromise) return initPromise;
    initPromise = fetchJson('api/state').then(function (data) {
      state = data;
      mode = 'api';
      return mode;
    }).catch(function () {
      loadLocal();
      mode = 'local';
      return mode;
    });
    return initPromise;
  }

  function jsonOptions(method, body) {
    return {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    };
  }

  function addExhibit(exhibit) {
    if (mode === 'api') {
      return fetchJson('api/exhibits', jsonOptions('POST', exhibit)).then(function (created) {
        state.exhibits.push(created);
        return created;
      });
    }
    exhibit.id = nextId(state.exhibits);
    state.exhibits.push(exhibit);
    saveLocal();
    return Promise.resolve(exhibit);
  }

  function updateExhibit(id, patch) {
    if (mode === 'api') {
      return fetchJson('api/exhibits/' + id, jsonOptions('PATCH', patch)).then(function (updated) {
        var i = state.exhibits.findIndex(function (x) { return x.id === id; });
        if (i >= 0) state.exhibits[i] = updated;
        return updated;
      });
    }
    var ex = state.exhibits.find(function (x) { return x.id === id; });
    if (ex) Object.assign(ex, patch);
    saveLocal();
    return Promise.resolve(ex);
  }

  function deleteExhibit(id) {
    if (mode === 'api') {
      return fetchJson('api/exhibits/' + id, jsonOptions('DELETE')).then(function () {
        state.exhibits = state.exhibits.filter(function (x) { return x.id !== id; });
      });
    }
    state.exhibits = state.exhibits.filter(function (x) { return x.id !== id; });
    saveLocal();
    return Promise.resolve();
  }

  function addTour(tour) {
    if (mode === 'api') {
      return fetchJson('api/tours', jsonOptions('POST', tour)).then(function (created) {
        state.tours.push(created);
        return created;
      });
    }
    tour.id = nextId(state.tours);
    state.tours.push(tour);
    saveLocal();
    return Promise.resolve(tour);
  }

  function deleteTour(id) {
    if (mode === 'api') {
      return fetchJson('api/tours/' + id, jsonOptions('DELETE')).then(function () {
        state.tours = state.tours.filter(function (x) { return x.id !== id; });
      });
    }
    state.tours = state.tours.filter(function (x) { return x.id !== id; });
    saveLocal();
    return Promise.resolve();
  }

  function reset() {
    if (mode === 'api') {
      return fetchJson('api/reset', jsonOptions('POST', {})).then(function (data) {
        state = data;
        return data;
      });
    }
    try { global.localStorage.removeItem(LS_KEY); } catch (e) { /* noop */ }
    state = global.Seed.buildSeedData();
    saveLocal();
    return Promise.resolve(state);
  }

  var api = {
    init: init,
    getState: function () { return state; },
    getMode: function () { return mode; },
    isApi: function () { return mode === 'api'; },
    refreshFromApi: refreshFromApi,
    addExhibit: addExhibit,
    updateExhibit: updateExhibit,
    deleteExhibit: deleteExhibit,
    addTour: addTour,
    deleteTour: deleteTour,
    reset: reset,
    nextId: nextId
  };

  global.Store = api;
})(typeof window !== 'undefined' ? window : globalThis);

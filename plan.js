/* Lecture plan: search that turns the matching lessons green. */
(function () {
  'use strict';

  var byId = function (id) { return document.getElementById(id); };
  var polish = document.documentElement.lang === 'pl';

  var input = byId('plan-search');
  var status = byId('find-status');
  var hits = byId('find-hits');
  var prev = byId('find-prev');
  var next = byId('find-next');
  var hint = status.textContent;
  var found = [];
  var position = -1;

  // Letters without accents, so that "wysokosc" finds "wysokość". The text keeps its length.
  var ACCENTS = { 'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n', 'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z', 'é': 'e', 'è': 'e' };
  function plain(text) {
    return text.toLowerCase().replace(/[^\x00-\x7f]/g, function (c) { return ACCENTS[c] || c; });
  }

  // Other words that people use for the same thing. The key is the start of the typed word.
  var OTHER_WORDS = polish ? {
    popup: ['pop-up', 'okna podreczn', 'oknie podreczn', 'okien podreczn'], webmap: ['web map', 'mapy internetow', 'mapie internetow', 'map internetow'],
    webscen: ['web scene', 'scen internetow', 'sceny internetow'], diagram: ['wykres'], iframe: ['embed', 'osadz'], suwak: ['swipe', 'os czasu'],
    edyt: ['edycj', 'edyt'], wyszukiwark: ['wyszuk'], szukaj: ['wyszuk'], telefon: ['telefon'], mobiln: ['telefon', 'responsywn'], komork: ['telefon', 'komorek'],
    formularz: ['formularz', 'ankiet'], geolokaliz: ['lokalizacj'], pobier: ['pobier', 'pobran', 'eksport'], pobra: ['pobier', 'pobran', 'eksport'],
    dashboard: ['dashboard', 'pulpit'], pulpit: ['pulpit', 'dashboard'], kamer: ['kamer'], wydruk: ['wydruk', 'drukowan'], druk: ['druk'], raport: ['raport']
  } : {
    popup: ['pop-up'], webmap: ['web map'], webscene: ['web scene'], graph: ['chart'], diagram: ['chart'], iframe: ['embed'], slider: ['swipe', 'timeline'],
    mobile: ['phone', 'responsive'], smartphone: ['phone'], download: ['download', 'export'], geolocation: ['location'], form: ['form'], questionnaire: ['survey'], login: ['signing in']
  };
  var ENDINGS = polish
    ? /(?:owanie|owania|ami|ach|ego|emu|ymi|imi|ych|ich|ow|om|em|ie|ia|iu|ej|ym|im|a|e|i|o|u|y)$/
    : /(?:ing|es|s)$/;

  // Every typed word gives a list of texts to look for: the word itself (anywhere)
  // and its stem or other words for it (at the beginning of a word).
  function termsFor(word) {
    var starts = [];
    Object.keys(OTHER_WORDS).forEach(function (key) {
      if (word.indexOf(key) === 0) starts = starts.concat(OTHER_WORDS[key]);
    });
    var stem = word.replace(ENDINGS, '');
    if (stem !== word && stem.length >= 3) starts.push(stem);
    if (!polish && /ies$/.test(word)) starts.push(word.slice(0, -3) + 'y');
    if (!polish && /[^aeiou]y$/.test(word)) starts.push(word.slice(0, -1) + 'ies');
    return { word: word, starts: starts };
  }

  function isLetter(c) { return c !== undefined && /[a-z0-9]/.test(c); }

  function rangesIn(text, term) {
    var ranges = [];
    var at = text.indexOf(term.word);
    for (; at !== -1; at = text.indexOf(term.word, at + 1)) {
      // One or two letters ("3d", "qr") count only at the beginning of a word
      if (term.word.length > 2 || !isLetter(text[at - 1])) ranges.push([at, at + term.word.length]);
    }
    term.starts.forEach(function (start) {
      for (at = text.indexOf(start); at !== -1; at = text.indexOf(start, at + 1)) {
        if (isLetter(text[at - 1])) continue;
        var end = at + start.length;
        while (isLetter(text[end])) end++;
        ranges.push([at, end]);
      }
    });
    return ranges;
  }

  // Everything in a lesson that can be searched and marked
  var lessons = Array.from(document.querySelectorAll('.lesson')).map(function (el) {
    var parts = [];
    el.querySelectorAll('h3, .lesson__original, li').forEach(function (block) {
      block.childNodes.forEach(function (node) {
        var holder = node;
        if (node.nodeType === 3) {
          if (!node.data.trim()) return;
          holder = document.createElement('span');
          holder.textContent = node.data;
          block.replaceChild(holder, node);
        }
        parts.push({ el: holder, text: holder.textContent, plain: plain(holder.textContent), marked: false });
      });
    });
    var task = el.classList.contains('lesson--task');
    return {
      el: el, parts: parts, task: task, chapter: el.closest('.chapter').id,
      name: el.querySelector('.lesson__no').textContent + '. ' + el.querySelector('h3 > span:not(.lesson__kind)').textContent.trim()
    };
  });

  function mark(part, ranges) {
    if (!ranges.length) {
      if (part.marked) part.el.textContent = part.text;
      part.marked = false;
      return;
    }
    // Join the ranges that overlap, so that a word gets one mark
    var joined = [];
    ranges.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (r) {
      var last = joined[joined.length - 1];
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
      else joined.push(r);
    });
    var at = 0;
    part.el.textContent = '';
    joined.forEach(function (r) {
      var m = document.createElement('mark');
      m.textContent = part.text.slice(r[0], r[1]);
      part.el.append(part.text.slice(at, r[0]), m);
      at = r[1];
    });
    part.el.append(part.text.slice(at));
    part.marked = true;
  }

  function countText(lectures, tasks) {
    var text = [];
    if (polish) {
      if (lectures) text.push(lectures + (lectures === 1 ? ' lekcji' : ' lekcjach'));
      if (tasks) text.push(tasks + (tasks === 1 ? ' zadaniu' : ' zadaniach'));
      return 'Znaleziono w ' + text.join(' i ') + ':';
    }
    if (lectures) text.push(lectures + (lectures === 1 ? ' lecture' : ' lectures'));
    if (tasks) text.push(tasks + (tasks === 1 ? ' assignment' : ' assignments'));
    return 'Found in ' + text.join(' and ') + ':';
  }

  function search() {
    var typed = input.value.trim();
    var words = plain(typed).split(/[\s,;]+/).filter(Boolean);
    var active = words.join('').length > 1;
    var terms = active ? words.map(termsFor) : [];
    var perChapter = {};
    found = [];
    position = -1;

    lessons.forEach(function (lesson) {
      var ranges = lesson.parts.map(function (part) {
        return terms.map(function (term) { return rangesIn(part.plain, term); });
      });
      // A lesson matches when it contains every typed word
      var ok = active && terms.every(function (term, t) {
        return ranges.some(function (part) { return part[t].length; });
      });
      lesson.parts.forEach(function (part, p) { mark(part, ok ? [].concat.apply([], ranges[p]) : []); });
      lesson.el.classList.toggle('is-found', ok);
      lesson.el.classList.remove('is-current');
      if (ok) {
        found.push(lesson);
        perChapter[lesson.chapter] = (perChapter[lesson.chapter] || 0) + 1;
      }
    });

    document.body.classList.toggle('is-searching', found.length > 0);
    document.querySelectorAll('.chapters a').forEach(function (a) {
      var n = perChapter[a.hash.slice(1)];
      a.nextElementSibling.textContent = n || '';
      a.nextElementSibling.hidden = !n;
    });
    prev.disabled = next.disabled = !found.length;

    hits.textContent = '';
    status.classList.toggle('is-empty', active && !found.length);
    if (!active) {
      status.textContent = hint;
    } else if (!found.length) {
      status.textContent = polish
        ? 'Nie ma lekcji ze słowem „' + typed + '”. Spróbuj krótszego słowa albo angielskiej nazwy widżetu.'
        : 'No lesson covers “' + typed + '”. Try a shorter word or the name of a widget.';
    } else {
      var tasks = found.filter(function (l) { return l.task; }).length;
      status.textContent = countText(found.length - tasks, tasks);
      found.forEach(function (lesson, i) {
        var a = document.createElement('a');
        a.href = '#' + lesson.el.id;
        a.textContent = lesson.name;
        a.addEventListener('click', function (e) { e.preventDefault(); go(i); });
        hits.append(a);
      });
      hits.scrollLeft = 0;
    }

    var url = new URL(location.href);
    if (active) url.searchParams.set('q', typed); else url.searchParams.delete('q');
    history.replaceState(null, '', url);
  }

  function go(index) {
    if (!found.length) return;
    position = (index + found.length) % found.length;
    found.forEach(function (lesson, i) { lesson.el.classList.toggle('is-current', i === position); });
    found[position].el.scrollIntoView({ block: 'start' });
    var link = hits.children[position];
    Array.from(hits.children).forEach(function (a) { a.removeAttribute('aria-current'); });
    link.setAttribute('aria-current', 'true');
    hits.scrollLeft = link.offsetLeft - hits.offsetLeft - 12;
  }

  input.addEventListener('input', search);
  next.addEventListener('click', function (e) { e.preventDefault(); go(position + 1); });
  prev.addEventListener('click', function () { go(position === -1 ? -1 : position - 1); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); go(e.shiftKey ? position - 1 : position + 1); }
  });
  byId('finder').addEventListener('submit', function (e) { e.preventDefault(); });

  // A link such as lecture-plan.html?q=filter opens the page at the first match
  var q = new URLSearchParams(location.search).get('q');
  if (q) {
    var visit = performance.getEntriesByType('navigation')[0];
    input.value = q;
    search();
    if (!visit || visit.type === 'navigate') go(0);
  }

  // On a phone, the list of chapters closes after a choice
  var chapters = document.querySelector('.chapters');
  chapters.addEventListener('click', function (e) {
    if (e.target.closest('a') && innerWidth <= 960) chapters.open = false;
  });

  var toggle = byId('nav-toggle');
  toggle.addEventListener('click', function () {
    toggle.setAttribute('aria-expanded', byId('site-nav').classList.toggle('open'));
  });
})();

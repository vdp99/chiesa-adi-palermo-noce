/* Archivio culti
   - Audio: MP3 su Internet Archive, un elemento per anno (identificativo adipalermonoce-culti-AAAA),
     file chiamati "AAAA-MM-GG Titolo.mp3".
   - Video: elenco in data/video-culti.json (video YouTube dei culti, dal vecchio sito).
   Audio e video dello stesso giorno compaiono nella stessa scheda. */
(function () {
  const PREFIX = 'adipalermonoce-culti-';
  const YEARS = [];
  for (let y = Math.max(2026, new Date().getFullYear()); y >= 2009; y--) YEARS.push(y);
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

  const yearsEl = document.getElementById('archYears');
  const listEl = document.getElementById('archList');
  const searchEl = document.getElementById('archSearch');
  const audioCache = {};
  let videos = null;
  let current = null;

  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function label(key) {
    const m = key.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? (+m[3]) + ' ' + MESI[+m[2] - 1] + ' ' + m[1] : '';
  }

  function parseAudio(id, files) {
    return files
      .filter(f => /\.(mp3|m4a|mp4)$/i.test(f.name) && f.source === 'original')
      .map(f => {
        const base = f.name.replace(/\.(mp3|m4a|mp4)$/i, '').split('/').pop();
        const m = base.match(/^(\d{4}-\d{2}-\d{2})\s*(.*)$/);
        return {
          day: m ? m[1] : base,
          title: (m ? m[2] : base) || 'Culto',
          url: 'https://archive.org/download/' + id + '/' + f.name.split('/').map(encodeURIComponent).join('/'),
          key: base
        };
      });
  }

  async function loadAudio(year) {
    if (audioCache[year] !== undefined) return audioCache[year];
    try {
      const r = await fetch('https://archive.org/metadata/' + PREFIX + year);
      const j = await r.json();
      audioCache[year] = j && j.files ? parseAudio(PREFIX + year, j.files) : [];
    } catch (e) { audioCache[year] = null; }
    return audioCache[year];
  }

  async function loadVideos() {
    if (videos) return videos;
    try { videos = await (await fetch('/data/video-culti.json')).json(); } catch (e) { videos = []; }
    return videos;
  }

  // unisce audio e video dello stesso giorno
  function merge(year) {
    const byDay = {};
    (audioCache[year] || []).forEach(a => {
      const k = a.key; // più file nello stesso giorno (parte 1, parte 2) restano separati
      byDay[k] = { day: a.day, title: a.title, audio: a.url, sort: a.key };
    });
    (videos || []).filter(v => v.d.startsWith(String(year))).forEach(v => {
      const same = Object.values(byDay).find(x => x.day === v.d && !x.video);
      if (same) { same.video = v.y; if (!same.title && v.t) same.title = v.t; }
      else byDay['v' + v.d + v.y] = { day: v.d, title: v.t || 'Culto', video: v.y, sort: v.d + ' ' + v.t };
    });
    return Object.values(byDay).sort((a, b) => (b.sort > a.sort ? 1 : b.sort < a.sort ? -1 : 0));
  }

  function card(i) {
    const parts = [];
    if (i.audio) parts.push('<audio controls preload="none" src="' + i.audio + '"></audio>');
    if (i.video) parts.push(
      '<button type="button" class="arch-video" data-yt="' + esc(i.video) + '" aria-label="Guarda il video: ' + esc(i.title) + '">' +
        '<img src="https://i.ytimg.com/vi/' + esc(i.video) + '/mqdefault.jpg" alt="" loading="lazy" />' +
        '<span class="arch-play" aria-hidden="true"></span><span class="arch-video-label">Guarda il video</span>' +
      '</button>');
    return '<article class="arch-item' + (i.video ? ' has-video' : '') + '">' +
      '<div class="arch-meta"><span class="arch-date">' + esc(label(i.day)) + '</span><h3>' + esc(i.title) + '</h3></div>' +
      '<div class="arch-media">' + parts.join('') + '</div>' +
    '</article>';
  }

  function render() {
    if (audioCache[current] === null && !(videos || []).some(v => v.d.startsWith(String(current)))) {
      listEl.innerHTML = '<p class="arch-msg">Impossibile caricare l\'archivio in questo momento. Riprova più tardi.</p>'; return;
    }
    const items = merge(current);
    if (!items.length) { listEl.innerHTML = '<p class="arch-msg">Le registrazioni del ' + current + ' saranno disponibili a breve.</p>'; return; }
    const q = searchEl.value.trim().toLowerCase();
    const shown = items.filter(i => !q || i.title.toLowerCase().includes(q));
    if (!shown.length) { listEl.innerHTML = '<p class="arch-msg">Nessun culto trovato con queste parole.</p>'; return; }
    listEl.innerHTML = shown.map(card).join('');
  }

  async function select(year) {
    current = year;
    yearsEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.year == year));
    listEl.innerHTML = '<p class="arch-msg">Caricamento...</p>';
    await Promise.all([loadAudio(year), loadVideos()]);
    if (current === year) render();
  }

  YEARS.forEach(y => {
    const b = document.createElement('button');
    b.type = 'button'; b.role = 'tab'; b.textContent = y; b.dataset.year = y;
    b.addEventListener('click', () => select(y));
    yearsEl.appendChild(b);
  });

  // il video YouTube si carica solo quando si clicca (pagina più leggera, niente cookie prima del clic)
  listEl.addEventListener('click', e => {
    const btn = e.target.closest('.arch-video');
    if (!btn) return;
    const wrap = document.createElement('div');
    wrap.className = 'arch-video-frame';
    wrap.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(btn.dataset.yt) +
      '?autoplay=1&rel=0" title="Video del culto" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    btn.replaceWith(wrap);
  });
  // pausa gli altri audio quando ne parte uno
  listEl.addEventListener('play', e => {
    listEl.querySelectorAll('audio').forEach(a => { if (a !== e.target) a.pause(); });
  }, true);
  searchEl.addEventListener('input', render);

  // apre l'anno indicato nell'indirizzo (es. archivio-culti.html#2015), arrivando dai vecchi link
  const fromHash = parseInt(location.hash.slice(1), 10);
  select(YEARS.includes(fromHash) ? fromHash : YEARS[0]);
  window.addEventListener('hashchange', () => { const y = parseInt(location.hash.slice(1), 10); if (YEARS.includes(y)) select(y); });
})();

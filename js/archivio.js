/* Archivio culti: legge gli MP3 caricati su Internet Archive, un elemento per anno
   (identificativo adipalermonoce-culti-AAAA). I nomi dei file sono "AAAA-MM-GG Titolo.mp3". */
(function () {
  const PREFIX = 'adipalermonoce-culti-';
  const YEARS = [];
  for (let y = 2024; y >= 2009; y--) YEARS.push(y);
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

  const yearsEl = document.getElementById('archYears');
  const listEl = document.getElementById('archList');
  const searchEl = document.getElementById('archSearch');
  const cache = {};
  let current = null;

  function esc(s) { return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  function parse(id, files) {
    return files
      .filter(f => /\.mp3$/i.test(f.name) && f.source === 'original')
      .map(f => {
        const base = f.name.replace(/\.mp3$/i, '').split('/').pop();
        const m = base.match(/^(\d{4})-(\d{2})-(\d{2})\s*(.*)$/);
        const date = m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
        return {
          title: (m ? m[4] : base) || 'Culto',
          date,
          label: date ? date.getDate() + ' ' + MESI[date.getMonth()] + ' ' + date.getFullYear() : '',
          url: 'https://archive.org/download/' + id + '/' + f.name.split('/').map(encodeURIComponent).join('/'),
          key: base
        };
      })
      .sort((a, b) => (b.key > a.key ? 1 : -1));
  }

  async function load(year) {
    if (cache[year] !== undefined) return cache[year];
    const id = PREFIX + year;
    try {
      const r = await fetch('https://archive.org/metadata/' + id);
      const j = await r.json();
      cache[year] = j && j.files ? parse(id, j.files) : [];
    } catch (e) { cache[year] = null; }
    return cache[year];
  }

  function render() {
    const items = cache[current];
    if (items === null) { listEl.innerHTML = '<p class="arch-msg">Impossibile caricare l\'archivio in questo momento. Riprova più tardi.</p>'; return; }
    if (!items || !items.length) { listEl.innerHTML = '<p class="arch-msg">Le registrazioni del ' + current + ' saranno disponibili a breve.</p>'; return; }
    const q = searchEl.value.trim().toLowerCase();
    const shown = items.filter(i => !q || i.title.toLowerCase().includes(q));
    if (!shown.length) { listEl.innerHTML = '<p class="arch-msg">Nessun culto trovato con queste parole.</p>'; return; }
    listEl.innerHTML = shown.map(i =>
      '<article class="arch-item">' +
        '<div class="arch-meta"><span class="arch-date">' + esc(i.label) + '</span><h3>' + esc(i.title) + '</h3></div>' +
        '<audio controls preload="none" src="' + i.url + '"></audio>' +
      '</article>').join('');
  }

  async function select(year) {
    current = year;
    yearsEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.year == year));
    listEl.innerHTML = '<p class="arch-msg">Caricamento...</p>';
    await load(year);
    if (current === year) render();
  }

  YEARS.forEach(y => {
    const b = document.createElement('button');
    b.type = 'button'; b.role = 'tab'; b.textContent = y; b.dataset.year = y;
    b.addEventListener('click', () => select(y));
    yearsEl.appendChild(b);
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

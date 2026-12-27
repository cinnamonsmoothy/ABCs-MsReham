(() => {
  const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
  const key = document.body.dataset.letter;
  const lesson = window.ALPHABET[key];
  const index = letters.indexOf(key);
  const nav = document.querySelector('#alphabet');
  letters.forEach(letter => {
    const link = document.createElement('a');
    link.href = `${letter}.html`;
    link.textContent = letter.toUpperCase();
    link.setAttribute('aria-label', `Letter ${letter.toUpperCase()}`);
    if (letter === key) link.setAttribute('aria-current', 'page');
    nav.append(link);
    document.querySelector(".mobile-alphabet").append(link.cloneNode(true));
  });
  const menu = document.querySelector('#letter-menu');
  const toggle = document.querySelector('.menu-toggle');
  toggle.addEventListener('click', () => {
    menu.showModal();
    document.body.classList.add('menu-open');
    menu.querySelector('[aria-current="page"]').focus();
  });
  document.querySelector('.menu-close').addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => {
    document.body.classList.remove('menu-open');
    toggle.focus();
  });
  window.matchMedia('(min-width: 761px)').addEventListener('change', event => {
    if (event.matches && menu.open) menu.close();
  });
  const audioArea = document.querySelector('#audio-area');
  const repeat = document.querySelector('#repeat');
  const audio = new Audio();
  audio.preload = 'metadata';
  let currentWord = null;
  let isAll = true;
  let selectedSource = '';
  const buttons = new Map();
  const hotspots = new Map();
  const player = document.createElement('div');
  player.className = 'audio-player';
  player.innerHTML = `<div class="player-top"><button type="button" class="player-play" aria-label="Play all words"><span class="play-icon" aria-hidden="true"></span></button><div class="player-info"><span class="player-label">All words</span><button type="button" class="play-all"><span class="all-play-icon" aria-hidden="true"></span><span>Play all words</span></button></div><span class="player-time">0:00 / 0:00</span></div><input class="player-seek" type="range" min="0" max="1000" value="0" aria-label="Playback position"><p class="audio-error" hidden>Audio unavailable. Please try again.</p>`;
  audioArea.append(player);
  const play = player.querySelector('.player-play');
  const seek = player.querySelector('.player-seek');
  const title = player.querySelector('.player-label');
  const all = player.querySelector('.play-all');
  const time = player.querySelector('.player-time');
  const error = player.querySelector('.audio-error');
  function format(seconds) {
    if (!Number.isFinite(seconds)) return '0:00';
    return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  }
  function highlight(id) {
    buttons.forEach((button, wordId) => {
      button.classList.toggle('is-playing', wordId === id);
      button.setAttribute('aria-pressed', String(wordId === id));
    });
    hotspots.forEach((button, wordId) => button.classList.toggle('is-playing', wordId === id));
  }
  async function start(word = null) {
    const source = word ? `assets/audio/${key}/${word.id}.mp3?v=${word.version || ""}` : `assets/audio/${key}.mp3?v=${lesson.version || ""}`;
    if (word && currentWord === word.id && !audio.paused) { audio.pause(); return; }
    audio.pause();
    isAll = !word;
    currentWord = word ? word.id : null;
    title.textContent = word ? word.english : 'All words';
    all.disabled = !lesson.audio;
    audio.loop = repeat.checked;
    error.hidden = true;
    if (selectedSource !== source) { audio.src = source; selectedSource = source; }
    audio.currentTime = 0;
    try { await audio.play(); } catch (failure) { if (failure.name !== 'AbortError') error.hidden = false; }
  }
  play.addEventListener('click', async () => {
    if (!selectedSource) { await start(); return; }
    if (!audio.paused) audio.pause();
    else { try { await audio.play(); } catch (failure) { if (failure.name !== 'AbortError') error.hidden = false; } }
  });
  all.addEventListener('click', () => start());
  repeat.addEventListener('change', () => { audio.loop = repeat.checked; });
  seek.addEventListener('input', () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = Number(seek.value) / 1000 * audio.duration;
  });
  function update() {
    const playing = !audio.paused && !audio.ended;
    play.classList.toggle('playing', playing);
    play.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} ${isAll ? 'all words' : title.textContent}`);
    time.textContent = `${format(audio.currentTime)} / ${format(audio.duration)}`;
    const fraction = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.currentTime / audio.duration : 0;
    seek.value = Math.round(fraction * 1000);
    seek.style.setProperty('--progress', `${fraction * 100}%`);
    const segment = isAll ? (lesson.segments || []).find(segment => audio.currentTime >= segment.start && audio.currentTime < segment.end) : null;
    highlight(playing ? (isAll ? segment?.id : currentWord) : null);
  }
  ['play', 'pause', 'ended', 'timeupdate', 'loadedmetadata', 'durationchange'].forEach(event => audio.addEventListener(event, update));
  audio.addEventListener('error', () => { error.hidden = false; });
  if (lesson.audio) {
    audio.src = `assets/audio/${key}.mp3?v=${lesson.version || ""}`;
    selectedSource = `assets/audio/${key}.mp3?v=${lesson.version || ""}`;
  } else {
    all.disabled = true;
    play.disabled = true;
    seek.disabled = true;
    repeat.disabled = true;
    title.textContent = 'Recording coming soon';
  }
  const list = document.querySelector('#words');
  const layer = document.querySelector('.picture-hotspots');
  lesson.words.forEach(word => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'word-play';
    button.disabled = !word.clip;
    button.setAttribute('aria-label', `Play ${word.english} in English and Arabic`);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => start(word));
    const icon = document.createElement('span');
    icon.className = 'word-play-icon';
    icon.setAttribute('aria-hidden', 'true');
    const english = document.createElement('span');
    english.className = 'english';
    english.textContent = word.english.replace(/\s*-\s*/g, '-');
    const arabic = document.createElement('span');
    arabic.className = 'arabic';
    arabic.lang = word.arabic ? 'ar' : 'en';
    arabic.dir = word.arabic ? 'rtl' : 'ltr';
    arabic.textContent = word.arabic || 'Translation coming soon';
    if (!word.arabic) arabic.classList.add('untranslated');
    button.append(icon, english, arabic);
    item.append(button);
    list.append(item);
    buttons.set(word.id, button);
    if (word.box && word.clip) {
      const hotspot = document.createElement('button');
      hotspot.type = 'button';
      hotspot.className = 'picture-word';
      hotspot.setAttribute('aria-label', `Play picture: ${word.english}`);
      hotspot.title = `Play ${word.english}`;
      const [x, y, width, height] = word.box;
      Object.assign(hotspot.style, {left: `${x * 100}%`, top: `${y * 100}%`, width: `${width * 100}%`, height: `${height * 100}%`});
      hotspot.addEventListener('click', () => start(word));
      layer.append(hotspot);
      hotspots.set(word.id, hotspot);
    }
  });
  const sheet = document.querySelector('#sheet');
  function positionHotspots() {
    if (!sheet.naturalWidth) return;
    const bounds = sheet.getBoundingClientRect();
    const parent = document.querySelector('.picture-card').getBoundingClientRect();
    const scale = Math.min(bounds.width / sheet.naturalWidth, bounds.height / sheet.naturalHeight);
    const width = sheet.naturalWidth * scale;
    const height = sheet.naturalHeight * scale;
    Object.assign(layer.style, {width: `${width}px`, height: `${height}px`, left: `${bounds.left - parent.left + (bounds.width - width) / 2}px`, top: `${bounds.top - parent.top}px`});
  }
  sheet.addEventListener('load', positionHotspots);
  new ResizeObserver(positionHotspots).observe(sheet);
  positionHotspots();
  if (!lesson.words.length) document.querySelector('.word-card').hidden = true;
  window.addEventListener('pagehide', () => audio.pause());
  const previous = document.querySelector('#previous');
  const next = document.querySelector('#next');
  function setLink(link, target, label) {
    if (target) { link.href = `${target}.html`; link.textContent = label; }
    else { link.textContent = label; link.setAttribute('aria-disabled', 'true'); }
  }
  setLink(previous, letters[index - 1], index ? `← Letter ${letters[index - 1].toUpperCase()}` : 'You’re at A');
  setLink(next, letters[index + 1], index < 25 ? `Letter ${letters[index + 1].toUpperCase()} →` : 'You’ve reached Z!');
  document.querySelector('#page-position').textContent = `${index + 1} / 26`;
})();

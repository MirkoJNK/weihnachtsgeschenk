(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const stage = byId('stage');
  const opening = stage.querySelector('.opening');
  const gift = byId('gift'), open = byId('open');
  const cinema = byId('cinema'), star = byId('star'), screen = byId('screen');
  const video = byId('film'), still = byId('still'), caption = byId('caption');
  const play = byId('film-start'), leave = byId('leave');
  const after = byId('after'), envelope = byId('envelope');
  const ending = byId('ending'), secondary = byId('secondary'), replay = byId('replay');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let timer, flight, session = 0, failed = false, started = false, seekEnd = false;
  const is = name => stage.dataset.state === name;
  const state = name => { clearTimeout(timer); stage.dataset.state = name; };
  const focus = el => el.focus({preventScroll:true});
  const later = (ms, task) => {
    if (reduced.matches) task();
    else timer = setTimeout(task, ms);
  };

  function showLetter() {
    state('letter');
    opening.hidden = cinema.hidden = after.hidden = true;
    secondary.hidden = ending.hidden = false;
    replay.hidden = failed;
    window.scrollTo(0, 0);
    focus(byId('salute'));
  }

  function unavailable() {
    if (is('closed') || is('letter') || is('after') || is('returning')) return;
    failed = true;
    video.pause();
    video.controls = false;
    video.hidden = true;
    if (!is('opening')) showLetter();
  }
  video.addEventListener('error', () => {
    if (video.error && video.hasAttribute('src')) unavailable();
  });

  function ready() {
    flight?.cancel();
    opening.hidden = true;
    if (failed) return showLetter();
    state('ready');
    caption.hidden = leave.hidden = false;
    focus(play);
  }

  function unwrap() {
    if (!is('closed')) return;
    ++session;
    window.scrollTo(0, 0);
    gift.disabled = open.disabled = true;
    cinema.hidden = still.hidden = false;
    state('opening');
    if (window.WEIHNACHTSFILM) video.src = window.WEIHNACHTSFILM;
    else failed = true;
    if (reduced.matches) return ready();

    // Travel from the box opening to the star in frame 139. Both layers
    // share one 9:16 rectangle, so their final registration survives resizing.
    const box = gift.querySelector('.gift').getBoundingClientRect();
    const frame = screen.getBoundingClientRect();
    const x = box.x + box.width * .49 - frame.x - frame.width * 364 / 720;
    const y = box.y + box.height * .40 - frame.y - frame.height * 730 / 1280;
    const start = 'translate(' + x + 'px,' + y + 'px)';
    flight = star.animate?.([
      {opacity:0, transform:start + ' scale(.14) rotate(-13deg)',offset:0},
      {opacity:1, transform:start + ' translateY(-12px) scale(.43) rotate(-8deg)',offset:.17,easing:'cubic-bezier(.24,.62,.24,1)'},
      {opacity:1, transform:'none',offset:.56},
      {opacity:1, transform:'none',offset:.72},
      {opacity:0, transform:'none',offset:1}
    ], {duration:1880, delay:1430, fill:'both'});
    later(3350, ready);
  }

  function startFilm() {
    if (!(is('ready') || is('after') || is('letter')) || failed) return;
    const token = session;
    state('playing');
    started = seekEnd = false;
    after.hidden = ending.hidden = secondary.hidden = still.hidden = true;
    cinema.hidden = video.hidden = leave.hidden = false;
    video.controls = true;
    if (video.readyState && video.currentTime !== 0) video.currentTime = 0;
    window.scrollTo(0, 0);
    focus(video);
    // Keep play() in the original click or key event on mobile.
    video.play().catch(error => {
      if (token !== session || !is('playing') || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') {
        state('ready');
        video.controls = false;
        video.hidden = true;
        still.hidden = caption.hidden = false;
        focus(play);
      } else unavailable();
    });
  }

  video.addEventListener('playing', () => {
    if (!is('playing')) { video.pause(); return; }
    started = true;
  });
  video.addEventListener('seeking', () => { seekEnd = true; });
  video.addEventListener('seeked', () => {
    seekEnd = video.currentTime >= video.duration - .01;
  });

  video.addEventListener('ended', () => {
    if (!is('playing') || !started || video.seeking || seekEnd || !video.ended) return;
    started = false;
    video.controls = false;
    if (document.fullscreenElement === video) document.exitFullscreen?.().catch(() => {});
    if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen?.();
    state('returning');
    leave.disabled = true;
    after.hidden = secondary.hidden = false;
    secondary.inert = true;
    envelope.disabled = true;
    later(1540, showEnvelope);
  });

  function showEnvelope() {
    state('after');
    cinema.hidden = video.hidden = true;
    leave.disabled = envelope.disabled = secondary.inert = false;
    focus(envelope);
  }

  function reset() {
    ++session;
    state('closed');
    flight?.cancel();
    started = seekEnd = failed = false;
    video.pause();
    video.controls = false;
    video.removeAttribute('src');
    video.load();
    video.muted = false;
    video.playbackRate = 1;
    cinema.hidden = video.hidden = caption.hidden = leave.hidden = true;
    after.hidden = ending.hidden = secondary.hidden = true;
    envelope.disabled = true;
    gift.disabled = open.disabled = leave.disabled = false;
    replay.hidden = opening.hidden = secondary.inert = false;
    still.hidden = false;
    window.scrollTo(0, 0);
    focus(open);
  }

  gift.addEventListener('click', unwrap);
  open.addEventListener('click', unwrap);
  play.addEventListener('click', startFilm);
  replay.addEventListener('click', startFilm);
  leave.addEventListener('click', reset);
  byId('back').addEventListener('click', reset);
  envelope.addEventListener('click', () => {
    if (!is('after')) return;
    state('unsealing');
    envelope.disabled = true;
    later(855, showLetter);
  });
  reduced.addEventListener?.('change', () => {
    if (!reduced.matches) return;
    if (is('opening')) ready();
    else if (is('returning')) showEnvelope();
    else if (is('unsealing')) showLetter();
  });
})();

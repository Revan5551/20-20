/* Background sound. Plays audio/rhubarb.mp3 if you add that file; otherwise an original
   generated drone. Silent while the gate (locked state) is up. gate.js calls ArgAudio.open()
   the moment the gate is passed, inside the user's submit gesture, so music starts instantly.
   (If the page is reloaded with the session already unlocked, autoplay is attempted and, if the
   browser blocks it, sound starts on the first tap/keypress. A player mute is remembered.) */
(function () {
  const btn = document.getElementById('snd'), MUTE = 'arg2020:mute';
  const el = new Audio({ ruin: 'audio/quiet-dusk.mp3', figure: 'audio/gyroscope.mp3' }[window.MODE] || 'audio/rhubarb.mp3');
  el.loop = true; el.volume = .5; el.preload = 'auto';
  let on = false, ctx = null;
  const muted = () => { try { return localStorage.getItem(MUTE) === '1'; } catch (e) { return false; } };

  function drone() {                       // original ambient fallback (Web Audio, no file needed)
    if (ctx) return ctx.resume();
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const g = ctx.createGain(); g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(.07, ctx.currentTime + 4); g.connect(ctx.destination);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = { ruin: 260, figure: 200 }[window.MODE] || 420; f.connect(g);
    ({ ruin: [49, 49.3, 73.4], figure: [41, 43.2, 61.7, 92.4] }[window.MODE] || [55, 55.4, 82.5, 110.7]).forEach(hz => {
      const o = ctx.createOscillator(); o.type = hz > 100 ? 'triangle' : 'sine';
      o.frequency.value = hz; o.connect(f); o.start();
    });
    const l = ctx.createOscillator(), lg = ctx.createGain();
    l.frequency.value = .08; lg.gain.value = 160; l.connect(lg); lg.connect(f.frequency); l.start();
  }
  function start() {
    on = true; paint();
    if (el.error) drone(); else el.play().catch(drone);
  }
  function stop() { on = false; paint(); el.pause(); if (ctx) ctx.suspend(); }
  function paint() { btn.textContent = on ? 'sound on' : 'sound off'; btn.setAttribute('aria-pressed', on); }

  el.addEventListener('error', () => { if (on) drone(); });
  btn.onclick = e => {
    e.stopPropagation();
    if (on) { try { localStorage.setItem(MUTE, '1'); } catch (x) {} stop(); }
    else { try { localStorage.removeItem(MUTE); } catch (x) {} start(); }
  };
  btn.hidden = true;                       // no sound control while locked
  function open() {                        // called by gate.js when the gate is passed
    btn.hidden = false;
    if (on || muted()) return;
    on = true; paint();
    if (el.error) { drone(); return; }
    const p = el.play();
    if (p && p.catch) p.catch(() => {      // autoplay blocked (page reload): wait for first gesture
      on = false; paint();
      const first = () => { removeEventListener('pointerdown', first); removeEventListener('keydown', first); if (!on && !muted()) start(); };
      addEventListener('pointerdown', first); addEventListener('keydown', first);
    });
  }
  window.ArgAudio = { start, stop, open };
})();

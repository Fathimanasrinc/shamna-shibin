/* ==========================================================================
   SHAMNA & SHIBIN — WEDDING INVITATION SCRIPT (Unais-Abra Style)
   ========================================================================== */
(function () {
  'use strict';

  const WEDDING_START = '2027-01-04T11:00:00+05:30';
  const MAPS_URL = 'https://maps.app.goo.gl/35NKwGqZxHeMotG67';

  const body = document.body;
  const opening = document.getElementById('opening');
  const openBtn = document.getElementById('openBtn');
  const story = document.getElementById('story');
  const bgSong = document.getElementById('bgSong');
  const muteBtn = document.getElementById('muteBtn');
  const mapBtn = document.getElementById('mapBtn');

  if (mapBtn && /^https?:\/\//i.test(MAPS_URL)) {
    mapBtn.href = MAPS_URL;
  }

  /* ---------- background music ---------- */
  function playSong() {
    if (!bgSong) return;
    bgSong.volume = 0.65;
    if (!bgSong.paused) return;
    const p = bgSong.play();
    if (p && p.catch) {
      p.catch(() => {
        const retry = () => {
          document.removeEventListener('pointerdown', retry);
          document.removeEventListener('touchstart', retry);
          document.removeEventListener('keydown', retry);
          if (bgSong.paused) playSong();
        };
        document.addEventListener('pointerdown', retry, { once: true });
        document.addEventListener('touchstart', retry, { once: true, passive: true });
        document.addEventListener('keydown', retry, { once: true });
      });
    }
  }

  if (muteBtn && bgSong) {
    muteBtn.addEventListener('click', () => {
      if (bgSong.paused && !bgSong.muted) {
        playSong();
        return;
      }
      bgSong.muted = !bgSong.muted;
      muteBtn.innerHTML = bgSong.muted ? '&#9835;&#x0338;' : '&#9835;';
      muteBtn.style.opacity = bgSong.muted ? '.55' : '1';
    });
  }

  /* ---------- carved door opening reveal ---------- */
  let opened = false;
  function enterStory() {
    if (opened) return;
    opened = true;

    playSong();
    opening.classList.add('doors-open');
    story.hidden = false;
    body.classList.remove('locked');
    window.scrollTo(0, 0);

    initReveal();
    initTypewriters();
    initLetters();
    requestAnimationFrame(() => requestAnimationFrame(sizeCanvas));

    setTimeout(() => {
      opening.classList.add('opened');
    }, 680);

    setTimeout(() => {
      opening.style.display = 'none';
    }, 1300);
  }

  if (openBtn) {
    openBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      enterStory();
    });
  }
  if (opening) {
    opening.addEventListener('click', enterStory);
  }

  /* ---------- gentle reveal on scroll ---------- */
  function initReveal() {
    const items = document.querySelectorAll('.reveal');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.3 });
    items.forEach((el) => io.observe(el));
  }

  /* ---------- typewriter text ---------- */
  function typeOut(el, speed) {
    if (!el || el.dataset.typed) return;
    el.dataset.typed = '1';
    const full = el.textContent;
    el.textContent = '';
    const cursor = document.createElement('span');
    cursor.className = 'type-cursor';
    let i = 0;
    (function step() {
      if (i <= full.length) {
        el.textContent = full.slice(0, i);
        el.appendChild(cursor);
        i++;
        setTimeout(step, speed || 36);
      } else {
        cursor.remove();
      }
    })();
  }

  function initTypewriters() {
    const items = document.querySelectorAll('.type-text:not([data-trigger="manual"])');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          typeOut(e.target);
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.55 });
    items.forEach((el) => io.observe(el));
  }

  /* ---------- letter-by-letter name reveal ---------- */
  function initLetters() {
    const els = document.querySelectorAll('.letters');
    els.forEach((el) => {
      if (el.dataset.split) return;
      el.dataset.split = '1';
      const text = el.textContent;
      el.textContent = '';
      text.split('').forEach((ch, idx) => {
        const span = document.createElement('span');
        span.className = 'char';
        span.style.transitionDelay = (idx * 35) + 'ms';
        span.textContent = ch === ' ' ? '\u00A0' : ch;
        el.appendChild(span);
      });
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.45 });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- confetti burst on countdown finish ---------- */
  let confettiFired = false;
  function spawnConfetti() {
    const field = document.getElementById('confettiField');
    if (!field || confettiFired) return;
    confettiFired = true;
    const colors = ['#e6cd8f', '#c6a15b', '#efe4cc', '#ffffff'];
    for (let i = 0; i < 50; i++) {
      const p = document.createElement('div');
      p.className = 'confetti-piece';
      const size = 4 + Math.random() * 5;
      p.style.width = size + 'px';
      p.style.height = (size * 1.6) + 'px';
      p.style.left = (Math.random() * 100) + '%';
      p.style.background = colors[Math.floor(Math.random() * colors.length)];
      p.style.animationDuration = (2.2 + Math.random() * 1.6) + 's';
      p.style.animationDelay = (Math.random() * 0.6) + 's';
      p.style.opacity = String(0.7 + Math.random() * 0.3);
      field.appendChild(p);
      setTimeout(() => { if (p.isConnected) p.remove(); }, 4200);
    }
  }

  /* ---------- countdown ---------- */
  function pad(n) { return String(n).padStart(2, '0'); }
  const target = new Date(WEDDING_START).getTime();
  let cdTimer;
  function tickCountdown() {
    const remaining = Math.max(0, target - Date.now());
    let rest = remaining;
    const d = Math.floor(rest / 86400000); rest -= d * 86400000;
    const h = Math.floor(rest / 3600000); rest -= h * 3600000;
    const m = Math.floor(rest / 60000); rest -= m * 60000;
    const sec = Math.floor(rest / 1000);
    const dD = document.getElementById('cdD');
    const dH = document.getElementById('cdH');
    const dM = document.getElementById('cdM');
    const dS = document.getElementById('cdS');
    if (dD) {
      dD.textContent = pad(d);
      dH.textContent = pad(h);
      dM.textContent = pad(m);
      dS.textContent = pad(sec);
    }
    if (remaining <= 0) {
      clearInterval(cdTimer);
      spawnConfetti();
    }
  }
  tickCountdown();
  cdTimer = setInterval(tickCountdown, 1000);

  /* ---------- scratch card ---------- */
  const wrap = document.getElementById('scratchWrap');
  const canvas = document.getElementById('scratchCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let scratchDone = false;

  function sizeCanvas() {
    if (!wrap || !canvas || !ctx || scratchDone) return;
    const r = wrap.getBoundingClientRect();
    if (!r.width || !r.height) return;
    canvas.width = r.width;
    canvas.height = r.height;
    drawGoldLayer();
  }

  function drawGoldLayer() {
    const g = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    g.addColorStop(0, '#e6cd8f');
    g.addColorStop(0.5, '#c6a15b');
    g.addColorStop(1, '#9c7e42');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    for (let i = 0; i < 40; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * canvas.width, Math.random() * canvas.height, Math.random() * 1.6 + 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(58,36,22,.55)';
    ctx.font = '600 13px "EB Garamond", serif';
    ctx.fillText('S C R A T C H', canvas.width / 2, canvas.height / 2);
  }

  window.addEventListener('resize', sizeCanvas);
  sizeCanvas();

  function erase(x, y) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  function getPos(e) {
    const r = canvas.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  }

  function checkProgress() {
    if (scratchDone || !canvas.width || !canvas.height) return;
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let clear = 0;
    const total = data.length / 4;
    for (let i = 3; i < data.length; i += 4 * 17) {
      if (data[i] < 80) clear++;
    }
    const sampled = Math.ceil(total / 17);
    if (clear / sampled > 0.65) {
      scratchDone = true;
      canvas.style.transition = 'opacity .6s ease';
      canvas.style.opacity = '0';
      setTimeout(() => { canvas.style.pointerEvents = 'none'; }, 650);
      typeOut(document.getElementById('scratchText'), 32);
    }
  }

  let scratching = false;
  function start(e) { scratching = true; const p = getPos(e); erase(p.x, p.y); e.preventDefault(); }
  function move(e) { if (!scratching) return; const p = getPos(e); erase(p.x, p.y); checkProgress(); e.preventDefault(); }
  function end() { if (!scratching) return; scratching = false; checkProgress(); }

  if (canvas) {
    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', move, { passive: false });
    canvas.addEventListener('touchend', end);
  }
})();

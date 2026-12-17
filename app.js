/* ==========================================================================
   SHAMNA & SHIBIN — WEDDING INVITATION INTERACTIVE SCRIPT
   Includes:
   - Split Gate Opening & Web Audio Ambient Wedding Music
   - 60fps Scroll-Scrubbed Background Video Canvas Engine (+ optional MP4 scrub)
   - Scroll Reveals, Letter-by-Letter Names & Typewriter Text
   - Live Countdown to 4 January 2027 + Confetti
   - Interactive Gold Foil Scratch Card
   - Session-only Gate State (sessionStorage, no database)
   ========================================================================== */

(function () {
  'use strict';

  // Local MP4 background video (downloaded from Pinterest pin) scrubbed on scroll
  const CUSTOM_BG_VIDEO_SRC = 'assets/bg-video.mp4';
  // Target wedding start: Monday, 4 January 2027, 11:00 AM IST (+05:30)
  const WEDDING_START_ISO = '2027-01-04T11:00:00+05:30';
  const MAPS_URL = 'https://maps.app.goo.gl/35NKwGqZxHeMotG67';
  const SESSION_GATE_KEY = 'shamna_shibin_gate_opened_v1';

  const body = document.body;
  const welcomeGate = document.getElementById('welcomeGate');
  const gateLeft = document.getElementById('gateLeft');
  const gateRight = document.getElementById('gateRight');
  const gateCenterContent = document.getElementById('gateCenterContent');
  const openBtn = document.getElementById('openBtn');
  const mainContent = document.getElementById('mainContent');
  const audioToggle = document.getElementById('audioToggle');
  const scrollProgressBar = document.getElementById('scrollProgressBar');

  let gateOpened = false;

  /* ------------------------------------------------------------------------
     1. AMBIENT WEDDING AUDIO ENGINE (Web Audio API gentle harp/pad chords)
     ------------------------------------------------------------------------ */
  const AmbientMusic = (function () {
    let ctx = null;
    let isPlaying = false;
    let timer = null;
    let masterGain = null;

    // Warm D-major9 / G-major7 peaceful progression frequencies (Hz)
    const chords = [
      [293.66, 369.99, 440.0, 554.37, 659.25], // Dmaj9
      [246.94, 369.99, 440.0, 587.33],         // Bm7
      [196.0, 293.66, 369.99, 493.88],         // Gmaj7
      [220.0, 329.63, 440.0, 554.37]           // Asus4/A
    ];
    let chordIdx = 0;

    function playNote(freq, startTime, duration, volume) {
      if (!ctx || !masterGain) return;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const noteGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, startTime);

      noteGain.gain.setValueAtTime(0.0001, startTime);
      noteGain.gain.exponentialRampToValueAtTime(volume, startTime + 0.12);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      const harmonicGain = ctx.createGain();
      harmonicGain.gain.value = 0.12;

      osc.connect(noteGain);
      osc2.connect(harmonicGain);
      harmonicGain.connect(noteGain);
      noteGain.connect(masterGain);

      osc.start(startTime);
      osc2.start(startTime);
      osc.stop(startTime + duration + 0.05);
      osc2.stop(startTime + duration + 0.05);
    }

    function scheduleChord() {
      if (!isPlaying || !ctx) return;
      const chord = chords[chordIdx % chords.length];
      chordIdx++;
      const now = ctx.currentTime;
      chord.forEach((freq, idx) => {
        playNote(freq, now + idx * 0.22, 3.6, 0.045);
      });
    }

    function start() {
      try {
        if (!ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return false;
          ctx = new AudioCtx();
          masterGain = ctx.createGain();
          masterGain.gain.value = 0.65;
          masterGain.connect(ctx.destination);
        }
        if (ctx.state === 'suspended') {
          ctx.resume();
        }
        if (isPlaying) return true;
        isPlaying = true;
        scheduleChord();
        timer = setInterval(scheduleChord, 3400);
        audioToggle.classList.add('playing');
        return true;
      } catch (err) {
        return false;
      }
    }

    function stop() {
      isPlaying = false;
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      audioToggle.classList.remove('playing');
    }

    function toggle() {
      if (isPlaying) {
        stop();
      } else {
        start();
      }
    }

    return { start, stop, toggle };
  })();

  audioToggle.addEventListener('click', AmbientMusic.toggle);

  /* ------------------------------------------------------------------------
     2. BACKGROUND SCROLL VIDEO ANIMATION ENGINE
        60fps Progressive WebP Frame Sequence with Sub-Frame Crossfade +
        dt-normalized Exponential Scroll Smoothing (fallback: MP4 / Canvas)
     ------------------------------------------------------------------------ */
  function initScrollVideoEngine() {
    const canvas = document.getElementById('bgScrollVideoCanvas');
    const videoEl = document.getElementById('bgScrollVideoEl');
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });

    const FRAME_COUNT = 120;
    const frames = new Array(FRAME_COUNT);
    const frameLoaded = new Array(FRAME_COUNT).fill(false);
    let anyFrameLoaded = false;

    function loadFrame(idx) {
      if (frames[idx]) return;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        frameLoaded[idx] = true;
        anyFrameLoaded = true;
      };
      img.src = `assets/frames/f${String(idx).padStart(3, '0')}.webp`;
      frames[idx] = img;
    }

    // Priority progressive load: frame 0 -> every 4th keyframe -> remaining frames
    loadFrame(0);
    for (let i = 4; i < FRAME_COUNT; i += 4) loadFrame(i);
    setTimeout(() => {
      for (let i = 0; i < FRAME_COUNT; i++) loadFrame(i);
    }, 60);

    // Fallback MP4 only if no WebP frame loads
    if (CUSTOM_BG_VIDEO_SRC && videoEl) {
      videoEl.src = CUSTOM_BG_VIDEO_SRC;
      videoEl.addEventListener('loadeddata', () => {
        if (!anyFrameLoaded) {
          videoEl.classList.add('active');
          videoEl.currentTime = 0;
        }
      });
      videoEl.addEventListener('error', () => {
        videoEl.classList.remove('active');
      });
    }

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    // Particle pool (gold motes, candlelight bokeh, floating rose-gold petals)
    const particles = [];
    const particleCount = 68;
    for (let i = 0; i < particleCount; i++) {
      const isBokeh = i < 16;
      const isPetal = i >= 16 && i < 32;
      particles.push({
        x: Math.random(),
        y: Math.random(),
        z: 0.25 + Math.random() * 0.95,
        radius: isBokeh ? (18 + Math.random() * 44) : isPetal ? (4 + Math.random() * 4.5) : (1 + Math.random() * 2.2),
        speedY: (0.00018 + Math.random() * 0.00038),
        swayAmp: 0.008 + Math.random() * 0.02,
        swayFreq: 1 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
        alpha: isBokeh ? (0.05 + Math.random() * 0.08) : (0.28 + Math.random() * 0.55),
        kind: isBokeh ? 'bokeh' : isPetal ? 'petal' : 'mote',
        rot: Math.random() * Math.PI * 2
      });
    }

    let targetProgress = 0;
    let smoothProgress = 0;
    let prevProgress = 0;
    let scrollVelocity = 0;
    let ambientTime = 0;
    let lastTimestamp = performance.now();
    let lastScrollY = window.scrollY || 0;

    function computeScrollProgress() {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return 0;
      return Math.max(0, Math.min(1, window.scrollY / docHeight));
    }

    function updateProgressBar() {
      const currentY = window.scrollY || 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pageRatio = docHeight > 0 ? Math.max(0, Math.min(1, currentY / docHeight)) : 0;

      if (scrollProgressBar) {
        scrollProgressBar.style.width = (pageRatio * 100).toFixed(2) + '%';
      }

      const dy = currentY - lastScrollY;
      lastScrollY = currentY;

      if (currentY <= 12 || docHeight <= 0) {
        // Returned to top: reset directly to frame 0 (start) without reversing
        targetProgress = 0;
        smoothProgress = 0;
        prevProgress = 0;
      } else if (dy > 0) {
        // Scrolling down: advance video forward only (never reverse on scroll up)
        targetProgress = Math.min(1, targetProgress + dy / docHeight);
      }
    }

    function syncInitialScroll() {
      lastScrollY = window.scrollY || 0;
      const initial = computeScrollProgress();
      targetProgress = initial;
      smoothProgress = initial;
      prevProgress = initial;
      if (scrollProgressBar) {
        scrollProgressBar.style.width = (initial * 100).toFixed(2) + '%';
      }
    }

    window.addEventListener('scroll', updateProgressBar, { passive: true });
    window.addEventListener('load', syncInitialScroll);
    syncInitialScroll();

    function findNearestLoaded(idx) {
      if (frameLoaded[idx]) return idx;
      for (let offset = 1; offset < FRAME_COUNT; offset++) {
        if (idx - offset >= 0 && frameLoaded[idx - offset]) return idx - offset;
        if (idx + offset < FRAME_COUNT && frameLoaded[idx + offset]) return idx + offset;
      }
      return -1;
    }

    function drawImageCover(img, zoom, alpha) {
      if (!img || !img.naturalWidth || !img.naturalHeight) return;
      const imgRatio = img.naturalWidth / img.naturalHeight;
      const viewRatio = width / height;
      let drawW, drawH;
      if (viewRatio > imgRatio) {
        drawW = width * zoom;
        drawH = drawW / imgRatio;
      } else {
        drawH = height * zoom;
        drawW = drawH * imgRatio;
      }
      const dx = (width - drawW) * 0.5;
      const dy = (height - drawH) * 0.5;
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, dx, dy, drawW, drawH);
    }

    // Draw an ornate pointed Mughal / Islamic arch silhouette
    function drawPointedArch(cx, cy, w, h, strokeStyle, lineWidth, fillStyle) {
      const halfW = w * 0.5;
      const topY = cy - h * 0.5;
      const botY = cy + h * 0.5;
      const shoulderY = cy - h * 0.08;

      ctx.beginPath();
      ctx.moveTo(cx - halfW, botY);
      ctx.lineTo(cx - halfW, shoulderY);
      ctx.bezierCurveTo(
        cx - halfW, topY + h * 0.18,
        cx - halfW * 0.25, topY + h * 0.06,
        cx, topY
      );
      ctx.bezierCurveTo(
        cx + halfW * 0.25, topY + h * 0.06,
        cx + halfW, topY + h * 0.18,
        cx + halfW, shoulderY
      );
      ctx.lineTo(cx + halfW, botY);
      if (fillStyle) {
        ctx.fillStyle = fillStyle;
        ctx.fill();
      }
      if (strokeStyle) {
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
      }
    }

    // Draw rotating geometric mandala synced with scroll position
    function drawMandala(cx, cy, radius, angle, alpha) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#E5C497';

      // Outer concentric rings
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
      ctx.stroke();

      // 12-petal sacred geometry
      const petals = 12;
      for (let i = 0; i < petals; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / petals);
        ctx.beginPath();
        ctx.moveTo(0, -radius * 0.25);
        ctx.quadraticCurveTo(radius * 0.22, -radius * 0.6, 0, -radius * 0.96);
        ctx.quadraticCurveTo(-radius * 0.22, -radius * 0.6, 0, -radius * 0.25);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // Draw sweeping golden silk ribbons
    function drawSilkRibbons(p, t) {
      const ribbonCount = 3;
      for (let r = 0; r < ribbonCount; r++) {
        const yBase = height * (0.28 + r * 0.24) + Math.sin(p * 6 + r) * 35;
        const grad = ctx.createLinearGradient(0, yBase - 80, width, yBase + 80);
        grad.addColorStop(0, 'rgba(212, 184, 149, 0)');
        grad.addColorStop(0.35, `rgba(229, 196, 151, ${0.07 + r * 0.015})`);
        grad.addColorStop(0.65, `rgba(247, 242, 234, ${0.11 + r * 0.015})`);
        grad.addColorStop(1, 'rgba(212, 184, 149, 0)');

        ctx.beginPath();
        ctx.moveTo(0, yBase);
        for (let x = 0; x <= width; x += 36) {
          const wave = Math.sin(x * 0.0045 + p * 8.5 + t * 0.6 + r * 1.6) * (32 + r * 10);
          const wave2 = Math.cos(x * 0.0025 - p * 5 + r) * 18;
          ctx.lineTo(x, yBase + wave + wave2);
        }
        ctx.lineTo(width, yBase + 110);
        ctx.lineTo(0, yBase + 110);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }
    }

    function renderFrame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;
      ambientTime += dt;

      // Frame-rate independent exponential smoothing (identical silky curve on 60Hz & 120Hz)
      const smoothFactor = 1 - Math.exp(-7.5 * dt);
      smoothProgress += (targetProgress - smoothProgress) * smoothFactor;
      scrollVelocity = (smoothProgress - prevProgress) / dt;
      prevProgress = smoothProgress;

      const p = smoothProgress;

      if (anyFrameLoaded) {
        // Ensure MP4 fallback stays paused when frame sequence is driving the canvas
        if (videoEl && videoEl.classList.contains('active')) {
          videoEl.classList.remove('active');
        }

        const exactIdx = p * (FRAME_COUNT - 1);
        const idxA = Math.floor(exactIdx);
        const idxB = Math.min(FRAME_COUNT - 1, idxA + 1);
        const blend = exactIdx - idxA;

        const nearestA = findNearestLoaded(idxA);
        const nearestB = findNearestLoaded(idxB);
        const breathZoom = 1.015 + 0.015 * Math.sin(ambientTime * 0.45);

        ctx.globalAlpha = 1;
        ctx.fillStyle = '#1A0D08';
        ctx.fillRect(0, 0, width, height);

        if (nearestA !== -1) {
          drawImageCover(frames[nearestA], breathZoom, 1);
        }
        if (nearestB !== -1 && nearestB !== nearestA && blend > 0.004) {
          drawImageCover(frames[nearestB], breathZoom, blend);
        }
        ctx.globalAlpha = 1;
      } else {
        // Fallback procedural canvas + MP4 until WebP frames load
        if (
          videoEl &&
          videoEl.classList.contains('active') &&
          videoEl.duration &&
          !isNaN(videoEl.duration) &&
          !videoEl.seeking
        ) {
          const effectiveDur = Math.max(0.5, videoEl.duration - 3);
          const targetTime = Math.min(effectiveDur - 0.02, Math.max(0, p * effectiveDur));
          if (Math.abs(videoEl.currentTime - targetTime) > 0.035) {
            videoEl.currentTime = targetTime;
          }
        }

        const bgGrad = ctx.createRadialGradient(
          width * (0.5 + Math.sin(p * Math.PI * 2) * 0.12),
          height * (0.38 + p * 0.16),
          width * 0.05,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.9
        );

        const rTop = Math.round(88 - p * 30);
        const gTop = Math.round(17 + Math.sin(p * Math.PI) * 10);
        const bTop = Math.round(26 - p * 10);
        bgGrad.addColorStop(0, `rgb(${rTop}, ${gTop}, ${bTop})`);
        bgGrad.addColorStop(0.55, '#2D1910');
        bgGrad.addColorStop(1, '#1A0D08');

        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        const mandalaRadius = Math.min(width, height) * (0.36 + 0.08 * Math.sin(p * Math.PI));
        drawMandala(
          width * 0.5,
          height * 0.48,
          mandalaRadius,
          p * Math.PI * 1.4 + ambientTime * 0.06,
          0.13 + 0.06 * Math.sin(p * Math.PI)
        );

        const archLayers = 5;
        const archScrollPhase = (p * 3.2) % 1;
        for (let i = 0; i < archLayers; i++) {
          const layerDepth = (i + (1 - archScrollPhase)) / archLayers;
          const scale = 0.25 + Math.pow(layerDepth, 1.5) * 1.55;
          const archW = Math.min(width * 0.92, 540) * scale;
          const archH = height * 0.88 * scale;
          const alpha = Math.sin(layerDepth * Math.PI) * 0.26;

          drawPointedArch(
            width * 0.5,
            height * 0.52,
            archW,
            archH,
            `rgba(229, 196, 151, ${alpha.toFixed(3)})`,
            1.2,
            `rgba(212, 184, 149, ${(alpha * 0.07).toFixed(3)})`
          );
        }

        drawSilkRibbons(p, ambientTime);
      }

      // Subtle floating golden motes & bokeh over the video
      const scrollImpulse = scrollVelocity * 0.025;
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        pt.y -= (pt.speedY * 50 * dt * pt.z) + scrollImpulse * pt.z;
        if (pt.y < -0.08) pt.y = 1.08;
        if (pt.y > 1.08) pt.y = -0.08;

        const sway = Math.sin(ambientTime * pt.swayFreq + pt.phase + p * 6) * pt.swayAmp;
        const px = (pt.x + sway) * width;
        const py = pt.y * height;

        if (pt.kind === 'bokeh') {
          const orb = ctx.createRadialGradient(px, py, 0, px, py, pt.radius);
          orb.addColorStop(0, `rgba(247, 242, 234, ${pt.alpha * 0.55})`);
          orb.addColorStop(0.5, `rgba(229, 196, 151, ${pt.alpha * 0.24})`);
          orb.addColorStop(1, 'rgba(212, 184, 149, 0)');
          ctx.fillStyle = orb;
          ctx.beginPath();
          ctx.arc(px, py, pt.radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (pt.kind === 'petal') {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(pt.rot + ambientTime * 0.5 + p * 5);
          ctx.fillStyle = `rgba(229, 196, 151, ${pt.alpha * 0.36})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.radius, pt.radius * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          const twinkle = 0.65 + 0.35 * Math.sin(ambientTime * 2.5 + pt.phase);
          ctx.fillStyle = `rgba(247, 242, 234, ${(pt.alpha * twinkle * 0.65).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, pt.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      requestAnimationFrame(renderFrame);
    }

    requestAnimationFrame(renderFrame);
  }

  /* ------------------------------------------------------------------------
     3. SPLIT GATE OPENING
     ------------------------------------------------------------------------ */
  function unlockVideoForScrub() {
    const videoEl = document.getElementById('bgScrollVideoEl');
    if (!videoEl || !videoEl.src) return;
    const p = videoEl.play();
    if (p && p.then) {
      p.then(() => {
        videoEl.pause();
        videoEl.currentTime = 0;
      }).catch(() => {});
    }
  }

  function revealMainImmediately() {
    gateOpened = true;
    welcomeGate.style.display = 'none';
    mainContent.classList.remove('hidden-scroll');
    body.classList.remove('locked');
    audioToggle.classList.remove('hidden');
    initScrollAnimations();
    initLetterReveals();
    initTypewriters();
    sizeScratchCanvas();
  }

  function openInvitationGate() {
    if (gateOpened) return;
    gateOpened = true;

    try {
      sessionStorage.setItem(SESSION_GATE_KEY, '1');
    } catch (err) {
      // Ignore if sessionStorage is restricted
    }

    unlockVideoForScrub();
    gateCenterContent.classList.add('fade-out');
    gateLeft.classList.add('open');
    gateRight.classList.add('open');

    setTimeout(() => {
      mainContent.classList.remove('hidden-scroll');
      body.classList.remove('locked');
      audioToggle.classList.remove('hidden');
      AmbientMusic.start();
      initScrollAnimations();
      initLetterReveals();
      initTypewriters();
      sizeScratchCanvas();
    }, 420);

    setTimeout(() => {
      welcomeGate.style.display = 'none';
    }, 1150);
  }

  // Restore opened gate within the same browser session on refresh
  try {
    if (sessionStorage.getItem(SESSION_GATE_KEY) === '1') {
      revealMainImmediately();
    }
  } catch (err) {
    // Ignore if sessionStorage is restricted
  }

  openBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openInvitationGate();
  });
  welcomeGate.addEventListener('click', openInvitationGate);

  /* ------------------------------------------------------------------------
     4. SCROLL REVEALS, LETTERS & TYPEWRITER
     ------------------------------------------------------------------------ */
  function initScrollAnimations() {
    const items = document.querySelectorAll('.scroll-reveal, .slide-from-left, .slide-from-right');
    const io = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -30px 0px' });

    items.forEach((el) => io.observe(el));
  }

  function initLetterReveals() {
    const els = document.querySelectorAll('.letters');
    els.forEach((el) => {
      if (el.dataset.split) return;
      el.dataset.split = '1';
      const text = el.textContent.trim();
      el.textContent = '';
      text.split('').forEach((ch, idx) => {
        const span = document.createElement('span');
        span.className = 'char';
        span.style.transitionDelay = (idx * 55) + 'ms';
        span.textContent = ch === ' ' ? '\u00A0' : ch;
        el.appendChild(span);
      });
    });

    const io = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.35 });

    els.forEach((el) => io.observe(el));
  }

  function typeOut(el, speed) {
    if (!el || el.dataset.typed) return;
    el.dataset.typed = '1';
    const fullText = el.textContent.trim();
    el.textContent = '';
    const cursor = document.createElement('span');
    cursor.className = 'type-cursor';
    let i = 0;

    (function step() {
      if (i <= fullText.length) {
        el.textContent = fullText.slice(0, i);
        el.appendChild(cursor);
        i++;
        setTimeout(step, speed || 28);
      } else {
        cursor.remove();
      }
    })();
  }

  function initTypewriters() {
    const items = document.querySelectorAll('.type-text:not([data-trigger="manual"])');
    const io = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          typeOut(entry.target, 26);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.45 });

    items.forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------------
     5. LIVE COUNTDOWN & CONFETTI
     ------------------------------------------------------------------------ */
  let confettiFired = false;
  function spawnConfetti() {
    const field = document.getElementById('confettiField');
    if (!field || confettiFired) return;
    confettiFired = true;
    const colors = ['#F7F2EA', '#E5C497', '#D4B895', '#9E2A2B'];
    for (let i = 0; i < 45; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      const size = 4 + Math.random() * 5;
      piece.style.width = size + 'px';
      piece.style.height = size * 1.6 + 'px';
      piece.style.left = Math.random() * 100 + '%';
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.animationDuration = 2.2 + Math.random() * 1.5 + 's';
      piece.style.animationDelay = Math.random() * 0.6 + 's';
      field.appendChild(piece);
      setTimeout(() => piece.remove(), 4200);
    }
  }

  const targetMs = new Date(WEDDING_START_ISO).getTime();
  const dEl = document.getElementById('days');
  const hEl = document.getElementById('hours');
  const mEl = document.getElementById('minutes');
  const sEl = document.getElementById('seconds');

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function updateCountdown() {
    const diff = Math.max(0, targetMs - Date.now());
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);

    if (dEl) dEl.textContent = pad(d);
    if (hEl) hEl.textContent = pad(h);
    if (mEl) mEl.textContent = pad(m);
    if (sEl) sEl.textContent = pad(s);

    if (diff <= 0) {
      spawnConfetti();
      clearInterval(cdTimer);
    }
  }

  updateCountdown();
  const cdTimer = setInterval(updateCountdown, 1000);

  /* ------------------------------------------------------------------------
     6. INTERACTIVE GOLD FOIL SCRATCH CARD
     ------------------------------------------------------------------------ */
  const scratchWrap = document.getElementById('scratchWrap');
  const scratchCanvas = document.getElementById('scratchCanvas');
  const scratchCtx = scratchCanvas ? scratchCanvas.getContext('2d') : null;
  const scratchHint = document.getElementById('scratchHint');
  let scratchRevealed = false;
  let isScratching = false;
  let lastPt = null;

  function drawGoldFoil() {
    if (!scratchCanvas || !scratchCtx || !scratchCanvas.width || !scratchCanvas.height) return;
    const w = scratchCanvas.width;
    const h = scratchCanvas.height;

    const grad = scratchCtx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#8E6E43');
    grad.addColorStop(0.5, '#D8C3A5');
    grad.addColorStop(1, '#8E6E43');

    scratchCtx.globalCompositeOperation = 'source-over';
    scratchCtx.fillStyle = grad;
    scratchCtx.fillRect(0, 0, w, h);

    // Subtle metallic shimmer speckles
    scratchCtx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    for (let i = 0; i < 48; i++) {
      scratchCtx.beginPath();
      scratchCtx.arc(Math.random() * w, Math.random() * h, 0.5 + Math.random() * 1.4, 0, Math.PI * 2);
      scratchCtx.fill();
    }

    // Inner dashed ivory border
    scratchCtx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    scratchCtx.lineWidth = 1.2;
    scratchCtx.setLineDash([5, 3]);
    scratchCtx.strokeRect(8, 8, w - 16, h - 16);
    scratchCtx.setLineDash([]);

    scratchCtx.fillStyle = '#1A0D08';
    scratchCtx.font = '600 13px Montserrat, sans-serif';
    scratchCtx.textAlign = 'center';
    scratchCtx.textBaseline = 'middle';
    scratchCtx.fillText('SCRATCH TO REVEAL', w / 2, h / 2);
  }

  function sizeScratchCanvas() {
    if (!scratchWrap || !scratchCanvas || scratchRevealed) return;
    const rect = scratchWrap.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    scratchCanvas.width = rect.width;
    scratchCanvas.height = rect.height;
    drawGoldFoil();
  }

  window.addEventListener('resize', sizeScratchCanvas);

  function getPointerPos(e) {
    const rect = scratchCanvas.getBoundingClientRect();
    const pt = e.touches && e.touches[0] ? e.touches[0] : e;
    return {
      x: pt.clientX - rect.left,
      y: pt.clientY - rect.top
    };
  }

  function scratchAt(pos) {
    if (!scratchCtx || scratchRevealed) return;
    scratchCtx.globalCompositeOperation = 'destination-out';
    scratchCtx.beginPath();
    scratchCtx.arc(pos.x, pos.y, 20, 0, Math.PI * 2);
    scratchCtx.fill();

    if (lastPt) {
      scratchCtx.beginPath();
      scratchCtx.moveTo(lastPt.x, lastPt.y);
      scratchCtx.lineTo(pos.x, pos.y);
      scratchCtx.lineWidth = 38;
      scratchCtx.lineCap = 'round';
      scratchCtx.stroke();
    }
    lastPt = pos;
  }

  function checkScratchCompletion() {
    if (scratchRevealed || !scratchCanvas || !scratchCanvas.width) return;
    const data = scratchCtx.getImageData(0, 0, scratchCanvas.width, scratchCanvas.height).data;
    let cleared = 0;
    const step = 16;
    for (let i = 3; i < data.length; i += 4 * step) {
      if (data[i] < 64) cleared++;
    }
    const totalSamples = Math.ceil(data.length / (4 * step));
    if (cleared / totalSamples > 0.42) {
      scratchRevealed = true;
      scratchCanvas.style.transition = 'opacity 0.5s ease';
      scratchCanvas.style.opacity = '0';
      scratchCanvas.style.pointerEvents = 'none';
      if (scratchHint) scratchHint.textContent = 'May Allah bless this joyous day!';
      typeOut(document.getElementById('scratchText'), 26);
    }
  }

  if (scratchCanvas) {
    const startScratch = (e) => {
      isScratching = true;
      lastPt = getPointerPos(e);
      scratchAt(lastPt);
      e.preventDefault();
    };
    const moveScratch = (e) => {
      if (!isScratching) return;
      scratchAt(getPointerPos(e));
      checkScratchCompletion();
      e.preventDefault();
    };
    const endScratch = () => {
      if (!isScratching) return;
      isScratching = false;
      lastPt = null;
      checkScratchCompletion();
    };

    scratchCanvas.addEventListener('mousedown', startScratch);
    scratchCanvas.addEventListener('mousemove', moveScratch);
    window.addEventListener('mouseup', endScratch);
    scratchCanvas.addEventListener('touchstart', startScratch, { passive: false });
    scratchCanvas.addEventListener('touchmove', moveScratch, { passive: false });
    scratchCanvas.addEventListener('touchend', endScratch);
  }

  /* ------------------------------------------------------------------------
     7. SAVE TO CALENDAR (.ics)
     ------------------------------------------------------------------------ */
  const calBtn = document.getElementById('addToCalendarBtn');
  if (calBtn) {
    calBtn.addEventListener('click', () => {
      const icsLines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Shamna & Shibin Wedding//EN',
        'BEGIN:VEVENT',
        'UID:shamna-shibin-20270104@wedding',
        'DTSTAMP:20261217T040000Z',
        'DTSTART:20270104T053000Z',
        'DTEND:20270104T093000Z',
        'SUMMARY:Wedding of Shamna & Shibin',
        'DESCRIPTION:With the blessings of Shahul Hameed & Saleena and Sulaiman & Sajidha. Maps: ' + MAPS_URL,
        'LOCATION:Thalappara Shadi Auditorium',
        'END:VEVENT',
        'END:VCALENDAR'
      ].join('\r\n');

      const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Shamna-Shibin-Wedding.ics';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  }

  // Initialize background scroll video engine
  initScrollVideoEngine();
})();

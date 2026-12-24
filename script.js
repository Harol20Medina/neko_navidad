(() => {
  const stage = document.getElementById('stage');
  const giftWrapper = document.getElementById('gift-wrapper');
  const resetBtn = document.getElementById('reset-btn');
  const soundToggle = document.getElementById('sound-toggle');
  const soundIcon = document.getElementById('sound-icon');
  const heroSubtitle = document.getElementById('hero-subtitle');
  const fairyLightsEl = document.getElementById('fairy-lights');
  const snowCanvas = document.getElementById('snow-canvas');
  const ctx = snowCanvas.getContext('2d');

  let isOpen = false;
  let soundEnabled = true;
  let audioCtx = null;

  /* ---------------------------------------------------------
     1. Twinkling Fairy Lights Garland
  --------------------------------------------------------- */
  function buildFairyLights() {
    const colors = ['gold', 'red', 'green'];
    const count = Math.max(12, Math.floor(window.innerWidth / 58));
    fairyLightsEl.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const bulb = document.createElement('span');
      bulb.className = `bulb ${colors[i % colors.length]}`;
      bulb.style.animationDelay = `${(i * 0.21) % 2.4}s`;
      fairyLightsEl.appendChild(bulb);
    }
  }
  buildFairyLights();
  window.addEventListener('resize', buildFairyLights);

  /* ---------------------------------------------------------
     2. Web Audio API: Christmas Music Box ("Jingle Bells" + "We Wish You")
  --------------------------------------------------------- */
  let musicTimer = null;
  let noteStep = 0;

  // [frequency in Hz, duration in beats] — Jingle Bells chorus + We Wish You a Merry Christmas
  const christmasSong = [
    // Jingle Bells (Navidad, Navidad)
    [659.25, 1], [659.25, 1], [659.25, 2],
    [659.25, 1], [659.25, 1], [659.25, 2],
    [659.25, 1], [783.99, 1], [523.25, 1.5], [587.33, 0.5], [659.25, 4],
    [698.46, 1], [698.46, 1], [698.46, 1.5], [698.46, 0.5],
    [698.46, 1], [659.25, 1], [659.25, 1], [659.25, 0.5], [659.25, 0.5],
    [659.25, 1], [587.33, 1], [587.33, 1], [659.25, 1], [587.33, 2], [783.99, 2],

    [659.25, 1], [659.25, 1], [659.25, 2],
    [659.25, 1], [659.25, 1], [659.25, 2],
    [659.25, 1], [783.99, 1], [523.25, 1.5], [587.33, 0.5], [659.25, 4],
    [698.46, 1], [698.46, 1], [698.46, 1.5], [698.46, 0.5],
    [698.46, 1], [659.25, 1], [659.25, 1], [659.25, 0.5], [659.25, 0.5],
    [783.99, 1], [783.99, 1], [698.46, 1], [587.33, 1], [523.25, 4],
  ];

  function playMusicBoxNote(freq, durationSec) {
    if (!audioCtx || !soundEnabled) return;
    const now = audioCtx.currentTime;

    // Warm bell fundamental + soft octave harmonic
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = audioCtx.createGain();
    osc2Gain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.13, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.45, durationSec * 1.4));

    osc1.connect(gain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + Math.max(0.5, durationSec * 1.45));
    osc2.stop(now + Math.max(0.5, durationSec * 1.45));
  }

  function scheduleNextNote() {
    if (!isOpen || !soundEnabled) return;
    const [freq, beats] = christmasSong[noteStep % christmasSong.length];
    const beatMs = 270;
    const durationMs = beats * beatMs;

    playMusicBoxNote(freq, durationMs / 1000);
    noteStep = (noteStep + 1) % christmasSong.length;
    musicTimer = window.setTimeout(scheduleNextNote, durationMs);
  }

  function startChristmasMusic() {
    stopChristmasMusic();
    if (!soundEnabled) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx) audioCtx = new AudioContext();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      noteStep = 0;
      scheduleNextNote();
    } catch {
      // Ignore audio errors if blocked by browser policy
    }
  }

  function stopChristmasMusic() {
    if (musicTimer !== null) {
      clearTimeout(musicTimer);
      musicTimer = null;
    }
  }

  soundToggle.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundIcon.textContent = soundEnabled ? '🔊' : '🔇';
    if (soundEnabled && isOpen) {
      startChristmasMusic();
    } else {
      stopChristmasMusic();
    }
  });

  /* ---------------------------------------------------------
     3. Multi-Layer Snowfall + Opening Flurry & Sparkles
  --------------------------------------------------------- */
  let width = (snowCanvas.width = window.innerWidth);
  let height = (snowCanvas.height = window.innerHeight);

  window.addEventListener('resize', () => {
    width = snowCanvas.width = window.innerWidth;
    height = snowCanvas.height = window.innerHeight;
  });

  const baseFlakeCount = window.innerWidth < 640 ? 90 : 140;
  const snowflakes = Array.from({ length: baseFlakeCount }, () => createSnowflake(true));
  const flurryFlakes = [];
  const sparkles = [];

  function createSnowflake(randomY = true, boost = false) {
    const depth = Math.random(); // 0 = far, 1 = close
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -12,
      r: 1.1 + depth * 3.2,
      speedY: (0.55 + depth * 1.45) * (boost ? 1.55 : 1),
      speedX: (-0.4 + Math.random() * 0.8) * (boost ? 1.4 : 1),
      opacity: 0.3 + depth * 0.65,
      swing: Math.random() * Math.PI * 2,
      swingSpeed: 0.012 + Math.random() * 0.02,
      isCrystal: depth > 0.82,
    };
  }

  function spawnOpeningMagic(originX, originY) {
    // Golden & festive sparkle burst from the gift box
    const palette = ['#fef08a', '#fbbf24', '#ffffff', '#fb7185', '#4ade80'];
    for (let i = 0; i < 85; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = 2.4 + Math.random() * 7.2;
      sparkles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 3.0,
        size: 2 + Math.random() * 4,
        color: palette[i % palette.length],
        alpha: 1,
        decay: 0.011 + Math.random() * 0.011,
      });
    }

    // Extra magical snow flurry pouring from the top when opened
    for (let i = 0; i < 75; i++) {
      const flake = createSnowflake(false, true);
      flake.y = -Math.random() * (height * 0.45);
      flake.ttl = 360 + Math.random() * 200;
      flurryFlakes.push(flake);
    }
  }

  function drawSnowflake(flake) {
    flake.swing += flake.swingSpeed;
    flake.x += flake.speedX + Math.sin(flake.swing) * 0.45;
    flake.y += flake.speedY;

    if (flake.x > width + 12) flake.x = -12;
    if (flake.x < -12) flake.x = width + 12;

    ctx.save();
    ctx.globalAlpha = flake.opacity;
    ctx.fillStyle = '#ffffff';

    if (flake.isCrystal) {
      ctx.shadowColor = 'rgba(255, 255, 255, 0.7)';
      ctx.shadowBlur = 6;
    }

    ctx.beginPath();
    ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function animateCanvas() {
    ctx.clearRect(0, 0, width, height);

    // Continuous ambient snowfall
    for (const flake of snowflakes) {
      drawSnowflake(flake);
      if (flake.y > height + 12) {
        Object.assign(flake, createSnowflake(false, isOpen));
      }
    }

    // Temporary extra flurry when gift opens
    for (let i = flurryFlakes.length - 1; i >= 0; i--) {
      const flake = flurryFlakes[i];
      drawSnowflake(flake);
      flake.ttl -= 1;
      if (flake.y > height + 12 || flake.ttl <= 0) {
        flurryFlakes.splice(i, 1);
      }
    }

    // Sparkles
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const p = sparkles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.11;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        sparkles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    requestAnimationFrame(animateCanvas);
  }
  animateCanvas();

  /* ---------------------------------------------------------
     4. Open / Close Gift Interaction
  --------------------------------------------------------- */
  function openGift() {
    if (isOpen) return;
    isOpen = true;
    stage.classList.add('is-open');
    giftWrapper.classList.add('opened');
    resetBtn.classList.remove('hidden');
    heroSubtitle.textContent = '✨ ¡Feliz Navidad, neko renegona! ✨';

    const rect = giftWrapper.getBoundingClientRect();
    spawnOpeningMagic(rect.left + rect.width / 2, rect.top + rect.height / 2);
    startChristmasMusic();
  }

  function closeGift() {
    if (!isOpen) return;
    isOpen = false;
    stopChristmasMusic();
    stage.classList.remove('is-open');
    giftWrapper.classList.remove('opened');
    resetBtn.classList.add('hidden');
    heroSubtitle.textContent = 'Haz clic en el regalo para abrir tu sorpresa';
  }

  giftWrapper.addEventListener('click', openGift);
  giftWrapper.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openGift();
    }
  });

  resetBtn.addEventListener('click', closeGift);
})();

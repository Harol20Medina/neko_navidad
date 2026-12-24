(() => {
  const stage = document.getElementById('stage');
  const giftWrapper = document.getElementById('gift-wrapper');
  const giftBox = document.getElementById('gift-box');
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
    const count = Math.max(12, Math.floor(window.innerWidth / 56));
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
     2. Subtle 3D Mouse Tilt on Closed Gift Box (Desktop)
  --------------------------------------------------------- */
  giftWrapper.addEventListener('mousemove', (e) => {
    if (isOpen) return;
    const rect = giftWrapper.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    const rotateY = -24 + dx * 14;
    const rotateX = -15 - dy * 10;
    giftBox.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  });

  giftWrapper.addEventListener('mouseleave', () => {
    if (!isOpen) {
      giftBox.style.transform = '';
    }
  });

  /* ---------------------------------------------------------
     3. Web Audio API: Christmas Music Box
        ("Navidad, Navidad" + "Te Deseamos Feliz Navidad")
  --------------------------------------------------------- */
  let musicTimer = null;
  let noteStep = 0;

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

    // We Wish You a Merry Christmas
    [392.00, 1], [523.25, 1], [523.25, 0.5], [587.33, 0.5], [523.25, 0.5], [493.88, 0.5],
    [440.00, 1], [440.00, 1], [440.00, 1],
    [587.33, 1], [587.33, 0.5], [659.25, 0.5], [587.33, 0.5], [523.25, 0.5],
    [493.88, 1], [392.00, 1], [392.00, 1],
    [659.25, 1], [659.25, 0.5], [698.46, 0.5], [659.25, 0.5], [587.33, 0.5],
    [523.25, 1], [440.00, 1], [392.00, 0.5], [392.00, 0.5],
    [440.00, 1], [587.33, 1], [493.88, 1], [523.25, 3],
  ];

  function playMusicBoxNote(freq, durationSec) {
    if (!audioCtx || !soundEnabled) return;
    const now = audioCtx.currentTime;

    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const osc2Gain = audioCtx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);
    osc2Gain.gain.setValueAtTime(0.16, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.125, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.45, durationSec * 1.45));

    osc1.connect(gain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + Math.max(0.5, durationSec * 1.5));
    osc2.stop(now + Math.max(0.5, durationSec * 1.5));
  }

  function scheduleNextNote() {
    if (!isOpen || !soundEnabled) return;
    const [freq, beats] = christmasSong[noteStep % christmasSong.length];
    const beatMs = 265;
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
     4. Multi-Layer Crystal Snowfall + Golden Dust + Burst
  --------------------------------------------------------- */
  let width = (snowCanvas.width = window.innerWidth);
  let height = (snowCanvas.height = window.innerHeight);

  window.addEventListener('resize', () => {
    width = snowCanvas.width = window.innerWidth;
    height = snowCanvas.height = window.innerHeight;
  });

  const baseFlakeCount = window.innerWidth < 640 ? 95 : 155;
  const snowflakes = Array.from({ length: baseFlakeCount }, () => createSnowflake(true));
  const flurryFlakes = [];
  const sparkles = [];
  const motes = Array.from({ length: 24 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 1 + Math.random() * 2,
    vy: -0.15 - Math.random() * 0.3,
    vx: -0.2 + Math.random() * 0.4,
    phase: Math.random() * Math.PI * 2,
  }));

  function createSnowflake(randomY = true, boost = false) {
    const depth = Math.random();
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -14,
      r: 1.1 + depth * 3.4,
      speedY: (0.55 + depth * 1.45) * (boost ? 1.55 : 1),
      speedX: (-0.4 + Math.random() * 0.8) * (boost ? 1.4 : 1),
      opacity: 0.3 + depth * 0.65,
      swing: Math.random() * Math.PI * 2,
      swingSpeed: 0.012 + Math.random() * 0.02,
      isCrystal: depth > 0.84,
      rotation: Math.random() * Math.PI,
      rotSpeed: (Math.random() - 0.5) * 0.02,
    };
  }

  function spawnOpeningMagic(originX, originY) {
    const palette = ['#fef08a', '#fbbf24', '#ffffff', '#fb7185', '#4ade80'];
    for (let i = 0; i < 95; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = 2.6 + Math.random() * 7.6;
      sparkles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - 3.2,
        size: 2 + Math.random() * 4,
        color: palette[i % palette.length],
        alpha: 1,
        decay: 0.011 + Math.random() * 0.011,
      });
    }

    for (let i = 0; i < 85; i++) {
      const flake = createSnowflake(false, true);
      flake.y = -Math.random() * (height * 0.45);
      flake.ttl = 380 + Math.random() * 220;
      flurryFlakes.push(flake);
    }
  }

  function drawCrystal(x, y, radius, rotation, opacity) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
    ctx.lineWidth = 1.1;
    ctx.shadowColor = 'rgba(255, 255, 255, 0.75)';
    ctx.shadowBlur = 5;

    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-radius * 1.4, 0);
      ctx.lineTo(radius * 1.4, 0);
      ctx.stroke();
      ctx.rotate(Math.PI / 3);
    }
    ctx.restore();
  }

  function drawSnowflake(flake) {
    flake.swing += flake.swingSpeed;
    flake.rotation += flake.rotSpeed;
    flake.x += flake.speedX + Math.sin(flake.swing) * 0.45;
    flake.y += flake.speedY;

    if (flake.x > width + 14) flake.x = -14;
    if (flake.x < -14) flake.x = width + 14;

    if (flake.isCrystal) {
      drawCrystal(flake.x, flake.y, flake.r, flake.rotation, flake.opacity);
      return;
    }

    ctx.save();
    ctx.globalAlpha = flake.opacity;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function animateCanvas() {
    ctx.clearRect(0, 0, width, height);

    // Floating warm golden dust motes
    for (const m of motes) {
      m.phase += 0.025;
      m.x += m.vx;
      m.y += m.vy;
      if (m.y < -10) m.y = height + 10;
      if (m.x > width + 10) m.x = -10;
      if (m.x < -10) m.x = width + 10;

      const alpha = 0.2 + 0.35 * (0.5 + 0.5 * Math.sin(m.phase));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fde68a';
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Continuous snowfall
    for (const flake of snowflakes) {
      drawSnowflake(flake);
      if (flake.y > height + 14) {
        Object.assign(flake, createSnowflake(false, isOpen));
      }
    }

    // Extra snow flurry when gift opens
    for (let i = flurryFlakes.length - 1; i >= 0; i--) {
      const flake = flurryFlakes[i];
      drawSnowflake(flake);
      flake.ttl -= 1;
      if (flake.y > height + 14 || flake.ttl <= 0) {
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
     5. Open / Close Gift Interaction
  --------------------------------------------------------- */
  function openGift() {
    if (isOpen) return;
    isOpen = true;
    giftBox.style.transform = '';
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
    heroSubtitle.textContent = 'Haz clic en la caja para descubrir lo que hay dentro';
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

window.SUNSIGNS = window.SUNSIGNS || {};

window.SUNSIGNS.initNightSky = function () {
  var canvas = document.getElementById('night-sky');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var STAR_TINTS = [
    '255, 255, 255',
    '225, 236, 255',
    '255, 244, 224',
    '208, 224, 255',
  ];

  var prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var width = (canvas.width = window.innerWidth);
  var height = (canvas.height = window.innerHeight);

  var starCount = Math.min(340, Math.max(160, Math.floor((width * height) / 5000)));
  var stars = [];
  for (var i = 0; i < starCount; i++) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.45 + Math.random() * 1.4,
      baseAlpha: 0.22 + Math.random() * 0.68,
      phase: Math.random() * Math.PI * 2,
      speed: 0.008 + Math.random() * 0.016,
      tint: STAR_TINTS[Math.floor(Math.random() * STAR_TINTS.length)],
    });
  }

  var shootingStars = [];
  var lastTime = performance.now();
  var spawnTimer = 0;

  function spawnShootingStar() {
    var startX = Math.random() * width * 0.85;
    var startY = -12 + Math.random() * (height * 0.18);
    var speed = 340 + Math.random() * 240;
    var angle = (Math.PI / 180) * (72 + Math.random() * 14);
    shootingStars.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed * (Math.random() > 0.15 ? 1 : -0.6),
      vy: Math.sin(angle) * speed,
      len: 48 + Math.random() * 64,
      alpha: 0.85 + Math.random() * 0.15,
      life: 0,
      maxLife: 1.1 + Math.random() * 1.0,
    });
  }

  function handleResize() {
    var nextW = window.innerWidth;
    var nextH = window.innerHeight;
    var scaleX = nextW / Math.max(1, width);
    var scaleY = nextH / Math.max(1, height);
    width = canvas.width = nextW;
    height = canvas.height = nextH;
    for (var j = 0; j < stars.length; j++) {
      stars[j].x *= scaleX;
      stars[j].y *= scaleY;
    }
    if (prefersReducedMotion) drawStatic();
  }

  window.addEventListener('resize', handleResize);

  function drawStatic() {
    ctx.clearRect(0, 0, width, height);
    for (var j = 0; j < stars.length; j++) {
      var s = stars[j];
      ctx.fillStyle = 'rgba(' + s.tint + ', ' + s.baseAlpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (prefersReducedMotion) {
    drawStatic();
    return;
  }

  function render(now) {
    var dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    ctx.clearRect(0, 0, width, height);

    for (var j = 0; j < stars.length; j++) {
      var s = stars[j];
      s.phase += s.speed;
      var twinkle = 0.55 + 0.45 * Math.sin(s.phase);
      var alpha = Math.max(0.1, Math.min(1, s.baseAlpha * twinkle));
      ctx.fillStyle = 'rgba(' + s.tint + ', ' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    spawnTimer += dt;
    if (spawnTimer > 1.8) {
      spawnTimer = 0;
      if (Math.random() < 0.7) {
        spawnShootingStar();
      }
    }

    for (var k = shootingStars.length - 1; k >= 0; k--) {
      var st = shootingStars[k];
      st.life += dt;
      st.x += st.vx * dt;
      st.y += st.vy * dt;

      var progress = st.life / st.maxLife;
      if (progress >= 1 || st.y > height + 80) {
        shootingStars.splice(k, 1);
        continue;
      }

      var fade = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;
      var speedMag = Math.hypot(st.vx, st.vy) || 1;
      var tailX = st.x - (st.vx / speedMag) * st.len;
      var tailY = st.y - (st.vy / speedMag) * st.len;

      var grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
      grad.addColorStop(0, 'rgba(255, 255, 255, ' + (st.alpha * fade).toFixed(3) + ')');
      grad.addColorStop(0.35, 'rgba(196, 218, 255, ' + (st.alpha * fade * 0.55).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(196, 218, 255, 0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, ' + (st.alpha * fade).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(st.x, st.y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
};

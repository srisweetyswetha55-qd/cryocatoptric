export function createEnvironment(width, height) {
  const particles = Array.from({ length: 36 }, (_, i) => ({
    x: (i * 97) % width,
    y: (i * 53) % height,
    radius: 1 + (i % 3) * 0.8,
    speedY: 6 + (i % 4) * 4,
    drift: (i % 5) * 0.4,
    alpha: 0.15 + (i % 4) * 0.08,
  }));

  const crystals = [
    { x: 58, y: 74, scale: 1.1, angle: -0.2 },
    { x: 96, y: 58, scale: 0.75, angle: 0.35 },
    { x: width - 64, y: 78, scale: 1.2, angle: 0.25 },
    { x: 66, y: height - 68, scale: 1.0, angle: 0.15 },
    { x: width - 72, y: height - 64, scale: 1.15, angle: -0.3 },
    { x: width - 112, y: height - 56, scale: 0.7, angle: 0.1 },
  ];

  const labPods = [
    { x: 180, y: 110, w: 46, h: 92 },
    { x: width - 226, y: 110, w: 46, h: 92 },
    { x: width / 2 - 26, y: 84, w: 52, h: 100 },
  ];

  return { width, height, particles, crystals, labPods };
}

function drawIcyFloor(ctx, width, height) {
  const floorGrad = ctx.createLinearGradient(0, 0, 0, height);
  floorGrad.addColorStop(0, '#12081c');
  floorGrad.addColorStop(0.5, '#1b0d2b');
  floorGrad.addColorStop(1, '#0d0514');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle cryo-tile grid
  ctx.strokeStyle = 'rgba(196, 181, 253, 0.07)';
  ctx.lineWidth = 1;
  const tile = 48;
  for (let x = 0; x <= width; x += tile) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += tile) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Diagonal ice sheen streaks
  ctx.save();
  ctx.fillStyle = 'rgba(221, 214, 254, 0.035)';
  for (let i = -200; i < width; i += 240) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 90, 0);
    ctx.lineTo(i + 250, height);
    ctx.lineTo(i + 160, height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawFrozenWalls(ctx, width, height) {
  const wall = 34;

  // Outer dark plum frame
  ctx.fillStyle = '#140822';
  ctx.fillRect(0, 0, width, wall);
  ctx.fillRect(0, height - wall, width, wall);
  ctx.fillRect(0, 0, wall, height);
  ctx.fillRect(width - wall, 0, wall, height);

  // Frosted inner bevels
  ctx.strokeStyle = 'rgba(196, 181, 253, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(wall, wall, width - wall * 2, height - wall * 2);

  // Wall panel seams
  ctx.strokeStyle = 'rgba(236, 72, 153, 0.16)';
  ctx.lineWidth = 1;
  for (let x = wall; x < width - wall; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, wall);
    ctx.moveTo(x, height - wall);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
}

function drawLabStructures(ctx, labPods, time) {
  const pulse = 0.65 + 0.35 * Math.sin(time * 2.2);

  for (const pod of labPods) {
    // Structural housing
    ctx.fillStyle = '#211038';
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(pod.x, pod.y, pod.w, pod.h);
    ctx.strokeRect(pod.x, pod.y, pod.w, pod.h);

    // Glowing royal-purple / neon-magenta core
    const coreGrad = ctx.createLinearGradient(pod.x, pod.y, pod.x, pod.y + pod.h);
    coreGrad.addColorStop(0, `rgba(109, 40, 217, ${0.3 * pulse})`);
    coreGrad.addColorStop(0.5, `rgba(236, 72, 153, ${0.75 * pulse})`);
    coreGrad.addColorStop(1, `rgba(109, 40, 217, ${0.3 * pulse})`);

    ctx.fillStyle = coreGrad;
    ctx.fillRect(pod.x + 10, pod.y + 12, pod.w - 20, pod.h - 24);

    // Metallic cross-ribs
    ctx.fillStyle = '#2e164d';
    ctx.fillRect(pod.x + 4, pod.y + pod.h * 0.32, pod.w - 8, 4);
    ctx.fillRect(pod.x + 4, pod.y + pod.h * 0.66, pod.w - 8, 4);
  }
}

function drawIceCrystal(ctx, crystal, time) {
  const { x, y, scale, angle } = crystal;
  const shimmer = 0.75 + 0.25 * Math.sin(time * 1.8 + x);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Main crystal shard
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(11, -4);
  ctx.lineTo(6, 16);
  ctx.lineTo(-7, 16);
  ctx.lineTo(-12, -4);
  ctx.closePath();
  ctx.fillStyle = `rgba(196, 181, 253, ${0.36 * shimmer})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(243, 232, 255, ${0.72 * shimmer})`;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Inner facet highlight
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(3, 16);
  ctx.lineTo(-7, 16);
  ctx.closePath();
  ctx.fillStyle = `rgba(244, 114, 182, ${0.22 * shimmer})`;
  ctx.fill();

  ctx.restore();
}

function drawAtmosphericLighting(ctx, env, time) {
  const { width, height, particles, labPods } = env;

  // Soft radial light pools from lab pods
  for (const pod of labPods) {
    const cx = pod.x + pod.w / 2;
    const cy = pod.y + pod.h / 2;
    const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 130);
    glow.addColorStop(0, 'rgba(236, 72, 153, 0.18)');
    glow.addColorStop(1, 'rgba(236, 72, 153, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 130, cy - 130, 260, 260);
  }

  // Drifting cryo-mist particles
  for (const p of particles) {
    const py = (p.y + time * p.speedY) % height;
    const px = (p.x + Math.sin(time * 0.8 + p.drift) * 14 + width) % width;
    ctx.fillStyle = `rgba(221, 214, 254, ${p.alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle edge vignette
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    height * 0.35,
    width / 2,
    height / 2,
    width * 0.65
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(2, 6, 16, 0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

export function renderEnvironment(ctx, env, time) {
  drawIcyFloor(ctx, env.width, env.height);
  drawFrozenWalls(ctx, env.width, env.height);
  drawLabStructures(ctx, env.labPods, time);
  for (const crystal of env.crystals) {
    drawIceCrystal(ctx, crystal, time);
  }
  drawAtmosphericLighting(ctx, env, time);
}

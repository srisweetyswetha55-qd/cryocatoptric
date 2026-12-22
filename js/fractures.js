export function createFractures(width, height) {
  return [
    { x: 220, y: 180, vx: 68, vy: 42, radius: 18, angle: 0, spin: 0.9, isWarning: false },
    { x: width - 220, y: height - 180, vx: -56, vy: -48, radius: 20, angle: 1.1, spin: -0.7, isWarning: false },
  ];
}

export function updateFractures(fractures, reflector, bounds, dt) {
  let hasWarning = false;
  let hasCollision = false;

  for (const f of fractures) {
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.angle += f.spin * dt;

    if (f.x - f.radius < bounds.minX) {
      f.x = bounds.minX + f.radius;
      f.vx = Math.abs(f.vx);
    } else if (f.x + f.radius > bounds.maxX) {
      f.x = bounds.maxX - f.radius;
      f.vx = -Math.abs(f.vx);
    }

    if (f.y - f.radius < bounds.minY) {
      f.y = bounds.minY + f.radius;
      f.vy = Math.abs(f.vy);
    } else if (f.y + f.radius > bounds.maxY) {
      f.y = bounds.maxY - f.radius;
      f.vy = -Math.abs(f.vy);
    }

    f.isWarning = false;
    if (reflector) {
      const dist = Math.hypot(f.x - reflector.x, f.y - reflector.y);
      const hitDist = reflector.radius + f.radius - 4;
      const warnDist = hitDist + 42;

      if (dist <= hitDist) {
        hasCollision = true;
      } else if (dist <= warnDist) {
        f.isWarning = true;
        hasWarning = true;
      }
    }
  }

  return { hasWarning, hasCollision };
}

export function renderFractures(ctx, fractures, time) {
  const pulse = 0.6 + 0.4 * Math.sin(time * 8);

  for (const f of fractures) {
    ctx.save();
    ctx.translate(f.x, f.y);

    // Danger warning ring
    if (f.isWarning) {
      ctx.beginPath();
      ctx.arc(0, 0, f.radius + 10, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.85 * pulse})`;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#fca5a5';
      ctx.font = '700 9px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DANGER', 0, -f.radius - 14);
    }

    ctx.rotate(f.angle);

    // Jagged brittle frost shard
    ctx.beginPath();
    ctx.moveTo(0, -f.radius);
    ctx.lineTo(f.radius * 0.75, -f.radius * 0.25);
    ctx.lineTo(f.radius * 0.45, f.radius * 0.85);
    ctx.lineTo(-f.radius * 0.65, f.radius * 0.6);
    ctx.lineTo(-f.radius * 0.85, -f.radius * 0.35);
    ctx.closePath();

    ctx.fillStyle = f.isWarning ? 'rgba(239, 68, 68, 0.35)' : 'rgba(186, 230, 253, 0.28)';
    ctx.fill();
    ctx.strokeStyle = f.isWarning ? '#ef4444' : '#e0f2fe';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
  }
}

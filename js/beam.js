export function createSolarEmitter(x, y, dirX, dirY) {
  const len = Math.hypot(dirX, dirY) || 1;
  return {
    x,
    y,
    dirX: dirX / len,
    dirY: dirY / len,
  };
}

function intersectRayBounds(ox, oy, dx, dy, bounds) {
  const { minX, maxX, minY, maxY } = bounds;
  let tMin = Infinity;

  if (dx > 1e-6) tMin = Math.min(tMin, (maxX - ox) / dx);
  else if (dx < -1e-6) tMin = Math.min(tMin, (minX - ox) / dx);

  if (dy > 1e-6) tMin = Math.min(tMin, (maxY - oy) / dy);
  else if (dy < -1e-6) tMin = Math.min(tMin, (minY - oy) / dy);

  const dist = Math.max(0, tMin);
  return {
    x: ox + dx * dist,
    y: oy + dy * dist,
    dist,
  };
}

function intersectRayReflector(ox, oy, dx, dy, reflector) {
  // Ray-circle intersection against the reflector's capture radius
  const fx = ox - reflector.x;
  const fy = oy - reflector.y;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - reflector.radius * reflector.radius;
  const disc = b * b - 4 * c;

  if (disc < 0) return null;

  const sqrtDisc = Math.sqrt(disc);
  const t1 = (-b - sqrtDisc) / 2;
  const t2 = (-b + sqrtDisc) / 2;
  const t = t1 > 4 ? t1 : t2 > 4 ? t2 : -1;
  if (t < 0) return null;

  const hitX = ox + dx * t;
  const hitY = oy + dy * t;

  // Reflector facing unit vector
  const faceX = Math.cos(reflector.angle);
  const faceY = Math.sin(reflector.angle);

  // Only reflect if the beam strikes the front/open side of the parabolic dish
  const incomingDotFace = dx * faceX + dy * faceY;
  if (incomingDotFace >= 0.15) return null;

  // Compute local parabolic normal: blend radial normal with facing axis
  const relX = hitX - reflector.x;
  const relY = hitY - reflector.y;
  const perpX = -faceY;
  const perpY = faceX;
  const lateralOffset = (relX * perpX + relY * perpY) / reflector.radius;

  // Parabolic curvature tilts the normal inward toward the focal axis
  let nx = faceX - lateralOffset * 0.45 * perpX;
  let ny = faceY - lateralOffset * 0.45 * perpY;
  const nLen = Math.hypot(nx, ny) || 1;
  nx /= nLen;
  ny /= nLen;

  // Specular reflection: r = d - 2(d . n)n
  const dot = dx * nx + dy * ny;
  const rx = dx - 2 * dot * nx;
  const ry = dy - 2 * dot * ny;

  return {
    x: hitX,
    y: hitY,
    rx,
    ry,
  };
}

export function traceBeam(emitter, reflector, bounds) {
  const segments = [];
  const hit = reflector
    ? intersectRayReflector(emitter.x, emitter.y, emitter.dirX, emitter.dirY, reflector)
    : null;

  if (hit) {
    segments.push({
      x1: emitter.x,
      y1: emitter.y,
      x2: hit.x,
      y2: hit.y,
      isHit: true,
    });

    const end = intersectRayBounds(hit.x, hit.y, hit.rx, hit.ry, bounds);
    segments.push({
      x1: hit.x,
      y1: hit.y,
      x2: end.x,
      y2: end.y,
      isHit: false,
    });
  } else {
    const end = intersectRayBounds(emitter.x, emitter.y, emitter.dirX, emitter.dirY, bounds);
    segments.push({
      x1: emitter.x,
      y1: emitter.y,
      x2: end.x,
      y2: end.y,
      isHit: false,
    });
  }

  return segments;
}

export function renderBeam(ctx, emitter, segments, time) {
  // Draw solar emitter nozzle
  ctx.save();
  ctx.translate(emitter.x, emitter.y);
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Draw beam segments
  for (const seg of segments) {
    // Outer solar glow
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Inner bright core
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Directional energy pulses moving along the beam
    ctx.setLineDash([10, 18]);
    ctx.lineDashOffset = -time * 120;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    // Reflection / impact flare
    if (seg.isHit) {
      ctx.beginPath();
      ctx.arc(seg.x2, seg.y2, 7, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
      ctx.fill();
    }
    ctx.restore();
  }
}

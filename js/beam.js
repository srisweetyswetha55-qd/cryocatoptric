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

function intersectRaySegment(ox, oy, dx, dy, x1, y1, x2, y2) {
  const sx = x2 - x1;
  const sy = y2 - y1;
  const denom = dx * sy - dy * sx;
  if (Math.abs(denom) < 1e-6) return null;

  const qpx = x1 - ox;
  const qpy = y1 - oy;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;

  if (t > 4 && u >= 0 && u <= 1) {
    return { x: ox + dx * t, y: oy + dy * t, dist: t };
  }
  return null;
}

function intersectRayCircle(ox, oy, dx, dy, cx, cy, r) {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;

  const sqrtDisc = Math.sqrt(disc);
  const t1 = (-b - sqrtDisc) / 2;
  const t2 = (-b + sqrtDisc) / 2;
  const t = t1 > 4 ? t1 : t2 > 4 ? t2 : -1;
  if (t < 0) return null;

  return { x: ox + dx * t, y: oy + dy * t, dist: t };
}

function findClosestObstruction(ox, oy, dx, dy, bounds, obstacles) {
  let closest = intersectRayBounds(ox, oy, dx, dy, bounds);
  closest.blockedBy = 'wall';

  if (obstacles?.barriers && obstacles?.activePhase) {
    for (const b of obstacles.barriers) {
      if (b.phase !== obstacles.activePhase) continue;
      const hit = intersectRaySegment(ox, oy, dx, dy, b.x1, b.y1, b.x2, b.y2);
      if (hit && hit.dist < closest.dist) {
        closest = { ...hit, blockedBy: 'barrier' };
      }
    }
  }

  if (obstacles?.fractures) {
    for (const f of obstacles.fractures) {
      const hit = intersectRayCircle(ox, oy, dx, dy, f.x, f.y, f.radius);
      if (hit && hit.dist < closest.dist) {
        closest = { ...hit, blockedBy: 'fracture' };
      }
    }
  }

  return closest;
}

export function traceBeam(emitter, reflector, bounds, obstacles = {}) {
  const segments = [];
  const hit = reflector
    ? intersectRayReflector(emitter.x, emitter.y, emitter.dirX, emitter.dirY, reflector)
    : null;

  if (hit) {
    const hitDist = Math.hypot(hit.x - emitter.x, hit.y - emitter.y);
    const preObs = findClosestObstruction(
      emitter.x,
      emitter.y,
      emitter.dirX,
      emitter.dirY,
      bounds,
      obstacles
    );

    if (preObs.dist < hitDist) {
      segments.push({
        x1: emitter.x,
        y1: emitter.y,
        x2: preObs.x,
        y2: preObs.y,
        isHit: preObs.blockedBy !== 'wall',
      });
      return segments;
    }

    segments.push({
      x1: emitter.x,
      y1: emitter.y,
      x2: hit.x,
      y2: hit.y,
      isHit: true,
    });

    const end = findClosestObstruction(hit.x, hit.y, hit.rx, hit.ry, bounds, obstacles);
    segments.push({
      x1: hit.x,
      y1: hit.y,
      x2: end.x,
      y2: end.y,
      isHit: end.blockedBy !== 'wall',
    });
  } else {
    const end = findClosestObstruction(
      emitter.x,
      emitter.y,
      emitter.dirX,
      emitter.dirY,
      bounds,
      obstacles
    );
    segments.push({
      x1: emitter.x,
      y1: emitter.y,
      x2: end.x,
      y2: end.y,
      isHit: end.blockedBy !== 'wall',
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
  const shimmer = 1 + 0.2 * Math.sin(time * 8);
  for (const seg of segments) {
    // Outer solar glow
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.lineWidth = 10 * shimmer;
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

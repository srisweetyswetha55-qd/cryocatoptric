export function createReflector(x, y) {
  return {
    x,
    y,
    angle: -Math.PI / 2, // Facing up by default
    angularVelocity: 0,
    maxSpeed: 2.6, // radians per second
    fineMultiplier: 0.35,
    smoothing: 14,
    radius: 36,
    minRadius: 22,
    maxRadius: 54,
  };
}

export function adjustAperture(reflector, delta) {
  reflector.radius = Math.max(
    reflector.minRadius,
    Math.min(reflector.maxRadius, reflector.radius + delta)
  );
}

export function aimReflectorAt(reflector, targetX, targetY) {
  reflector.angle = Math.atan2(targetY - reflector.y, targetX - reflector.x);
  reflector.angularVelocity = 0;
}

export function updateReflector(reflector, keys, dt) {
  let inputDir = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) inputDir -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) inputDir += 1;

  const isFine = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const speed = reflector.maxSpeed * (isFine ? reflector.fineMultiplier : 1);
  const targetVelocity = inputDir * speed;

  // Smoothly interpolate angular velocity for responsive yet fluid rotation
  const blend = 1 - Math.exp(-reflector.smoothing * dt);
  reflector.angularVelocity += (targetVelocity - reflector.angularVelocity) * blend;
  reflector.angle += reflector.angularVelocity * dt;

  // Aperture adjustment via W/S or Up/Down
  let apertureDir = 0;
  if (keys.has('ArrowUp') || keys.has('KeyW')) apertureDir += 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) apertureDir -= 1;
  if (apertureDir !== 0) {
    adjustAperture(reflector, apertureDir * 28 * dt);
  }
}

export function renderReflector(ctx, reflector, time) {
  const { x, y, angle, radius } = reflector;
  const pulse = 0.7 + 0.3 * Math.sin(time * 3);

  ctx.save();
  ctx.translate(x, y);

  // Outer gimbal base ring
  ctx.beginPath();
  ctx.arc(0, 0, radius + 8, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Rotate to reflector's current orientation
  ctx.rotate(angle);

  // Aim direction guide
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(radius + 26, 0);
  ctx.strokeStyle = `rgba(125, 211, 252, ${0.35 * pulse})`;
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.setLineDash([]);

  // Parabolic dish backing
  ctx.beginPath();
  ctx.moveTo(-12, -radius);
  ctx.quadraticCurveTo(-radius * 0.95, 0, -12, radius);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Reflective cryo-mirror surface
  ctx.beginPath();
  ctx.moveTo(-10, -radius + 2);
  ctx.quadraticCurveTo(-radius * 0.82, 0, -10, radius - 2);
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Focal point emitter
  ctx.beginPath();
  ctx.arc(6, 0, 5, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(56, 189, 248, ${0.85 * pulse})`;
  ctx.fill();
  ctx.strokeStyle = '#e0f2fe';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.restore();
}

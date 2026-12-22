export function createFrostValve() {
  return {
    tilt: 0, // -1 (left) to +1 (right)
    targetTilt: 0,
    pressure: 65, // 0 to 100 PSI
    isVenting: false,
    hasDeviceTilt: false,
  };
}

export function initFrostValveInput(valve) {
  if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
    window.addEventListener('deviceorientation', (e) => {
      if (typeof e.gamma === 'number') {
        valve.hasDeviceTilt = true;
        // Map -35..+35 deg gamma tilt to -1..+1
        const clamped = Math.max(-35, Math.min(35, e.gamma));
        valve.targetTilt = Math.abs(clamped) < 3 ? 0 : clamped / 35;
      }
    });
  }
}

export function updateFrostValve(valve, keys, reflector, dt) {
  // Keyboard fallback/override for tilt-valve: Q/E or Left/Right
  let keyTilt = 0;
  if (keys.has('KeyQ') || keys.has('ArrowLeft') || keys.has('KeyA')) keyTilt -= 1;
  if (keys.has('KeyE') || keys.has('ArrowRight') || keys.has('KeyD')) keyTilt += 1;

  if (keyTilt !== 0 || !valve.hasDeviceTilt) {
    valve.targetTilt = keyTilt;
  }

  // Smoothly actuate frost-valve stem
  const blend = 1 - Math.exp(-10 * dt);
  valve.tilt += (valve.targetTilt - valve.tilt) * blend;
  valve.isVenting = Math.abs(valve.tilt) > 0.05;

  // Apply valve-driven angular adjustment to the reflector
  if (reflector && valve.hasDeviceTilt && keyTilt === 0) {
    const valveTorque = valve.tilt * reflector.maxSpeed * 0.9;
    reflector.angle += valveTorque * dt;
  }

  // Pressure fluctuates slightly when venting cryo-vapor
  const targetPressure = valve.isVenting ? 88 : 65;
  valve.pressure += (targetPressure - valve.pressure) * (1 - Math.exp(-4 * dt));
}

export function renderFrostValve(ctx, valve, x, y, time) {
  const radius = 28;
  const pulse = 0.65 + 0.35 * Math.sin(time * 5);

  ctx.save();
  ctx.translate(x, y);

  // Valve housing
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10, 18, 34, 0.85)';
  ctx.fill();
  ctx.strokeStyle = valve.isVenting ? 'rgba(125, 211, 252, 0.85)' : 'rgba(56, 189, 248, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Tilt arc indicator
  ctx.beginPath();
  ctx.arc(0, 0, radius - 6, Math.PI * 0.85, Math.PI * 0.15, false);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Active tilt needle
  const needleAngle = -Math.PI / 2 + valve.tilt * (Math.PI * 0.42);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(needleAngle) * (radius - 7), Math.sin(needleAngle) * (radius - 7));
  ctx.strokeStyle = valve.isVenting ? `rgba(186, 230, 253, ${pulse})` : '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Center cap
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#e0f2fe';
  ctx.fill();

  // Label
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 9px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('FROST VALVE', 0, radius + 14);

  ctx.restore();
}

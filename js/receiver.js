import { playReceiverActivated } from './audio.js';

export function createReceiver(x, y, radius = 22) {
  return {
    x,
    y,
    radius,
    energy: 0,
    maxEnergy: 100,
    chargeRate: 42,
    decayRate: 10,
    isReceiving: false,
    isActivated: false,
  };
}

function pointToSegmentDistance(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);

  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

export function updateReceivers(receivers, beamSegments, dt) {
  for (const receiver of receivers) {
    let hit = false;
    for (const seg of beamSegments) {
      const dist = pointToSegmentDistance(receiver.x, receiver.y, seg.x1, seg.y1, seg.x2, seg.y2);
      if (dist <= receiver.radius) {
        hit = true;
        break;
      }
    }

    receiver.isReceiving = hit;

    if (hit) {
      receiver.energy = Math.min(receiver.maxEnergy, receiver.energy + receiver.chargeRate * dt);
      if (receiver.energy >= receiver.maxEnergy && !receiver.isActivated) {
        receiver.isActivated = true;
        playReceiverActivated();
      }
    } else if (!receiver.isActivated) {
      receiver.energy = Math.max(0, receiver.energy - receiver.decayRate * dt);
    }
  }
}

export function renderReceivers(ctx, receivers, time) {
  for (const r of receivers) {
    const progress = r.energy / r.maxEnergy;
    const pulse = 0.65 + 0.35 * Math.sin(time * 4);

    ctx.save();
    ctx.translate(r.x, r.y);

    // Outer activation halo
    if (r.isReceiving || r.isActivated) {
      const haloRadius = r.radius + (r.isActivated ? 14 : 9) * pulse;
      const halo = ctx.createRadialGradient(0, 0, r.radius * 0.4, 0, 0, haloRadius);
      halo.addColorStop(0, r.isActivated ? 'rgba(52, 211, 153, 0.35)' : 'rgba(250, 204, 21, 0.28)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Receiver base housing
    ctx.beginPath();
    ctx.arc(0, 0, r.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#1a0c28';
    ctx.fill();
    ctx.strokeStyle = r.isActivated
      ? '#f59e0b'
      : r.isReceiving
      ? '#ec4899'
      : 'rgba(196, 181, 253, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Energy collection progress arc
    if (progress > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, r.radius - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.strokeStyle = r.isActivated ? '#34d399' : '#fbbf24';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Inner core
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fillStyle = r.isActivated
      ? '#fef08a'
      : r.isReceiving
      ? '#f472b6'
      : 'rgba(167, 139, 250, 0.5)';
    ctx.fill();

    // Status label
    ctx.fillStyle = r.isActivated ? '#fbbf24' : '#c4b5fd';
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      r.isActivated ? 'ACTIVE' : `${Math.round(r.energy)}%`,
      0,
      r.radius + 15
    );

    ctx.restore();
  }
}

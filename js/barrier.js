export const BARRIER_PHASES = ['RED', 'AMBER', 'CYAN'];

export const PHASE_STYLES = {
  RED: {
    color: '#ef4444',
    glow: 'rgba(239, 68, 68, 0.35)',
  },
  AMBER: {
    color: '#f59e0b',
    glow: 'rgba(245, 158, 11, 0.35)',
  },
  CYAN: {
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.35)',
  },
};

export function createBarriers(width, height) {
  return [
    { x1: width * 0.66, y1: 70, x2: width * 0.66, y2: height * 0.44, phase: 'RED' },
    { x1: width * 0.66, y1: height * 0.56, x2: width * 0.66, y2: height - 70, phase: 'AMBER' },
    { x1: width * 0.34, y1: height * 0.62, x2: width * 0.34, y2: height - 70, phase: 'CYAN' },
  ];
}

export function getActiveBarrierPhase(elapsedTime, cycleSeconds = 5) {
  const index = Math.floor(elapsedTime / cycleSeconds) % BARRIER_PHASES.length;
  return BARRIER_PHASES[index];
}

export function renderBarriers(ctx, barriers, activePhase, time) {
  const pulse = 0.7 + 0.3 * Math.sin(time * 5);

  for (const b of barriers) {
    const isActive = b.phase === activePhase;
    const style = PHASE_STYLES[b.phase] || PHASE_STYLES.CYAN;

    ctx.save();

    if (isActive) {
      // Active glowing barrier beam
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.strokeStyle = style.glow;
      ctx.lineWidth = 12 * pulse;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.strokeStyle = style.color;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      // Inactive standby dashed line
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Emitter/anchor nodes
    for (const [nx, ny] of [
      [b.x1, b.y1],
      [b.x2, b.y2],
    ]) {
      ctx.beginPath();
      ctx.arc(nx, ny, 5, 0, Math.PI * 2);
      ctx.fillStyle = isActive ? style.color : '#334155';
      ctx.fill();
    }

    // Phase label at midpoint
    const mx = (b.x1 + b.x2) / 2;
    const my = (b.y1 + b.y2) / 2;
    ctx.fillStyle = isActive ? style.color : 'rgba(148, 163, 184, 0.5)';
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(b.phase, mx + 22, my);

    ctx.restore();
  }
}

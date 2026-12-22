export function updateTelemetry(gameState, dt) {
  const { frostValve, receivers } = gameState;

  // 1. Power consumption: base drain + frost-valve actuation drain
  const baseDrain = 1.1;
  const valveDrain = frostValve?.isVenting ? 2.4 : 0;
  const receivingCount = receivers.filter((r) => r.isReceiving).length;
  const solarRecovery = receivingCount * 1.6;

  gameState.power = Math.max(
    0,
    Math.min(100, gameState.power - (baseDrain + valveDrain - solarRecovery) * dt)
  );

  // 2. Energy tracking across all solar receivers
  gameState.totalEnergy = receivers.reduce((sum, r) => sum + r.energy, 0);

  // 3. Core temperature management (-196°C nominal, -120°C thermal breach)
  const thermalLoad = gameState.power < 30 ? 4.5 : 0.8;
  const cryoCooling = frostValve?.isVenting ? 2.2 : 0.9;
  const tempDelta = (thermalLoad - cryoCooling) * dt;
  gameState.coreTemp = Math.max(-210, Math.min(-115, gameState.coreTemp + tempDelta));

  // 4. Barrier phase cycles with energy/time
  gameState.barrierPhase = (Math.floor(gameState.elapsedTime / 6) % 3) + 1;

  return {
    isThermalBreach: gameState.coreTemp >= -120,
    isPowerDepleted: gameState.power <= 0,
  };
}

import { createReflector } from './reflector.js';
import { createSolarEmitter } from './beam.js';
import { createReceiver } from './receiver.js';
import { createFractures } from './fractures.js';

export const LEVELS = [
  {
    id: 1,
    name: 'Tutorial Vault',
    objective: 'Tutorial Vault: Aim the reflector at the solar receiver',
    setup(width, height) {
      return {
        reflector: createReflector(width / 2, height / 2),
        emitter: createSolarEmitter(160, 34, 0.72, 0.52),
        receivers: [createReceiver(width - 150, 160)],
        fractures: [],
      };
    },
  },
  {
    id: 2,
    name: 'Cryo Chamber 02',
    objective: 'Activate all solar receivers while avoiding frost fractures',
    setup(width, height) {
      return {
        reflector: createReflector(width / 2, height / 2),
        emitter: createSolarEmitter(160, 34, 0.72, 0.52),
        receivers: [
          createReceiver(width - 140, 150),
          createReceiver(width - 160, height - 130),
        ],
        fractures: createFractures(width, height),
      };
    },
  },
];

export function loadLevel(levelNumber, width, height) {
  const index = Math.max(0, Math.min(LEVELS.length - 1, levelNumber - 1));
  const levelDef = LEVELS[index];
  return {
    ...levelDef,
    ...levelDef.setup(width, height),
  };
}

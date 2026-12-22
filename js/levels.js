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
    name: 'Fracture Vault',
    objective: 'Fracture Vault: Charge both receivers & evade frost fractures',
    setup(width, height) {
      return {
        reflector: createReflector(width / 2, height / 2),
        emitter: createSolarEmitter(160, 34, 0.72, 0.52),
        receivers: [
          createReceiver(width - 140, 145),
          createReceiver(width - 150, height - 135),
        ],
        fractures: createFractures(width, height),
        barriers: [
          { x1: width * 0.66, y1: 68, x2: width * 0.66, y2: height * 0.44, phase: 'RED' },
          { x1: width * 0.66, y1: height * 0.56, x2: width * 0.66, y2: height - 68, phase: 'AMBER' },
          { x1: width * 0.74, y1: height * 0.25, x2: width * 0.74, y2: height * 0.75, phase: 'CYAN' },
        ],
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


import { ProjectData } from '../types';

export const INITIAL_PROJECT: ProjectData = {
  version: '1.0.0',
  name: 'Gemini RPG Demo',
  maps: [
    {
      id: 'map_001',
      name: 'Town Square',
      width: 20,
      height: 15,
      layers: [
        Array(15).fill(0).map(() => Array(20).fill(1)),
        Array(15).fill(0).map(() => Array(20).fill(0)),
        Array(15).fill(0).map(() => Array(20).fill(0)),
      ],
      // Fix: collision should be a number[][] for bitmask support as per types.ts
      collision: Array(15).fill(0).map(() => Array(20).fill(0)),
      events: [
        {
          id: 'evt_001',
          name: 'The Guardian',
          x: 5,
          y: 5,
          trigger: 'Action',
          pages: [
            {
              graphic: 15,
              conditions: {},
              commands: [
                { type: 'ShowText', text: 'Halt! The gate is closed.', actor: 'Guardian' },
                { type: 'ShowText', text: 'You need the Forest Key to pass.' },
                {
                  type: 'ShowChoices',
                  choices: ['I have it!', 'Where can I find it?'],
                  results: [
                    [{ type: 'ShowText', text: 'Liars are not tolerated here.' }],
                    [{ type: 'ShowText', text: 'Go seek the hermit in the cave to the north.' }]
                  ]
                }
              ]
            },
            {
              graphic: 15,
              conditions: { switchId: 0 },
              commands: [
                { type: 'ShowText', text: 'Ah, I see you have found it.', actor: 'Guardian' },
                { type: 'ShowText', text: 'You may pass now.' }
              ]
            }
          ]
        },
        {
          id: 'evt_door',
          name: 'To Cave',
          x: 10,
          y: 1,
          trigger: 'Touch',
          pages: [
            {
              graphic: 14,
              conditions: {},
              commands: [
                { type: 'TransferPlayer', mapId: 'map_002', x: 7, y: 13 }
              ]
            }
          ]
        }
      ]
    },
    {
      id: 'map_002',
      name: 'Mystic Cave',
      width: 15,
      height: 15,
      layers: [
        Array(15).fill(0).map(() => Array(15).fill(8)),
        Array(15).fill(0).map(() => Array(15).fill(0)),
        Array(15).fill(0).map(() => Array(15).fill(0)),
      ],
      // Fix: collision should be a number[][] for bitmask support
      collision: Array(15).fill(0).map(() => Array(15).fill(0)),
      events: [
        {
          id: 'evt_exit',
          name: 'Exit Cave',
          x: 7,
          y: 14,
          trigger: 'Touch',
          pages: [
            {
              graphic: 14,
              conditions: {},
              commands: [
                { type: 'TransferPlayer', mapId: 'map_001', x: 10, y: 2 }
              ]
            }
          ]
        },
        {
          id: 'evt_key',
          name: 'The Hermit',
          x: 7,
          y: 5,
          trigger: 'Action',
          pages: [
            {
              graphic: 15,
              conditions: {},
              commands: [
                { type: 'ShowText', text: 'Deep in thought...', actor: 'Hermit' },
                { type: 'ShowText', text: 'Oh! You want the key? Here you go.' },
                { type: 'SetSwitch', id: 0, value: true },
                { type: 'Wait', frames: 30 },
                { type: 'ShowText', text: 'Now go, the Guardian will let you through.' }
              ]
            },
            {
              graphic: 15,
              conditions: { switchId: 0 },
              commands: [
                { type: 'ShowText', text: 'Be careful out there.', actor: 'Hermit' }
              ]
            }
          ]
        }
      ]
    }
  ],
  // Fix: Added missing commonEvents property required by ProjectData
  commonEvents: [],
  database: {
    switches: Array(50).fill('').map((_, i) => i === 0 ? 'Found Key' : `Switch ${i+1}`),
    variables: Array(50).fill('').map((_, i) => `Var ${i+1}`),
    startingMapId: 'map_001',
    startingX: 8,
    startingY: 8,
  }
};
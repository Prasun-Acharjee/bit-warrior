// src/content/sprites/warrior.ts
import type { Sprite } from './types';

const idle0 = [
  '   00110011 ',
  '  0  1001  0',
  '   01010101 ',
  '    101011  ',
  '   00110011 ',
  '   1     0  ',
  '   1     0  ',
  '   00   00  ',
];

const idle1 = [
  '   00110011 ',
  '  0  1001  0',
  '   01010101 ',
  '    101011  ',
  '   00110011 ',
  '   1     0  ',
  '   0     1  ',
  '   00   00  ',
];

const attack0 = [
  '   00110011 ',
  '  0  1001  0',
  '    1010101 ',
  '    101011  ',
  '   00110011 ',
  ' 111     0  ',
  '   1     0  ',
  '   00   00  ',
];

const attack1 = [
  '   00110011 ',
  '  0  1001  0',
  '     010101 ',
  '    101011  ',
  '   00110011 ',
  '11111    0  ',
  '   1     0  ',
  '   00   00  ',
];

const hurt0 = [
  '            ',
  '  X  X  X  X',
  '   01010101 ',
  '   X101011 X',
  '   00110011 ',
  '   1     0  ',
  '   1     0  ',
  '   00   00  ',
].map(row => row.replaceAll('X', '1'));

const die0 = [
  '            ',
  '            ',
  '  0    1   0',
  '    101     ',
  '   001100   ',
  '            ',
  '   1     0  ',
  '            ',
];

export const warrior: Sprite = {
  id: 'warrior',
  size: { cols: 12, rows: 8 },
  fps: { idle: 2, attack: 12, hurt: 8, die: 6 },
  frames: {
    idle: [idle0, idle1, idle0, idle1],
    attack: [attack0, attack1, attack0],
    hurt: [hurt0, idle0],
    die: [die0, die0, die0, die0],
  },
};

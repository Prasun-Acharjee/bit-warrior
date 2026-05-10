// src/content/sprites/bug.ts
import type { Sprite } from './types';

const idle0 = [
  '  111  111  ',
  ' 1   01   1 ',
  '  101011010 ',
  '   011110   ',
  '  10101010  ',
  '   011110   ',
  ' 1        1 ',
  '   1    1   ',
];

const idle1 = [
  '   111 111  ',
  '  1  010  1 ',
  '  101011010 ',
  '   011110   ',
  '  10101010  ',
  '   011110   ',
  '  1        1',
  '    1   1   ',
];

const hurt0 = [
  '            ',
  ' X   01   X ',
  '  X01011X1  ',
  '   011110   ',
  '  X 10101 X ',
  '   011110   ',
  '            ',
  '   1    1   ',
].map(r => r.replaceAll('X', '1'));

const die0 = [
  '            ',
  '            ',
  '   0    1   ',
  '    11      ',
  '   01010    ',
  '            ',
  '            ',
  '            ',
];

export const bug: Sprite = {
  id: 'bug',
  size: { cols: 12, rows: 8 },
  fps: { idle: 3, attack: 10, hurt: 8, die: 5 },
  frames: {
    idle: [idle0, idle1, idle0, idle1],
    attack: [idle0, hurt0, idle0],   // bug doesn't attack visually in v1; reuse
    hurt: [hurt0, idle0],
    die: [die0, die0, die0, die0],
  },
};

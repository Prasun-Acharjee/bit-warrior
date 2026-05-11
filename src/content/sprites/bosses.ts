// src/content/sprites/bosses.ts
import type { Sprite } from './types';

// Sprites are 16 cols × 10 rows for bosses (bigger than normal bugs).
// Frames are kept minimal: 2 idle frames, reuse for hurt/die/attack states.

function pair(a: readonly string[], b: readonly string[]) {
  return [a, b, a, b];
}

const segfault = [
  '   111111111111 ',
  '  1 00100100 1  ',
  ' 1  01010101  1 ',
  '11   111111   11',
  '1 0  1    1  0 1',
  '1 0  1 11 1  0 1',
  ' 1   100001   1 ',
  '  1  010110  1  ',
  '   1 1    1 1   ',
  '    11    11    ',
];
const segfault2 = [
  '    11111111    ',
  '  11 00100100 11',
  ' 1   01010101  1',
  '11    111111  11',
  '1 0  1    1  0 1',
  ' 1   1 11 1   1 ',
  ' 1   100001   1 ',
  '  1  010110  1  ',
  '   11    11 1   ',
  '   1      1     ',
];

const deadlock = [
  '   01010101010  ',
  ' 0          0 0 ',
  '  10101010101   ',
  ' 0           0  ',
  '  01010101010 1 ',
  ' 1           1  ',
  '  101 0  0 101  ',
  '  010  11  010  ',
  '   1  0000  1   ',
  '    1  11  1    ',
];
const deadlock2 = [
  ' 0 10101010101  ',
  '             0 0',
  '  10101010101   ',
  ' 0           0  ',
  '  01010101010 1 ',
  ' 1           1  ',
  '  101 0  0 101  ',
  '   01  11  010  ',
  '   1  1111  1   ',
  '   1  0  0  1   ',
];

const heap_corrupt = [
  '      11111     ',
  '    1 00010 1   ',
  '   1 0101010 1  ',
  '  1 01001001 0  ',
  '  0 11010110 1  ',
  ' 1   001100   1 ',
  '  1 11    11 1  ',
  '   01      10   ',
  '    1      1    ',
  '   11      11   ',
];
const heap_corrupt2 = [
  '     11111      ',
  '    1 00010 1   ',
  '   1 0101010 1  ',
  '  1 01001001 0  ',
  '  0 11010110 1  ',
  ' 1   001100   1 ',
  '  1 11    11 1  ',
  '    01    10    ',
  '   1        1   ',
  '   11      11   ',
];

const stack_smash = [
  ' 1            1 ',
  '11            11',
  '1 0 1010101 0 1 ',
  '1  0 11111 0  1 ',
  '1   01010101  1 ',
  ' 1   00100   1  ',
  '  1 1     1 1   ',
  '   100   001    ',
  '   1 01 10 1    ',
  '   1   01  1    ',
];
const stack_smash2 = [
  '1              1',
  ' 1            1 ',
  '1 0 1010101 0 1 ',
  '1  0 11111 0  1 ',
  '1   01010101  1 ',
  ' 1   00100   1  ',
  ' 1  1     1  1  ',
  '   100   001    ',
  '   1 01 10 1    ',
  '   1   01  1    ',
];

const kernel_oops = [
  '  11        11  ',
  ' 1 0        0 1 ',
  '1 0 11111111 0 1',
  '1 0 01010101 0 1',
  '1 1  100110  1 1',
  ' 1   011001   1 ',
  '  1 1      1 1  ',
  '   1 100001 1   ',
  '   1 010010 1   ',
  '    11    11    ',
];
const kernel_oops2 = [
  ' 11          11 ',
  '1 0          0 1',
  '1 0 11111111 0 1',
  '1 0 01010101 0 1',
  '1 1  100110  1 1',
  '  1  011001  1  ',
  '  1  1    1  1  ',
  '   1 100001 1   ',
  '   1 010010 1   ',
  '   11      11   ',
];

const fps = { idle: 2, attack: 8, hurt: 8, die: 4 };

export const bosses: Record<string, Sprite> = {
  SEGFAULT: {
    id: 'SEGFAULT',
    size: { cols: 16, rows: 10 },
    fps,
    frames: {
      idle: pair(segfault, segfault2),
      attack: pair(segfault2, segfault),
      hurt: pair(segfault, segfault2),
      die: [segfault, segfault2, segfault2, segfault2],
    },
  },
  DEADLOCK: {
    id: 'DEADLOCK',
    size: { cols: 16, rows: 10 },
    fps,
    frames: {
      idle: pair(deadlock, deadlock2),
      attack: pair(deadlock2, deadlock),
      hurt: pair(deadlock, deadlock2),
      die: [deadlock, deadlock2, deadlock2, deadlock2],
    },
  },
  HEAP_CORRUPT: {
    id: 'HEAP_CORRUPT',
    size: { cols: 16, rows: 10 },
    fps,
    frames: {
      idle: pair(heap_corrupt, heap_corrupt2),
      attack: pair(heap_corrupt2, heap_corrupt),
      hurt: pair(heap_corrupt, heap_corrupt2),
      die: [heap_corrupt, heap_corrupt2, heap_corrupt2, heap_corrupt2],
    },
  },
  STACK_SMASH: {
    id: 'STACK_SMASH',
    size: { cols: 16, rows: 10 },
    fps,
    frames: {
      idle: pair(stack_smash, stack_smash2),
      attack: pair(stack_smash2, stack_smash),
      hurt: pair(stack_smash, stack_smash2),
      die: [stack_smash, stack_smash2, stack_smash2, stack_smash2],
    },
  },
  KERNEL_OOPS: {
    id: 'KERNEL_OOPS',
    size: { cols: 16, rows: 10 },
    fps,
    frames: {
      idle: pair(kernel_oops, kernel_oops2),
      attack: pair(kernel_oops2, kernel_oops),
      hurt: pair(kernel_oops, kernel_oops2),
      die: [kernel_oops, kernel_oops2, kernel_oops2, kernel_oops2],
    },
  },
};

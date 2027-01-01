import { ArenaWell } from '../arenas/arena-well';

// The opening about whoever plays (ArenaWell), as the card has it: how much is left of what is so high over them and
// stands at a row so far past theirs, at a point of the canvas. well: its middle there, from the canvas's foot up, how
// wide it is, and how much of it is open. ground: solid ground is opened less far.
export const wells = `float left(vec4 well, vec3 by, vec2 on) {
  float over = smoothstep(0.0, ${ArenaWell.stub.toFixed(2)}, by.x), before = smoothstep(-0.1, 0.5, by.y);
  float far = well.z * (by.z > 0.5 ? ${ArenaWell.ground.toFixed(3)} : 1.0 + ${ArenaWell.more.toFixed(3)} * max(0.0, by.x));
  return 1.0 - well.w * over * before * smoothstep(1.0, ${ArenaWell.whole.toFixed(2)}, length(on - well.xy) / far);
}`;

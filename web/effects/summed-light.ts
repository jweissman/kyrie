// How light is added to light, for everything that lays it or reads it (OR-14296, DR-714). Many lights of one colour
// come to a brighter light of that colour, and never to white: what they come to is held by the brightest of its three
// colours, and the other two go with it. So how much light there is shows by how far it goes, before how white it is.

// As a light is laid on the picture of the floor's light: a part that the canvas's own blending (one, and one less the
// colour) adds to those there already, exactly, in eight bits. A light is so many times what is lit by it.
export const laid = 'vec3 laid(vec3 more) { return 1.0 - exp(-0.5 * max(more, 0.0)); }';

// summed: all the light that was laid at a place. held: as much of a light as is seen: the same until its brightest
// colour is so much (from), and from there on ever less more, up to a most (to).
export const summed = `vec3 summed(vec3 part) { return -2.0 * log(max(1.0 - part, 0.002)); }
vec3 held(vec3 c, float from, float to) {
  float most = max(c.r, max(c.g, c.b)), on = max(0.0, most - from), room = to - from;
  return c * (min(most, from) + room * on / (on + room)) / max(most, 0.001);
}`;

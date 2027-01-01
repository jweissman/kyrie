import type { Sight } from './figure-crowd';

const words = [`#version 300 es
in vec2 at;
out vec2 put;
void main() { put = at * .5 + .5; gl_Position = vec4(at, .9, 1); }`, `#version 300 es
precision highp float;
in vec2 put;
uniform sampler2D stone;
uniform vec4 lens;
uniform vec2 canvas;
out vec4 shown;
void main() {
  vec2 page = vec2(put.x, 1. - put.y) * canvas, off = (page - canvas * .5) / max(canvas.x, canvas.y);
  shown = vec4(texture(stone, (lens.xy + page / lens.z) / 3.).rgb * (.92 - .62 * smoothstep(.16, .7, length(off))), 1);
}`];

// The floor that figures are looked at on by themselves: flags of stone, half a square each, drawn once and laid over
// and over.
export class FigureGround {
  private static readonly flags = 6;
  private readonly program: WebGLProgram;
  private readonly vao: WebGLVertexArrayObject;
  private readonly stone: WebGLTexture;
  private seed = 7;
  constructor(private readonly gl: WebGL2RenderingContext) {
    const program = this.program = gl.createProgram();
    for (const [n, kind] of [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].entries()) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, words[n]!);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'at');
    gl.linkProgram(program);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.stone = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.stone);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.flags());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  private chance(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }
  private flags(): HTMLCanvasElement {
    const { flags } = FigureGround, one = 128, out = document.createElement('canvas'), on = out.getContext('2d')!;
    out.width = out.height = flags * one;
    this.seed = 7;
    for (let n = 0; n < flags * flags; n++) {
      const x = n % flags * one, y = Math.floor(n / flags) * one, v = this.chance() * 10 - 5;
      on.fillStyle = `rgb(${96 + v}, ${91 + v}, ${86 + v})`;
      on.fillRect(x, y, one, one);
      for (let k = 0; k < 160; k++) {
        on.fillStyle = this.chance() > 0.5 ? 'rgba(255, 248, 235, .035)' : 'rgba(0, 0, 0, .05)';
        on.fillRect(x + this.chance() * one, y + this.chance() * one, 1 + this.chance() * 9, 1 + this.chance() * 4);
      }
      on.fillStyle = 'rgba(255, 246, 228, .08)';
      on.fillRect(x + 1, y + 1, one - 2, 2); on.fillRect(x + 1, y + 1, 2, one - 2);
      on.fillStyle = 'rgba(18, 16, 15, .55)';
      on.fillRect(x, y + one - 2, one, 2); on.fillRect(x + one - 2, y, 2, one);
    }
    return out;
  }
  lay({ left, top, unit, canvas }: Sight): void {
    const { gl, program } = this;
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(program);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.stone);
    gl.uniform4f(gl.getUniformLocation(program, 'lens'), left, top, unit, 0);
    gl.uniform2f(gl.getUniformLocation(program, 'canvas'), ...canvas);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }
}

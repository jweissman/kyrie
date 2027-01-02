// One of the programs that solids are drawn by. It is asked to be made, and is taken up when the card has made it.
export class SolidProgram {
  private readonly made: WebGLProgram;
  private readonly at = new Map<string, WebGLUniformLocation | null>();
  constructor(private readonly gl: WebGL2RenderingContext, corners: string, inks: string) {
    this.made = gl.createProgram();
    for (const [kind, words] of [[gl.VERTEX_SHADER, corners], [gl.FRAGMENT_SHADER, inks]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, words); gl.compileShader(shader); gl.attachShader(this.made, shader);
    }
    gl.linkProgram(this.made);
  }
  // Whether the card has made it, where it can say so without one's waiting for it.
  get ready(): boolean {
    const more = this.gl.getExtension('KHR_parallel_shader_compile');
    if (more && !(this.gl.getProgramParameter(this.made, more.COMPLETION_STATUS_KHR) as boolean)) { return false; }
    if (!(this.gl.getProgramParameter(this.made, this.gl.LINK_STATUS) as boolean)) {
      const told = (this.gl.getAttachedShaders(this.made) ?? []).map(s => this.gl.getShaderInfoLog(s)).join(' ');
      throw new Error(`The card has not made a program: ${this.gl.getProgramInfoLog(this.made)} ${told}`);
    }
    return true;
  }
  private where(name: string): WebGLUniformLocation | null {
    if (!this.at.has(name)) { this.at.set(name, this.gl.getUniformLocation(this.made, name)); }
    return this.at.get(name)!;
  }
  // Taken up, with its values, four numbers to each or sixteen, or so many fours; and its pictures, by which kind each
  // is.
  use(values: Readonly<Record<string, readonly number[]>>,
    pictures: Readonly<Record<string, readonly [number, WebGLTexture]>> = {}): void {
    const { gl } = this;
    gl.useProgram(this.made);
    for (const [name, all] of Object.entries(values)) {
      if (all.length === 16) { gl.uniformMatrix4fv(this.where(name), false, all); }
      else { gl.uniform4fv(this.where(name), all); }
    }
    for (const [i, [name, [kind, picture]]] of Object.entries(pictures).entries()) {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(kind, picture); gl.uniform1i(this.where(name), i);
    }
    gl.activeTexture(gl.TEXTURE0);
  }
}

import { Euler, Matrix4, Matrix3 } from 'three';
import type { Chapter } from '../core/state';
import { form, surface } from './forms';

const vertexShader = `#version 300 es
precision highp float;
in vec3 position;
in vec3 normal;
uniform mat4 projectionMatrix,modelViewMatrix;
uniform mat3 normalMatrix;
in vec3 goal;
in vec3 goalNormal;
in vec2 crossSection;
uniform float blend;
out vec3 n, p, local;
out vec2 section;
void main(){
  vec3 pos = mix(position,goal,blend);
  n = normalMatrix * mix(normal,goalNormal,blend);
  local = pos;
  section = crossSection;
  vec4 v = modelViewMatrix * vec4(pos,1.);
  p = v.xyz;
  gl_Position = projectionMatrix * v;
}`;

// A compact, procedural studio environment. The horizon, ground bounce,
// narrow soft boxes and rim are evaluated in reflection space.
const fragmentShader = `#version 300 es
precision highp float;
out vec4 color;
in vec3 n, p, local;
in vec2 section;
float band(float y, float r, float soft){
  return 1.-smoothstep(r,r+soft,abs(y));
}
void main(){
  vec3 V = normalize(-p);
  vec3 N = normalize(n);
  float u = atan(section.y, section.x);
  float sharpness = 1.-smoothstep(.012,.045,fwidth(u));
  vec3 R = reflect(-V,N);
  R.y += sin(84.*u)*.029*sharpness;
  float horizon = R.y + .12*sin(5.*R.x+1.)+.045*cos(9.*R.z);
  vec3 ink = vec3(.025,.039,.064);
  vec3 steel = vec3(.47,.57,.68);
  vec3 white = vec3(.99,.99,1.);
  vec3 sky = mix(vec3(1.,.988,.96),vec3(.31,.47,.64),pow(clamp(horizon,0.,1.),.72));
  vec3 sea = mix(steel,ink,smoothstep(-.94,.05,horizon));
  sea += .3*smoothstep(-.45,-.1,horizon)*smoothstep(.1,.97,R.z);
  sea += .09*band(horizon+.34,.02,.13);
  vec3 c = mix(sea,sky,smoothstep(-.05,.08,horizon));
  float strip = R.x+.42*R.z-.11*sin(7.*R.y);
  c = mix(c,ink,.94*band(strip-.39,.11,.12)*smoothstep(-.65,.35,R.y));
  c = mix(c,white,.92*band(strip-.58,.018,.06));
  c = mix(c,ink,.8*band(strip+.69,.05,.13));
  c += .57*band(strip+.865,.037,.09);
  c += .7*band(R.z+.5*R.y-.34,.095,.16)*smoothstep(.1,.9,-R.y);
  c += .52*band(horizon+.17,.002,.014)*smoothstep(-.5,.6,R.x);
  c += .72*band(horizon-.15,.014,.08);
  float facing = dot(N,normalize(local));
  float ao = smoothstep(-.83,.38,facing);
  c = mix(c*.28,c,.22+ao*.78);
  c += .28*band(facing+.62,.025,.14);
  float rim = 1.-abs(dot(N,V));
  c = mix(c,vec3(.87,.94,1.),.74*pow(rim,4.));
  float grain = fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.54);
  float grooves = (.5+.5*cos(84.*u))*(1.-smoothstep(.012,.05,fwidth(u)));
  c += (.5-grain)*.035;
  c *= 1.-.22*grooves;
  color = vec4(c,1.);
}`;

export function sculpture(canvas: HTMLCanvasElement, start: Chapter) {
  const context = canvas.getContext('webgl2', {
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  });
  if (!context) throw Error('WebGL unavailable');
  const gl = context;
  const program = gl.createProgram()!;
  function compile(type: number, source: string) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader) || 'Shader error');
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  compile(gl.VERTEX_SHADER, vertexShader);
  compile(gl.FRAGMENT_SHADER, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('Program link failed');
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);

  const buffers: WebGLBuffer[] = [];
  function attribute(name: string, components: number, data: Float32Array) {
    const buffer = gl.createBuffer()!;
    buffers.push(buffer);
    const location = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(location, components, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(location);
    return buffer;
  }
  const { indices, cross } = surface();
  const index = gl.createBuffer()!;
  buffers.push(index);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  attribute('crossSection', 2, cross);

  const cache = new Map([[start, form(start)]]);
  let target = cache.get(start)!;
  const position = target.positions.slice(),
    normal = target.normals.slice();
  const channels = [
    {
      key: 'positions',
      data: position,
      from: attribute('position', 3, position),
      to: attribute('goal', 3, position),
    },
    {
      key: 'normals',
      data: normal,
      from: attribute('normal', 3, normal),
      to: attribute('goalNormal', 3, normal),
    },
  ] as const;
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const mix = uniform('blend'),
    view = uniform('modelViewMatrix'),
    orientation = uniform('normalMatrix');
  const extent = 0.1 * Math.tan((11 * Math.PI) / 180);
  const projection = new Matrix4().makePerspective(-extent, extent, extent, -extent, 0.1, 20);
  gl.uniformMatrix4fv(uniform('projectionMatrix'), false, projection.elements);
  const matrix = new Matrix4(),
    rotation = new Euler(),
    normals = new Matrix3();
  let blend = 1;
  return {
    change(id: Chapter) {
      const next = cache.get(id) ?? form(id);
      cache.set(id, next);
      // Bake the currently displayed shape before replacing the target. This also
      // works when a swipe reverses a transition partway through an animation.
      for (const channel of channels) {
        const { data, key, from, to } = channel;
        const end = target[key];
        if (blend === 1) data.set(end);
        else for (let i = 0; i < data.length; i++) data[i] += (end[i] - data[i]) * blend;
        gl.bindBuffer(gl.ARRAY_BUFFER, from);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
        gl.bindBuffer(gl.ARRAY_BUFFER, to);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, next[key]);
      }
      target = next;
      blend = 0;
    },
    size(px: number) {
      canvas.width = canvas.height = px;
      gl.viewport(0, 0, px, px);
    },
    draw(amount: number, x = 0, y = 0, z = 0, lift = 0) {
      blend = amount;
      matrix.makeRotationFromEuler(rotation.set(x, y, z)).setPosition(0, lift, -5.32);
      gl.uniform1f(mix, blend);
      gl.uniformMatrix4fv(view, false, matrix.elements);
      gl.uniformMatrix3fv(orientation, false, normals.setFromMatrix4(matrix).elements);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      buffers.forEach((buffer) => gl.deleteBuffer(buffer));
      gl.deleteProgram(program);
    },
  };
}

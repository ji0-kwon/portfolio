/**
 * 해변 그림의 물을 일렁이게 그린다 (About 위에 해변이 걸쳐 있을 때).
 * - 지영님 해변 그림을 그대로 쓰고, 물(파란 곳)만 물가 줄에 수직인 방향(모래 쪽)으로 살짝 밀고 당긴다. 모래(베이지)는 움직이지 않아 원래 그림과 똑같다.
 * - 물결 줄은 그림의 거품 줄처럼 가로로 눕는다 (방향: lib/shore.ts shoreWaveDir)
 * - 화면에 보이는 물가 줄만 그린다(scissor). 나머지는 투명이라 아래의 원래 그림이 보인다.
 * WebGL이 없으면 createShore가 null을 돌려주고, 원래 그림이 멈춘 채로 남는다.
 */
import { shoreWaveDir } from './shore'

export type ShoreGl = {
  setImage(img: HTMLImageElement): void
  hasImage(): boolean
  resize(width: number, height: number): void
  /** rows: 그릴 무대 줄 [위, 아래] (CSS px), scale: 캔버스 px ÷ CSS px, strength: 일렁임 세기 0~1 */
  draw(u: { time: number; strength: number; rows: [number, number]; scale: number }): void
  /** 다 지운다 (투명 → 원래 그림) */
  clear(): void
  dispose(): void
}

const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D art;
uniform vec2 res, img;
uniform vec2 dir;
uniform float time, strength;

float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
vec3 artAt(vec2 at){return texture2D(art,clamp(at/img,.001,.999)).rgb;}

void main(){
  vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);
  /* CSS와 같게: object-fit: cover, object-position 50% 100% */
  float k=max(res.x/img.x,res.y/img.y);
  vec2 at=(px-(res-img*k)*vec2(.5,1.))/k;

  /* 바다 캔버스와 같은 물결, 방향만 이 그림의 물가 줄에 맞춤(모래 쪽으로 밀려옴). 크기는 조금 작게 */
  vec2 p=at/img.y;
  vec2 side=vec2(-dir.y,dir.x);
  float s=dot(p,dir),n=dot(p,side);
  float bend=nz(vec2(n*3.,time*.15))*5.;
  float a=s*21.-time*1.7+bend,b=s*9.-time*.95+bend*.6+2.;
  float u=img.y/1357.;
  vec2 d=dir*((sin(a)+.35*sin(2.*a+.6))*4.+sin(b)*6.)*u;
  d+=(vec2(nz(p*5.+vec2(time*.22,0.)),nz(p*5.+vec2(7.,time*.2)))-.5)*10.*u;

  /* 물만 움직인다: 모래(빨강이 파랑보다 큰 곳)는 그대로 */
  vec3 here=artAt(at);
  float wet=(1.-smoothstep(-.02,.06,here.r-here.b))*strength;
  vec3 c=artAt(at-d*wet);
  c*=1.+sin(b+1.4)*.04*wet;
  gl_FragColor=vec4(c,1.);
}`

function compile(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type)
  if (!sh) return null
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(sh))
    return null
  }
  return sh
}

export function createShore(canvas: HTMLCanvasElement): ShoreGl | null {
  // 투명 바탕: 그리지 않은 줄은 아래 원래 그림이 비친다
  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
  })
  if (!gl) return null
  const vs = compile(gl, gl.VERTEX_SHADER, VERT)
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG)
  const program = gl.createProgram()
  if (!vs || !fs || !program) return null
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const attr = gl.getAttribLocation(program, 'a')
  gl.enableVertexAttribArray(attr)
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0)

  const loc = (name: string) => gl.getUniformLocation(program, name)
  const U = { res: loc('res'), img: loc('img'), dir: loc('dir'), time: loc('time'), strength: loc('strength') }

  const texture = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.uniform1i(loc('art'), 0)

  let imgSize: [number, number] | null = null

  return {
    setImage(img) {
      if (!img.naturalWidth) return
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)
      imgSize = [img.naturalWidth, img.naturalHeight]
    },
    hasImage: () => imgSize !== null,
    resize(width, height) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      gl.viewport(0, 0, width, height)
    },
    draw({ time, strength, rows, scale }) {
      if (!imgSize) return
      const top = Math.floor(rows[0] * scale)
      const bottom = Math.min(canvas.height, Math.ceil(rows[1] * scale))
      if (bottom <= top) return
      // WebGL은 아래에서부터 센다
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(0, canvas.height - bottom, canvas.width, bottom - top)
      gl.uniform2f(U.res, canvas.width, canvas.height)
      gl.uniform2f(U.img, imgSize[0], imgSize[1])
      const [dx, dy] = shoreWaveDir(imgSize[0], imgSize[1])
      gl.uniform2f(U.dir, dx, dy)
      gl.uniform1f(U.time, time)
      gl.uniform1f(U.strength, strength)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    clear() {
      gl.disable(gl.SCISSOR_TEST)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
    },
    // 바다 캔버스처럼 WebGL을 끄지 않고 자원만 돌려준다 (같은 캔버스로 다시 만들 수 있게)
    dispose() {
      gl.deleteTexture(texture)
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    },
  }
}

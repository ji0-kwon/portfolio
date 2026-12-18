/**
 * 바다와 덮치는 파도를 캔버스 한 장(WebGL)에 함께 그린다.
 * - 바다: 지영님 수채화 바다 그림을 그대로 쓰되, 물결처럼 살짝 밀고 당겨 일렁이게 한다 (시안의 tide 셰이더).
 * - 파도: 바다 그림에서 잘라 낸 옅은 물빛 층(wave-band)이 밀려오고, 앞선에는 해변 그림의 흰 거품 결(wave-foam)이 얹힌다.
 *   도형 대신 그림 조각을 써서 배경과 같은 붓 자국·종이 결이 난다. 모양(굴곡·꼬리)만 여기서 정한다. 띠 자리는 lib/waveStrips.ts.
 * WebGL이 없으면 createSea가 null을 돌려주고, 화면에는 멈춘 바다 그림이 남는다.
 */
import { WAVE_DIR, WAVE_LENGTH } from './motion'
import { BAND, FOAM } from './waveStrips'

export type SeaUniforms = {
  /** 초 */
  time: number
  /** 파도 앞선 위치 (waveFront) */
  front: number
  /** 1 = 꽉 채움. 조금 크게 그려 가장자리가 비지 않게 한다 */
  zoom: number
  /** CSS object-position과 같은 0~1 */
  pos: [number, number]
  /** 캔버스 px만큼 그림을 살짝 흘린다 */
  drift: [number, number]
}

export type SeaGl = {
  setImage(img: HTMLImageElement): void
  hasImage(): boolean
  resize(width: number, height: number): void
  draw(u: SeaUniforms): void
  dispose(): void
}

const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D art, bandArt, foamArt;
uniform vec2 res, img, pos, drift;
uniform float time, zoom, front;
const vec2 DIR = vec2(${WAVE_DIR[0].toFixed(6)}, ${WAVE_DIR[1].toFixed(6)});
const vec2 SIDE = vec2(${(-WAVE_DIR[1]).toFixed(6)}, ${WAVE_DIR[0].toFixed(6)});
const float LEN = ${WAVE_LENGTH.toFixed(3)};
/* 띠 크기 (그림 높이 단위): 깊이, 옆 길이 */
const vec2 BAND = vec2(${(BAND.depth[1] - BAND.depth[0]).toFixed(4)}, ${(BAND.side[1] - BAND.side[0]).toFixed(4)});
const vec2 FOAM = vec2(${(FOAM.depth[1] - FOAM.depth[0]).toFixed(4)}, ${(FOAM.side[1] - FOAM.side[0]).toFixed(4)});

float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*nz(p);p=p*2.03+17.3;a*=.5;}return v;}
vec3 seaAt(vec2 at){return texture2D(art,clamp(at/img,.001,.999)).rgb;}
/* 0 → 1 → 0으로 접히는 반복: 띠보다 긴 화면에서 띠를 거울처럼 잇는다 */
float mirror(float x){return 1.-abs(1.-mod(x,2.));}

void main(){
  vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);
  /* object-fit: cover + object-position, 조금 크게 */
  float k=max(res.x/img.x,res.y/img.y)*zoom;
  vec2 at=(px+drift)/k+(img-res/k)*pos;

  /* ── 일렁이는 바다: 해변 쪽일수록 크게, 모래는 거의 그대로 ── */
  vec2 p=at/img.y;
  float s=dot(p,DIR),n=dot(p,SIDE);
  float shore=smoothstep(.55,1.55,s);
  float bend=nz(vec2(n*3.,time*.15))*5.+nz(vec2(n*7.,time*.25))*.7;
  float a=s*21.-time*1.7+bend,b=s*9.-time*.95+bend*.6+2.;
  float roll=sin(a)+.35*sin(2.*a+.6);
  float u=img.y/1357.;
  vec2 d=DIR*(roll*(3.+13.*shore)+sin(b)*(7.+8.*shore))*u;
  d+=(vec2(nz(p*5.+vec2(time*.22,0.)),nz(p*5.+vec2(7.,time*.2)))-.5)*14.*u;
  vec3 here=seaAt(at);
  float sand=smoothstep(-.02,.06,here.r-here.b);
  d*=1.-sand*.8;
  vec3 c=seaAt(at-d);
  float crest=pow(.5+.5*sin(a+1.2),3.),swell=sin(b+1.4);
  c*=1.+swell*.07*(1.-sand);
  c=mix(c,vec3(.93,.96,.95),crest*shore*(1.-sand)*.2*smoothstep(.3,.7,nz(vec2(n*14.,s*5.-time*.4))));

  /* ── 덮치는 파도 (화면 높이 단위 좌표) ── */
  vec2 sp=px/res.y;
  float sq=dot(sp,DIR),sn=dot(sp,SIDE);
  /* 앞선: 바다 그림의 물결처럼 둥근 굴곡 */
  float lobe=(fbm(vec2(sn*1.7,time*.12+front*2.))-.5)*.3+abs(nz(vec2(sn*5.5,time*.18))-.5)*.16+abs(nz(vec2(sn*15.,time*.3+front*4.))-.5)*.05;
  float t=front+lobe-sq;              /* 앞선에서 뒤로 들어간 깊이. 0보다 작으면 앞선 앞 */
  if(t>-.09&&t<LEN+.25){
    vec2 wq=vec2(t,sn);                /* 파도와 함께 움직이는 좌표 */
    float wash=fbm(wq*vec2(4.,4.5)+3.)-.5;
    float fade=1.-smoothstep(LEN*.45,LEN,t+wash*.15);   /* 뒤쪽은 바다에 섞이며 사라진다 */
    /* 그림 조각은 배경 그림과 같은 크기로 입힌다 (화면 높이 단위 → 그림 높이 단위) */
    float toP=res.y/(k*img.y);
    float d=t*toP,side=sn*toP;

    /* 물빛 층: 앞선이 모래 바로 앞의 가장 옅은 물빛, 뒤로 갈수록 바다 그림의 깊은 색 */
    vec2 bq=vec2(clamp(1.-d/BAND.x,.002,.998),mirror(side/BAND.y+.3));
    vec3 band=texture2D(bandArt,bq).rgb;
    float inside=smoothstep(-.003,.01,t);
    c=mix(c,band,inside*fade*.94);

    /* 거품: 해변 그림의 흰 거품 결. 앞선 띠는 굵은 거품, 그 뒤로 가는 거품 줄이 풀려 간다 */
    float fa=1.-(.03+max(d,0.))/FOAM.x;
    float froth=texture2D(foamArt,vec2(clamp(fa,.001,.999),mirror(side/FOAM.y+.1))).r;
    float tt=t+(fbm(vec2(sn*60.,t*40.))-.5)*.012;
    float w=.014+.03*smoothstep(.35,.75,nz(vec2(sn*9.,time*.3)));
    float crest=(1.-smoothstep(w*.5,w,tt))*smoothstep(-.004,0.,tt);
    /* 앞선 앞(t<0)은 띠 끝 한 줄이 늘어나 줄무늬가 되므로 쓰지 않는다 */
    float foam=max(crest*smoothstep(.05,.45,froth+.25*nz(px*.06)),froth*(1.-smoothstep(.25,.5,d))*smoothstep(-.002,.006,t));
    c=mix(c,vec3(.96,.97,.95),foam*fade*.95);

    /* 앞선 앞에 튀는 물방울 */
    vec2 g=wq*70.;
    vec2 cell=floor(g),f=fract(g)-.5;
    vec2 o=(vec2(h(cell+3.1),h(cell+7.7))-.5)*.5;
    /* 그림 속 물보라처럼 작고 드문드문 (둥근 도형처럼 보이지 않게) */
    float rad=.08+.14*h(cell+11.);
    float keep=step(h(cell+1.3),.2*(1.-smoothstep(0.,.05,-t)))*step(t,0.);
    float drop=(1.-smoothstep(rad*.6,rad,length(f-o)))*keep;
    c=mix(c,vec3(.97,.98,.97),drop*.85);
  }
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

export function createSea(canvas: HTMLCanvasElement): SeaGl | null {
  const gl = canvas.getContext('webgl', {
    alpha: false,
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
  const U = { res: loc('res'), img: loc('img'), pos: loc('pos'), drift: loc('drift'), time: loc('time'), zoom: loc('zoom'), front: loc('front') }

  let disposed = false
  /** 텍스처 칸(unit)마다 하나. 그림이 오기 전에는 1×1 색 한 점으로 채워 둔다 */
  const makeTexture = (unit: number, uniform: string, fill: [number, number, number]) => {
    const tex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(fill))
    gl.uniform1i(loc(uniform), unit)
    return tex
  }
  const upload = (unit: number, tex: WebGLTexture | null, img: HTMLImageElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)
  }
  /** 파도 무늬 띠는 여기서 불러온다 (작은 그림 두 장, 파도가 화면에 들어오기 전에 도착한다) */
  const loadStrip = (unit: number, tex: WebGLTexture | null, src: string) => {
    const img = new Image()
    img.onload = () => {
      if (!disposed && !gl.isContextLost()) upload(unit, tex, img)
    }
    img.src = src
  }

  const texture = makeTexture(0, 'art', [20, 50, 90])
  const bandTex = makeTexture(1, 'bandArt', [140, 185, 215])
  const foamTex = makeTexture(2, 'foamArt', [0, 0, 0])
  loadStrip(1, bandTex, '/images/wave-band.webp')
  loadStrip(2, foamTex, '/images/wave-foam.webp')

  let imgSize: [number, number] | null = null

  return {
    setImage(img) {
      if (!img.naturalWidth) return
      upload(0, texture, img)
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
    draw(u) {
      if (!imgSize) return
      gl.uniform2f(U.res, canvas.width, canvas.height)
      gl.uniform2f(U.img, imgSize[0], imgSize[1])
      gl.uniform2f(U.pos, u.pos[0], u.pos[1])
      gl.uniform2f(U.drift, u.drift[0], u.drift[1])
      gl.uniform1f(U.time, u.time)
      gl.uniform1f(U.zoom, u.zoom)
      gl.uniform1f(U.front, u.front)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    // 캔버스의 WebGL을 끄지(loseContext) 않고 자원만 돌려준다. 같은 캔버스로 다시 만들 수 있어야 한다
    // (개발 모드는 화면을 두 번 붙였다 떼고, 휴대폰은 앱 전환 뒤 다시 붙인다)
    dispose() {
      disposed = true
      gl.deleteTexture(texture)
      gl.deleteTexture(bandTex)
      gl.deleteTexture(foamTex)
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    },
  }
}

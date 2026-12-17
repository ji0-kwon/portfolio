/**
 * 바다와 덮치는 파도를 캔버스 한 장(WebGL)에 함께 그린다.
 * - 바다: 지영님 수채화 바다 그림을 그대로 쓰되, 물결처럼 살짝 밀고 당겨 일렁이게 한다 (시안의 tide 셰이더).
 * - 파도: 바다 그림과 같은 기울기로 물결 모양 색 층이 겹쳐 밀려온다.
 *   앞쪽은 흰 거품 선과 튀는 물방울, 뒤쪽은 거품이 풀리며 바다에 섞인다. 그림자는 넣지 않는다.
 * WebGL이 없으면 createSea가 null을 돌려주고, 화면에는 멈춘 바다 그림이 남는다.
 */
import { WAVE_DIR, WAVE_LENGTH } from './motion'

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
uniform sampler2D art;
uniform vec2 res, img, pos, drift;
uniform float time, zoom, front;
const vec2 DIR = vec2(${WAVE_DIR[0].toFixed(6)}, ${WAVE_DIR[1].toFixed(6)});
const vec2 SIDE = vec2(${(-WAVE_DIR[1]).toFixed(6)}, ${WAVE_DIR[0].toFixed(6)});
const float LEN = ${WAVE_LENGTH.toFixed(3)};

float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*nz(p);p=p*2.03+17.3;a*=.5;}return v;}
vec3 seaAt(vec2 at){return texture2D(art,clamp(at/img,.001,.999)).rgb;}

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
    float grain=h(floor(px*.5))-.5;
    float fade=1.-smoothstep(LEN*.45,LEN,t+wash*.15);   /* 뒤쪽은 바다에 섞이며 사라진다 */

    /* 물결 모양 색 층 4겹: 앞에서 뒤로 옅은 물빛 → 밝은 파랑 → 파랑 → 남색.
       수채화처럼 가장자리가 번지고, 물감이 고이는 가장자리는 조금 진하다 */
    vec3 band=vec3(0.);float inside=0.,rim=0.,sparkle=0.;
    for(int i=0;i<4;i++){
      float fi=float(i);
      float edge=fi*.17+(nz(vec2(sn*2.3+fi*5.1,time*.1+fi))-.5)*.12+abs(nz(vec2(sn*9.+fi*3.,time*.2))-.5)*.05;
      float e=t+wash*.03;
      float on=smoothstep(edge-.008,edge+.03,e);
      vec3 ink=i==0?vec3(.64,.78,.87):i==1?vec3(.42,.6,.78):i==2?vec3(.23,.42,.64):vec3(.11,.27,.47);
      band=mix(band,ink,on);inside=max(inside,on);
      if(i>0){
        rim=max(rim,smoothstep(edge-.004,edge+.012,e)*(1.-smoothstep(edge+.012,edge+.06,e)));
        /* 반짝이는 점선: 가장자리 바로 뒤에 작은 점이 띄엄띄엄 */
        float a2=sn*230.+fi*7.;
        float dotOn=step(.5,h(vec2(floor(a2),fi)))*(1.-smoothstep(.18,.32,abs(fract(a2)-.5)));
        sparkle=max(sparkle,dotOn*(1.-smoothstep(.0012,.0035,abs(t-edge-.024))));
      }
    }
    c=mix(c,band*(1.-rim*.14)+wash*.22+grain*.06,inside*fade*.68);
    c=mix(c,vec3(.95,.97,.96),sparkle*fade*.85);

    /* 앞쪽 흰 거품 선: 두께가 고르지 않다 */
    float tt=t+(fbm(vec2(sn*60.,t*40.))-.5)*.012;
    float w=.012+.03*smoothstep(.35,.75,nz(vec2(sn*9.,time*.3)));
    float foam=(1.-smoothstep(w*.55,w,tt))*smoothstep(-.004,0.,tt);
    c=mix(c,vec3(.96,.97,.95),foam*.95);

    /* 거품 바로 뒤: 흰 물이 성기게 풀리며 점점 사라진다 */
    float lace=smoothstep(.5,.75,fbm(wq*vec2(9.,11.)+vec2(0.,time*.05)))*(1.-smoothstep(.04,.45,t))*step(0.,t);
    c=mix(c,vec3(.92,.95,.95),lace*.55);

    /* 앞선 앞에 튀는 물방울 */
    vec2 g=wq*70.;
    vec2 cell=floor(g),f=fract(g)-.5;
    vec2 o=(vec2(h(cell+3.1),h(cell+7.7))-.5)*.5;
    float rad=.12+.22*h(cell+11.);
    float keep=step(h(cell+1.3),.45*(1.-smoothstep(0.,.08,-t)))*step(t,0.);
    float drop=(1.-smoothstep(rad*.6,rad,length(f-o)))*keep;
    c=mix(c,vec3(.97,.98,.97),drop*.9);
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

  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

  let imgSize: [number, number] | null = null

  return {
    setImage(img) {
      if (!img.naturalWidth) return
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
      gl.deleteTexture(texture)
      gl.deleteProgram(program)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    },
  }
}

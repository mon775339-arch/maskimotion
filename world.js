// The world behind the page: ink valley, glowing logo, dragon, and the vortex of project cards. Plain WebGL2, no libraries.
window.World = (() => {
const FT = Math.tan(Math.PI / 8), PLANE = 10;            // camera lens; distance of the flat layer (logo, resting dragon)
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
let gl, cv, W = 1, H = 1, dpr = 1, calm = false, prog = {}, buf = {}, tex = {}, cards = [], proj = new Float32Array(16);

const NOISE = `
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
`;
const HEAD = '#version 300 es\nprecision highp float;\n';
const SRC = {
  bg: [`in vec2 p;out vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}`, NOISE + `
in vec2 v;out vec4 o;uniform vec2 res,look;uniform float time,land,rise,lamp,side;
float ridge(float x){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*abs(n1(x)*2.-1.);x=x*2.07+3.1;a*=.48;}return 1.-s;}
void main(){
  vec2 q=vec2(v.x*res.x/res.y,v.y);float y=q.y*.5+.5;
  vec3 deep=vec3(.040,.050,.034);
  vec3 c=mix(vec3(.245,.285,.200),vec3(.040,.054,.040),smoothstep(.30,1.02,y));
  c+=vec3(.04,.07,.05)*n2(q*1.6+time*.02)*smoothstep(.2,.9,y);
  vec2 g=floor(q*130.);float st=h2(g);c+=step(.9965,st)*smoothstep(.5,.95,y)*vec3(.5,.58,.48)*(.5+.5*sin(time*1.4+st*900.));
  // crescent, the same one the Maski mask wears
  vec2 m=q-vec2(-.62*res.x/res.y*side,.62)-look*.02;float r=min(.085,.06*res.x/res.y+.02);
  float disc=smoothstep(r,r-.006,length(m)),bite=smoothstep(r*.92,r*.92-.006,length(m-vec2(.4*r*side,.16*r)));
  c+=vec3(.84,.85,.75)*disc*(1.-bite)+vec3(.50,.56,.42)*exp(-length(m)*5.)*.32;
  // ink-wash mountains: dark along the ridge, dissolving into mist
  for(int i=0;i<5;i++){
    float f=float(i),x=q.x*(.8+f*.34)+f*17.3+look.x*.02*(f+1.);
    float hgt=.40-f*.085+(ridge(x)-.55)*(.42-f*.045)+min(abs(q.x),1.8)*(.055+f*.018)-rise*(.10+f*.11);
    float e=.0025+.004*n2(q*90.);float mk=smoothstep(hgt+e,hgt-e,y);
    float d=(hgt-y);float grain=n2(vec2(x*9.,d*16.-x*3.))*.5+n2(vec2(x*31.,d*44.))*.5;
    vec3 ink=mix(vec3(.175,.215,.150),vec3(.026,.034,.022),f/4.);
    vec3 mist=mix(vec3(.300,.345,.245),vec3(.060,.076,.050),f/4.);
    vec3 w=mix(ink*(.72+.62*grain),mist,smoothstep(.0,.30-f*.02,d));
    c=mix(c,w,mk);
  }
  float l=length((q-vec2(0.,-.12))*vec2(.8,1.));
  c+=vec3(.84,.82,.68)*(exp(-l*2.6)*.30+exp(-l*1.1)*.07)*lamp;
  c=mix(deep+vec3(.018,.030,.020)*n2(q*1.3+time*.03)*n2(q*3.1-time*.02),c,land);
  c*=1.-.28*dot(v*.72,v*.72);
  c+=(h2(gl_FragCoord.xy+fract(time)*61.)-.5)*.022;
  o=vec4(c,1.);}`],
  dust: [`in vec4 s;uniform mat4 P;uniform float time,mode,travel,px,ring,amt;uniform vec2 look;out float a;out float k;
void main(){
  float an=s.x*6.2832+time*(.08+.16*s.y)*(s.z>.5?1.:.7);
  float r=ring*(.82+s.y*s.y*1.5);
  vec3 A=vec3(cos(an)*r*1.06,sin(an)*r*.86-.45+sin(time*.5+s.w*20.)*.12,-10.+sin(an*2.+s.z*6.)*2.4);
  A.xy+=normalize(A.xy-look*vec2(6.,3.5)+.001)*.5*exp(-length(A.xy-look*vec2(6.,3.5)));
  float z=fract(s.w-travel*.09-time*.012);
  vec3 B=vec3(cos(an+z*5.)*(1.+s.y*2.6),sin(an+z*5.)*(1.+s.y*2.6),-1.5-(1.-z)*18.);
  vec3 p=mix(A,B,mode);gl_Position=P*vec4(p,1.);
  a=(.35+.65*sin(time*(1.+s.z*2.)+s.w*40.)*.5+.3)*amt*mix(1.,smoothstep(0.,.2,z),mode);k=s.z;
  gl_PointSize=px*(.016+.055*s.y*s.z*s.w+.012*s.w)*10./-p.z;}`, `
in float a;in float k;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;float g=smoothstep(1.,.5,d)*.8+exp(-d*d*5.)*.4;
  vec3 c=k>.82?vec3(.94,.84,.30):k>.45?vec3(.72,1.,.82):vec3(.92,.92,.80);o=vec4(c*g*a*(1.-step(1.,d)),0.);}`],
  logo: [`in vec2 p;uniform mat4 P,M;uniform vec4 rect;uniform vec3 off;uniform float size;out vec2 uv;
void main(){uv=mix(rect.xy,rect.zw,p*.5+.5);vec2 q=(uv-.5)*vec2(1.,-1.)*size;gl_Position=P*M*vec4(vec3(q,0.)+off,1.);}`, NOISE + `
in vec2 uv;out vec4 o;uniform sampler2D T;uniform float glow,depth,alpha,time,hot;
void main(){vec3 t=texture(T,uv).rgb;
  if(glow>.5){float f=.93+.07*sin(time*1.7)*sin(time*.6);vec3 c=mix(vec3(.95,.93,.74),vec3(1.1,.95,.22),hot)*pow(t.g,1.3)*(.62+.2*hot)+mix(vec3(.62,.72,.47),vec3(.95,.82,.16),hot)*pow(t.b,1.25)*.85;o=vec4(c*alpha*f,0.);return;}
  float n=n2(uv*420.)*.5+n2(uv*90.)*.5;
  vec3 face=vec3(.955,.955,.845)*(.93+.09*n);face+=vec3(.05)*(1.-uv.y);face=mix(face,vec3(1.,.97,.74),hot*.75);
  vec3 sidec=mix(vec3(.34,.40,.25),vec3(.09,.12,.07),depth);
  o=vec4(depth>0.?sidec:face,1.)*t.r*alpha;}`],
  dragon: [`in vec2 p;uniform mat4 P;uniform vec4 at;uniform float helix,time,flip,turn,aspect,spin,hx;uniform vec2 gaze;out vec2 uv;out float far;
void main(){
  uv=p*.5+.5;uv.y=1.-uv.y;float v=uv.y;
  // resting pose: the painting itself, with a slow wave that grows toward the tail
  vec2 q=vec2((uv.x-.5)*.5,.5-v);
  float w=smoothstep(.12,.95,v);
  q.x+=sin(v*8.5-time*1.25)*.020*(.25+w*1.3)+sin(v*17.-time*2.1)*.006*w;
  q.y+=cos(v*6.-time*.9+uv.x*3.)*.006;
  // breathing coils
  vec2 cc=vec2((.49-.5)*.5,.5-.46);vec2 d=q-cc;q+=d*.018*sin(time*.9)*exp(-dot(d,d)*30.);
  // head follows the pointer
  vec2 nk=vec2((.54-.5)*.5,.5-.20);float hk=smoothstep(.29,.225,v)*smoothstep(.62,.46,uv.x);float an=gaze.x*hk;
  q=nk+mat2(cos(an),sin(an),-sin(an),cos(an))*(q-nk);q.y+=gaze.y*hk*.02;
  float ct=cos(turn),sn=sin(turn);q=mat2(ct,sn,-sn,ct)*q;
  vec3 A=vec3(at.xy+vec2(q.x*flip,q.y)*at.z,-10.);
  // flight pose: the painting is bent along a spiral around the light
  float th=spin-v*3.5;float r=1.62-v*.35+(uv.x-.5)*2.15*(1.-.3*v)+sin(v*12.-time*2.)*.06;
  vec3 B=vec3(cos(th)*r*flip*hx,sin(th)*r*mix(1.,hx,.8),-6.-v*8.);
  vec3 X=mix(A,B,helix);far=helix*v;gl_Position=P*vec4(X,1.);}`, NOISE + `
in vec2 uv;in float far;out vec4 o;uniform sampler2D T;uniform float alpha,reveal,time,flip;
void main(){
  vec3 t=texture(T,uv).rgb;                                   // coverage, light, bone; bright bone is gold (horns and claws)
  float edge=uv.y+(n2(uv*vec2(9.,18.))-.5)*.16;float show=smoothstep(reveal+.02,reveal-.05,edge);
  vec3 c=mix(vec3(.225,.395,.250),vec3(.700,.985,.800),pow(t.g,1.05));
  float flow=sin(uv.y*26.+time*1.5+n2(uv*6.)*4.);c*=.95+.09*flow;
  c=mix(c,mix(vec3(.84,.848,.753)*(.5+.5*min(1.,t.g*2.)),vec3(.94,.835,.19)*(.2+.8*t.g),smoothstep(.6,.75,t.g)),t.b*.95);
  float wet=smoothstep(.07,0.,abs(edge-reveal))*step(reveal,1.1);c+=vec3(.4,.5,.4)*wet;
  float a=t.r*show*alpha;
  vec2 e=(uv-vec2(.388,.2095))*vec2(.5,1.)*vec2(1.,1.35);float ey=exp(-dot(e,e)*26000.)+.35*exp(-dot(e,e)*1500.);
  vec3 eye=vec3(1.,.96,.62)*ey*show*alpha*(1.-.96*step(.985,fract(time*.21)));
  c*=1.-.55*far;o=vec4(c*a+eye,a);if(a+ey*alpha<.004)discard;}`],
  card: [`in vec2 p;uniform mat4 P,M;uniform float bend;out vec2 uv;out float sh;
void main(){uv=p*.5+.5;vec3 q=vec3(p.x*.8889,p.y*.5,p.x*p.x*bend);sh=1.-p.x*bend*.35;uv.y=1.-uv.y;gl_Position=P*M*vec4(q,1.);}`, `
in vec2 uv;in float sh;out vec4 o;uniform sampler2D T;uniform vec3 tint;uniform float ready,lit,alpha,cut;
void main(){vec2 q=uv*vec2(1.7778,1.);if(q.x+(1.-q.y)<cut)discard;
  vec3 c=mix(tint*.8,texture(T,uv).rgb,ready);if(!gl_FrontFacing)c*=.35;
  c=c*lit*sh+vec3(.040,.050,.034)*(1.-lit)*.6;o=vec4(c*alpha,alpha);}`],
  reel: [`in vec2 p;uniform mat4 P,M;uniform vec2 box;uniform float z;out vec2 v;void main(){v=p;gl_Position=P*M*vec4(p*box,z,1.);}`, `
in vec2 v;out vec4 o;uniform sampler2D T;uniform float hot,ready,alpha,time,tall;void main(){
  float zoom=.93-.05*sin(time*.6);vec2 uv=vec2(.5+v.x*.5*zoom*.96,.57-v.y*.5*tall*1.7778*zoom*.96);
  vec3 c=texture(T,uv).rgb*ready;float mid=exp(-pow(abs(v.x),4.)*7.);
  vec3 dark=vec3(.045,.058,.036);c=mix(dark,c,.20+.70*hot);c*=1.-.62*mid*(.5+.5*hot);
  c+=vec3(.9,.8,.2)*hot*.10*pow(abs(v.y),3.)+vec3(.8,.82,.62)*.10*pow(abs(v.y),4.);float a=alpha*mix(.86,1.,hot);o=vec4(c*a,a);}`],
  flare: [`in vec2 p;uniform mat4 P;uniform vec4 at;out vec2 v;void main(){v=p;gl_Position=P*vec4(at.xy+p*at.w,at.z,1.);}`, NOISE + `
in vec2 v;out vec4 o;uniform float time,amt;void main(){float d=length(v),a=atan(v.y,v.x);
  float rays=pow(n1(a*4.+20.+time*.10)*n1(a*9.+50.-time*.16),1.6)*exp(-d*3.4)*1.5+pow(abs(cos(a*2.)),90.)*exp(-d*5.)*.5;
  float core=exp(-d*d*420.)*1.6+exp(-d*13.)*.95+exp(-d*4.)*.17;float f=smoothstep(1.,.55,d);
  vec3 c=vec3(.98,.97,.84)*core+vec3(.80,.92,.68)*rays;o=vec4(c*f*amt,0.);}`]
};

function build(name) {
  const p = gl.createProgram();
  SRC[name].forEach((src, i) => {
    const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, HEAD + src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(name + ': ' + gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  });
  gl.bindAttribLocation(p, 0, name === 'dust' ? 's' : 'p'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(name + ': ' + gl.getProgramInfoLog(p));
  const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
  return { p, u };
}
function use(name, vals) {
  const { p, u } = prog[name]; gl.useProgram(p); if (u.P) gl.uniformMatrix4fv(u.P, false, proj); if (vals) set(name, vals); return u;
}
function set(name, vals) {
  const { u } = prog[name];
  for (const k in vals) { const v = vals[k]; if (!(k in u)) continue;
    if (typeof v === 'number') gl.uniform1f(u[k], v); else gl[v.length === 16 ? 'uniformMatrix4fv' : `uniform${v.length}fv`](...(v.length === 16 ? [u[k], false, v] : [u[k], v])); }
}
function grid(nx, ny) {
  const a = [], P = (i, j) => a.push(i / nx * 2 - 1, j / ny * 2 - 1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { P(i, j); P(i + 1, j); P(i, j + 1); P(i, j + 1); P(i + 1, j); P(i + 1, j + 1); }
  return mesh(new Float32Array(a), 2);
}
function mesh(data, size) {
  const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0); return { vao, n: data.length / size };
}
const draw = (m, mode) => { gl.bindVertexArray(m.vao); gl.drawArrays(mode ?? gl.TRIANGLES, 0, m.n); };
function texture(src, t = gl.createTexture()) {
  gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return t;
}

/* ---------- logo: five slabs on one texture. red = shape, green = near glow, blue = wide glow ---------- */
const PATHS = ['M250 338H348L405 379L462 338H549V580H458V425L375 484L452 456V580H348V422H342V580H250Z', 'M555 338H746V580H661V531H643V580H555V420L655 407V471H661V404L555 400Z',
  'M250 585H452V655L326 660L452 683V843H250V751L372 760L250 731Z', 'M458 585H549V661H555L568 585H655V651L579 706L655 738V843H555V752H549V843H458Z', 'M661 585H746V843H661Z'];
const SLABS = [[246, 334, 552, 582.5, -1, .7], [552, 334, 750, 582.5, 1, .8], [246, 582.5, 455, 847, -1.1, -.7], [455, 582.5, 658, 847, -.1, -1.1], [658, 582.5, 750, 847, 1.2, -.6]];
function logoTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.globalCompositeOperation = 'lighter';
  const all = new Path2D(); PATHS.forEach(p => all.addPath(new Path2D(p)));
  x.translate(14, -78.5); x.fillStyle = '#f00'; x.fill(all);
  for (const [col, blur, times] of [['#0f0', 60, 1], ['#00f', 230, 1]]) {         // glow is the shadow of a shape drawn off the canvas
    x.save(); x.translate(-3000, 0); x.shadowColor = col; x.shadowBlur = blur; x.shadowOffsetX = 3000; x.fillStyle = '#000'; for (let i = 0; i < times; i++) x.fill(all); x.restore();
  }
  return texture(c);
}

/* ---------- cards ---------- */
function face(card) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 576; const x = c.getContext('2d'), p = card.p, im = card.img;
  x.fillStyle = p.color; x.fillRect(0, 0, 1024, 576);
  const top = card.main ? 78 : 18, w = 1024 - 36, h = 576 - top - 18, s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s;
  x.drawImage(im, (im.width - sw) / 2, (im.height - sh) * .3, sw, sh, 18, top, w, h);
  if (card.main) {
    x.fillStyle = p.ink; x.textBaseline = 'middle'; x.direction = card.lang === 'ar' ? 'rtl' : 'ltr'; x.textAlign = 'start';
    x.font = '600 40px Oxanium, Changa, sans-serif'; x.fillText(p[card.lang].title, card.lang === 'ar' ? 1002 : 24, 44);
  }
  card.tex = texture(c, card.tex); card.ready = card.ready || .001;
}
function makeCards(projects, lang) {
  const more = []; for (let k = 0; k < 5; k++) projects.forEach((p, i) => { if (p.galleryUrls[k]) more.push([i, p.galleryUrls[k], false]); });
  cards = [...projects.map((p, i) => [i, p.coverUrl(1024), true]), ...more.slice(0, 13)].map(([i, url, main], j) => {
    const p = projects[i], n = parseInt(p.color.slice(1), 16), card = { i, j, p, main, lang, ready: 0, tint: [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => v / 255) };
    card.tex = texture(new ImageData(new Uint8ClampedArray([0, 0, 0, 255]), 1, 1));
    const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { card.img = im; face(card); }; im.src = url; return card;
  });
}
function speak(lang) { cards.forEach(c => { c.lang = lang; if (c.img && c.main) face(c); }); }

function matrix(x, y, z, rx, ry, rz, s) {
  const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
  return new Float32Array([s * c * e, s * c * f, -s * d, 0, s * (b * d * e - a * f), s * (b * d * f + a * e), s * b * c, 0, s * (a * d * e + b * f), s * (a * d * f - b * e), s * a * c, 0, x, y, z, 1]);
}
const toPx = (m, x, y) => { const X = m[0] * x + m[4] * y + m[12], Y = m[1] * x + m[5] * y + m[13], Z = m[2] * x + m[6] * y + m[14], k = H / (2 * FT * -Z); return Z > -.3 ? null : [W / 2 + X * k, H / 2 - Y * k]; };

/* ---------- state written by the page, eased here ---------- */
const want = { hover: 0, land: 1, rise: 0, lamp: 1, fly: 0, tunnel: 0, spin: 0, side: 1, dragon: { x: 0, y: 0, s: 1, a: 1, helix: 0, turn: 0, flip: 1 } };
const now = { hover: 0, spin: -7, tunnel: 0, dim: 1, d: { x: 0, y: 0, s: 1, a: 0, helix: 0, turn: 0 }, look: [0, 0] };
let mouse = [0, 0], opened = null, morph = 0, rectOf = null, born = 0, last = 0, covered = false;

function size() {
  W = innerWidth; H = cv.clientHeight || innerHeight; dpr = Math.min(devicePixelRatio || 1, W < 820 ? 1.5 : 1.6);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gl.viewport(0, 0, cv.width, cv.height);
  const f = 1 / FT, n = .1, r = 80; proj.set([f * H / W, 0, 0, 0, 0, f, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]);
}
function place(c, p, t) {
  const u = c.j - p, S = want.side, hw = FT * 5 * W / H, R = W < 820 ? hw * .34 : Math.min(2.0, hw * .60), big = W < 820 ? clamp(hw * .84, .6, 1.4) : clamp(hw * .36, .9, 1.3);
  const th = 2.36 + u * .84, z = -(5 + u * 1.3), wob = calm ? 0 : Math.sin(t * .7 + c.j * 1.9) * .035;
  let x = Math.cos(th) * R * S, y = Math.sin(th) * Math.max(R * .86, 1.32) + wob + .05;
  let g = { x, y, z, rx: -Math.sin(th) * .30, ry: Math.cos(th) * .42 * S, rz: -Math.cos(th) * .20 * S + wob, s: big, bend: .34, cut: .13,
    a: clamp((u + .8) / .6, 0, 1) * now.tunnel, lit: clamp(Math.exp(-Math.max(u, 0) * .15) * 1.04, .06, 1) };
  if (Math.abs(u) < 1 && !calm) { const k = ease(1 - Math.abs(u)); g.rx -= now.look[1] * .16 * k; g.ry += now.look[0] * .22 * k; }
  if (opened === c.j || (c.back && morph > 0)) {
    const r = rectOf && rectOf(); if (r && r.width) c.rect = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
    if (c.rect) {
      const D = 4.2, k = 2 * FT * D / H, m = ease(morph), near = Math.sin(m * Math.PI) * .7;
      if (g.a < .05 || u > 3) Object.assign(g, { x: 0, y: 0, z: -9, s: .2, rx: 0, ry: 0, rz: -1.2 });          // opened from elsewhere: it comes out of the light
      const to = { x: (c.rect.x - W / 2) * k, y: (H / 2 - c.rect.y) * k, z: -D, rx: 0, ry: 0, rz: 0, s: c.rect.w * k / 1.7778, bend: 0, cut: 0, a: 1, lit: 1 };
      for (const q in to) g[q] = mix(g[q], to[q], m); g.z += near; g.ry += Math.sin(m * Math.PI) * .5 * S; g.top = true;
    }
  }
  return g;
}
// the opening inside the logo: the films run through it
function band(M, open, S, t, a) {
  if (a < .01 || open <= 0 || !cards.length) return;
  const c = cards[Math.floor(t * (now.hover > .3 ? 2.6 : .45)) % Math.min(6, cards.length)];
  gl.bindTexture(gl.TEXTURE_2D, c.tex); use('reel', { M, box: [S * .491, open + S * .004], z: -S * .06, hot: now.hover, ready: c.ready ? 1 : 0, alpha: a, time: t, tall: open / (S * .491) }); draw(buf.quad);
}
function frame(ms) {
  const t = calm ? 12 : ms / 1000, dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms; if (!born) born = ms;
  const k = r => calm ? 1 : 1 - Math.exp(-dt * r);
  now.hover += (want.hover - now.hover) * k(7); now.spin += (want.spin - now.spin) * k(6); now.tunnel += (want.tunnel - now.tunnel) * k(7);
  now.dim += ((opened === null ? 1 : .10) - now.dim) * k(5);
  now.look[0] += ((calm ? 0 : mouse[0]) - now.look[0]) * k(4); now.look[1] += ((calm ? 0 : mouse[1]) - now.look[1]) * k(4);
  morph = clamp(morph + (opened === null ? -1 : 1) * dt / (calm ? .01 : .85), 0, 1);
  if (morph === 0) cards.forEach(c => { c.back = false; });
  const wd = want.dragon, d = now.d; if (d.a < .02 && wd.a > 0) Object.assign(d, { x: wd.x, y: wd.y, s: wd.s, helix: wd.helix, turn: wd.turn });
  for (const q of ['x', 'y', 's']) d[q] += (wd[q] - d[q]) * k(q === 's' ? 3 : 7);
  d.helix += (wd.helix - d.helix) * k(2.6); d.turn += (wd.turn - d.turn) * k(3); d.a += (wd.a - d.a) * k(4);

  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  use('bg', { res: [cv.width, cv.height], look: now.look, time: t, land: want.land * now.dim, rise: want.rise, lamp: want.lamp, side: want.side }); draw(buf.quad);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const unit = 2 * FT * PLANE / H, flyK = want.fly, logoS = Math.min(H * .40, W * .60) * unit, small = W < 820;
  const intro = calm ? 1 : clamp((ms - born - 150) / 1500, 0, 1), up = 1 - Math.pow(1 - intro, 3);
  const dragonPass = () => {
    if (d.a < .004) return; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.dragon);
    use('dragon', { at: [d.x * W * unit, d.y * H * unit, d.s * H * unit, 0], helix: ease(clamp(d.helix, 0, 1)), time: t, flip: wd.flip, turn: d.turn, spin: .62 + Math.sin(t * .35) * .07 + Math.sin(now.spin * 1.25) * .16, hx: clamp(W / H * .78, .5, 1),
      gaze: [clamp(now.look[0] * wd.flip * -.10 + now.look[1] * .12, -.16, .16), now.look[1]], alpha: d.a * mix(.06, 1, now.dim), reveal: calm ? 2 : clamp((ms - born - 500) / 2600, 0, 1) * 1.25 });
    draw(buf.dragon);
  };
  if (d.helix < .5) dragonPass();

  if (flyK < .995) {                                                        // the logo; scrolling flies through it
    const z = mix(-PLANE, -1.1, flyK * flyK), al = up * (1 - ease(clamp((flyK - .62) / .34, 0, 1))) * now.dim, tl = 1024 / 505 * logoS;
    const M = matrix(0, (small ? .03 : -.04) * H * unit * (1 - flyK), z, -now.look[1] * .16, now.look[0] * .30, 0, 1);
    gl.bindTexture(gl.TEXTURE_2D, tex.logo); gl.blendFunc(gl.ONE, gl.ONE);
    use('logo', { M, size: tl, time: t, rect: [0, 0, 1, 1], off: [0, 0, -.25], glow: 1, depth: 0, hot: now.hover, alpha: al * (1 - flyK * .5) }); draw(buf.quad);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); set('logo', { glow: 0, alpha: al });
    const open = logoS * mix(0, .092 + .045 * now.hover, ease(clamp((ms - born - 1300) / 900, 0, 1)) * (calm ? 0 : 1) + (calm ? 1 : 0));      // MA and SKI part to make room for the reel
    const burst = (1 - up) * 1.6 + flyK * flyK * 2.4;
    for (let i = 9; i >= 0; i--) SLABS.forEach((s, n) => {
      if (i === 4 && !n) { band(M, open, logoS, t, al * clamp(1 - flyK * 7, 0, 1)); use('logo', { M, size: tl, time: t, glow: 0, alpha: al, hot: now.hover }); gl.bindTexture(gl.TEXTURE_2D, tex.logo); }
      const b = burst * (1 + n * .12) * logoS * .5;
      set('logo', { rect: [(s[0] + 14) / 1024, (s[1] - 78.5) / 1024, (s[2] + 14) / 1024, (s[3] - 78.5) / 1024], off: [s[4] * b, s[5] * b + (n < 2 ? open : -open), -i * logoS * .017], depth: i / 9 }); draw(buf.quad);
    });
  }
  gl.blendFunc(gl.ONE, gl.ONE);

  use('dust', { time: t, mode: now.tunnel, travel: now.spin, px: cv.height * .12, ring: logoS * .95, amt: up * now.dim * mix(1, .8, now.tunnel) * Math.max(1 - flyK * .75, now.tunnel), look: now.look }); draw(buf.dust, gl.POINTS);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  if (now.tunnel > .01 || morph > 0) {
    const list = cards.map(c => { const g = place(c, now.spin, t); g.c = c; c.m = matrix(g.x, g.y, g.z, g.rx, g.ry, g.rz, g.s); c.a = g.a; if (c.ready) c.ready = Math.min(1, c.ready + dt * 2); return g; })
      .filter(g => g.a > .01 && g.z < -.4).sort((a, b) => (a.top ? 1 : 0) - (b.top ? 1 : 0) || a.z - b.z);
    const paint = g => { gl.bindTexture(gl.TEXTURE_2D, g.c.tex); set('card', { M: g.c.m, bend: g.bend, cut: g.cut, tint: g.c.tint, ready: g.c.ready, lit: g.top ? g.lit : g.lit * now.dim, alpha: g.top && covered ? 0 : g.a }); draw(buf.card); };
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); use('card'); list.filter(g => !g.top).forEach(paint);
    gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE);                       // cards deeper than the light sit behind its glare
    if (now.tunnel > .01) { use('flare', { at: [0, .05, -14, 7.5], time: t, amt: now.tunnel * mix(.12, 1, now.dim) * (.92 + .08 * Math.sin(t * 2)) }); draw(buf.quad); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (d.helix >= .5) dragonPass(); gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT); use('card'); list.filter(g => g.top).forEach(paint);
  } else if (d.helix >= .5) dragonPass();
}

return {
  want, cards: () => cards,
  init(canvas, projects, lang, still) {
    cv = canvas; calm = still; gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) return false;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    for (const n in SRC) prog[n] = build(n);
    buf.quad = grid(1, 1); buf.card = grid(18, 1); buf.dragon = grid(14, 90);
    const n = innerWidth < 820 ? 260 : 520; buf.dust = mesh(new Float32Array(n * 4).map(Math.random), 4);
    tex.logo = logoTexture(); tex.dragon = texture(new ImageData(new Uint8ClampedArray([0, 0, 0, 255]), 1, 1));
    const im = new Image(); im.onload = () => texture(im, tex.dragon); im.src = 'assets/dragon.png';
    makeCards(projects, lang); size(); addEventListener('resize', size);
    addEventListener('pointermove', e => { mouse = [e.clientX / W * 2 - 1, 1 - e.clientY / H * 2]; }, { passive: true });
    (document.fonts ? Promise.all([document.fonts.load('600 40px Oxanium'), document.fonts.load('600 40px Changa', 'ا')]) : Promise.resolve()).then(() => cards.forEach(c => c.main && c.img && face(c))).catch(() => {});
    return true;
  },
  frame, speak,
  pick(x, y) {                                                              // which card is under the pointer
    let hit = null, hz = -99;
    for (const c of cards) { if (!c.m || c.a < .5 || c.j - now.spin > 9) continue;
      const q = [[-.889, -.5], [.889, -.5], [.889, .5], [-.889, .5]].map(v => toPx(c.m, ...v)); if (q.some(v => !v)) continue;
      let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; s += Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])); }
      if (Math.abs(s) === 4 && c.m[14] > hz) { hit = c; hz = c.m[14]; } }
    return hit;
  },
  open(j, rect) { if (opened !== null && opened !== j) { cards[opened].back = false; morph = calm ? 1 : .0; } opened = j; rectOf = rect; covered = false; },
  cover(v) { covered = v; }, close() { if (opened !== null) cards[opened].back = true; opened = null; covered = false; rectOf = null; },
  settled: () => morph === 1
};
})();

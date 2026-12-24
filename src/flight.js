// The opening: one continuous flight from orbit to the Offin river valley, driven by scrolling.
import {Scene, PerspectiveCamera, WebGLRenderer, SphereGeometry, BufferGeometry, BufferAttribute, PlaneGeometry, Mesh, Points, ShaderMaterial, TextureLoader, Vector3, Color, BackSide, AdditiveBlending, SRGBColorSpace, NoColorSpace, LinearMipmapLinearFilter, ClampToEdgeWrapping, RepeatWrapping} from 'three';
const KM = 1 / 6371, RAD = Math.PI / 180;
const at = (lon, lat, r = 1, v = new Vector3()) => v.set(Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.sin(lat * RAD), -Math.cos(lat * RAD) * Math.sin(lon * RAD)).multiplyScalar(r);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// p: scroll progress. lon, lat: what the camera looks at. km: how far away it is. tilt, turn: degrees. x, y: how far the picture is pushed aside.
const KEYS = [
  {p: 0, lon: 9, lat: 13, km: 15500, tilt: 0, turn: -14, x: .235, y: .1},
  {p: .13, lon: 6, lat: 11, km: 12500, tilt: 0, turn: -9, x: .22, y: .07},
  {p: .4, lon: -.95, lat: 7.35, km: 1500, tilt: 4, turn: 0, x: .13, y: 0},
  {p: .52, lon: -1.1, lat: 7.0, km: 1080, tilt: 8, turn: 0, x: .13, y: 0},
  {p: .78, lon: -1.8, lat: 6.17, km: 92, tilt: 26, turn: 4, x: 0, y: 0},
  {p: 1, lon: -1.86, lat: 6.16, km: 22, tilt: 77, turn: 24, x: 0, y: .115},
];
const F = ['lon', 'lat', 'km', 'tilt', 'turn', 'x', 'y'];
const K = KEYS.map(k => ({...k, km: Math.log(k.km)}));
// smooth curve through the keys that never overshoots
const slopes = F.map(f => {
  const d = K.slice(1).map((k, i) => (k[f] - K[i][f]) / (k.p - K[i].p));
  return K.map((k, i) => { if (!i || i === K.length - 1) return i ? d[i - 1] * .35 : d[0] * .5; const a = d[i - 1], b = d[i]; return a * b <= 0 ? 0 : 2 * a * b / (a + b); });
});
function pose(p, o = {}) {
  let i = 0; while (i < K.length - 2 && p > K[i + 1].p) i++;
  const a = K[i], b = K[i + 1], h = b.p - a.p, t = clamp((p - a.p) / h), t2 = t * t, t3 = t2 * t;
  F.forEach((f, j) => { o[f] = (2 * t3 - 3 * t2 + 1) * a[f] + (t3 - 2 * t2 + t) * h * slopes[j][i] + (-2 * t3 + 3 * t2) * b[f] + (t3 - t2) * h * slopes[j][i + 1]; });
  o.km = Math.exp(o.km); return o;
}

const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}';
export function flight(box, small) {
  const gl = new WebGLRenderer({antialias: true, alpha: false, powerPreference: 'high-performance'});
  gl.setPixelRatio(Math.min(small ? 2 : 1.75, devicePixelRatio)); box.append(gl.domElement); gl.autoClear = false;
  const scene = new Scene(), cam = new PerspectiveCamera(36, 1, .001, 50), T = new TextureLoader();
  // Pictures arrive in two passes: small ones first, so the flight can start quickly, then sharper ones, one at a time.
  const get = (n, color, wrap) => new Promise((ok, no) => { const t = T.load('img/' + n + '.webp', () => { gl.initTexture(t); ok(t); }, undefined, no); t.colorSpace = color ? SRGBColorSpace : NoColorSpace; t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); t.minFilter = LinearMipmapLinearFilter; t.wrapS = wrap ? RepeatWrapping : ClampToEdgeWrapping; t.wrapT = ClampToEdgeWrapping; });
  const put = (u, n, color = true, wrap = false) => get(n, color, wrap).then(t => { const old = u.value; u.value = t; if (old) old.dispose(); });
  const slots = [];
  const SUN = at(-46, 20).normalize(), U = {sun: {value: SUN}, haze: {value: 0}, hazeCol: {value: new Color('#c7a878')}, range: {value: 1}, day: {value: 0}, time: {value: 0}};

  // stars
  const n = small ? 900 : 1900, sp = new Float32Array(n * 3), sz = new Float32Array(n); let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const z = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - z * z); sp.set([r * Math.cos(a) * 30, z * 30, r * Math.sin(a) * 30], i * 3); sz[i] = rnd() ** 5; }
  const sg = new BufferGeometry(); sg.setAttribute('position', new BufferAttribute(sp, 3)); sg.setAttribute('s', new BufferAttribute(sz, 1));
  const stars = new Points(sg, new ShaderMaterial({transparent: true, depthTest: false, depthWrite: false, uniforms: {o: {value: 1}, r: {value: gl.getPixelRatio()}}, vertexShader: 'attribute float s;uniform float r;varying float v;void main(){v=s;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=(1.1+2.2*s)*r;}', fragmentShader: 'uniform float o;varying float v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.82,.88,1.),o*(.28+.72*v)*smoothstep(.5,.1,d));}'}));
  stars.renderOrder = -10; stars.frustumCulled = false; scene.add(stars);

  // whole Earth, with city lights on the night side
  const globe = new Mesh(new SphereGeometry(1, 160, 100), new ShaderMaterial({transparent: true, depthTest: false, depthWrite: false, uniforms: {...U, d: {value: null}, n: {value: null}, c: {value: null}, cl: {value: 1}},
    vertexShader: 'varying vec2 u;varying vec3 w,p;void main(){u=uv;w=normalize(position);vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `uniform sampler2D d,n,c;uniform vec3 sun;uniform float cl,time;varying vec2 u;varying vec3 w,p;
    void main(){vec3 v=normalize(cameraPosition-p);float l=dot(w,sun),t=mix(1.,smoothstep(-.08,.75,l),cl);vec3 a=texture2D(d,u).rgb;float sea=smoothstep(.0,.06,a.b-a.r*1.05);
    float k=texture2D(c,u+vec2(time*.0006,0.)).r*cl,sh=texture2D(c,u+vec2(time*.0006-.003,.002)).r*cl;
    vec3 g=a*(1.25*t+.010)*(1.-.45*sh);vec3 hv=normalize(sun+v);g+=vec3(1.,.84,.62)*pow(max(dot(w,hv),0.),60.)*.10*sea*t*cl*(1.-k);
    g=mix(g,vec3(.80,.83,.88)*(.9*t+.012),k*.82);float city=texture2D(n,u).r;g+=vec3(1.,.72,.38)*pow(city,1.6)*1.5*(1.-smoothstep(-.12,.1,l))*(1.-k*.7);
    float f=pow(1.-max(dot(v,w),0.),4.2);g+=vec3(.10,.30,.78)*f*.55*smoothstep(-.2,.5,l)*cl;gl_FragColor=vec4(g,1.);
    #include <colorspace_fragment>
    }`})); globe.renderOrder = 0; scene.add(globe);
  const air = new Mesh(new SphereGeometry(1.16, 96, 64), new ShaderMaterial({transparent: true, side: BackSide, depthTest: false, depthWrite: false, blending: AdditiveBlending, uniforms: {...U, o: {value: 1}},
    vertexShader: 'varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: 'uniform vec3 sun;uniform float o;varying vec3 p;void main(){vec3 d=normalize(p-cameraPosition);float b=dot(-cameraPosition,d);vec3 c=cameraPosition+d*b;float h=length(c)-1.;float a=exp(-max(h,0.)*26.)*smoothstep(.16,.09,h);float l=smoothstep(-.35,.55,dot(normalize(c),sun));gl_FragColor=vec4(vec3(.09,.26,.72)*a*l*o*.8,1.);}'}));
  air.renderOrder = -1; scene.add(air);

  // sharper pictures laid over the globe, each one covering less ground than the last
  const patch = (name, w, so, e, n2, near, far, order, hname, grid, feather) => {
    const lo = (w + e) / 2, la = (so + n2) / 2, o = at(lo, la), gx = grid, gy = Math.round(grid * (n2 - so) / (e - w)), g = new PlaneGeometry(1, 1, gx, gy), P = g.attributes.position, uv = g.attributes.uv, up = new Float32Array(P.count * 3), v = new Vector3();
    for (let i = 0; i < P.count; i++) { at(mix(w, e, uv.getX(i)), mix(so, n2, uv.getY(i)), 1, v); up.set([v.x, v.y, v.z], i * 3); P.setXYZ(i, v.x - o.x, v.y - o.y, v.z - o.z); }
    g.setAttribute('up', new BufferAttribute(up, 3));
    const m = new ShaderMaterial({transparent: true, depthTest: !!hname, depthWrite: !!hname, uniforms: {...U, t: {value: null}, h: {value: null}, o: {value: 0}, k: {value: 0}, f: {value: feather}},
      defines: hname ? {HILLS: 1} : {},
      vertexShader: `attribute vec3 up;uniform sampler2D h;uniform float k;varying vec2 u;varying float z;void main(){u=uv;vec3 p=position;
      #ifdef HILLS
      vec2 e=smoothstep(0.,.05,uv)*smoothstep(0.,.05,1.-uv);p+=up*(texture2D(h,uv).r*550.-30.)/6371000.*k*e.x*e.y;
      #endif
      vec4 q=modelViewMatrix*vec4(p,1.);z=length(q.xyz);gl_Position=projectionMatrix*q;}`,
      fragmentShader: `uniform sampler2D t;uniform float o,f,haze,range;uniform vec3 hazeCol;varying vec2 u;varying float z;void main(){vec2 e=smoothstep(0.,f,u)*smoothstep(0.,f,1.-u);float a=e.x*e.y*o;if(a<.004)discard;vec3 c=texture2D(t,u).rgb;float g=1.-exp(-pow(z/range,1.35));c=mix(c,hazeCol,g*haze);gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
      }`});
    slots.push([m.uniforms.t, name]); if (hname) slots.push([m.uniforms.h, hname, false]);
    const mesh = new Mesh(g, m); mesh.position.copy(o); mesh.renderOrder = order; mesh.frustumCulled = false; mesh.userData = {near, far}; scene.add(mesh); return mesh;
  };
  const patches = [
    patch('p1', -9, 1, 5, 14, 3000, 5600, 1, null, 48, .24),
    patch('p2', -3.9, 4.2, 1.5, 9.2, 1100, 2100, 2, null, 32, .1),
    patch('p3', -2.7, 5.35, -.9, 7.05, 330, 760, 3, null, 24, .12),
    patch('p4', -2.09, 5.93, -1.53, 6.33, 110, 230, 4, 'h4', small ? 240 : 420, .07),
  ];
  // sky for the last part of the descent
  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({transparent: true, depthTest: false, depthWrite: false, uniforms: {...U, o: {value: 0}, inv: {value: cam.projectionMatrixInverse}, rot: {value: cam.matrixWorld}, up: {value: new Vector3()}, dip: {value: 0}},
    vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `uniform mat4 inv,rot;uniform vec3 up,hazeCol;uniform float o,dip;varying vec2 u;${NOISE}void main(){vec4 q=inv*vec4(u,1.,1.);vec3 d=normalize((rot*vec4(q.xyz/q.w,0.)).xyz);float e=dot(d,up)+dip;vec3 c=mix(hazeCol*1.06,vec3(.20,.25,.24),smoothstep(0.,.20,e));c=mix(c,vec3(.05,.075,.075),smoothstep(.12,.5,e));gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/160.,o);
    #include <colorspace_fragment>
    }`})); sky.frustumCulled = false; sky.renderOrder = -5; scene.add(sky);

  const o = {}, target = new Vector3(), up = new Vector3(), east = new Vector3(), north = new Vector3(), fwd = new Vector3(), v = new Vector3(); let W = 1, H = 1;
  const size = () => { W = box.clientWidth; H = box.clientHeight; gl.setSize(W, H, false); cam.aspect = W / H; cam.fov = W < H ? 50 : 36; };
  size();
  function draw(p, time, px = 0, py = 0) {
    pose(p, o); const tall = W < H, idle = 1 - ss(0, .25, p);
    o.lon += idle * Math.sin(time * .06) * 5 + px * idle * 2.2; o.lat += py * idle * 1.4; o.turn += (1 - idle) * px * 1.6;
    at(o.lon, o.lat, 1, target); up.copy(target); east.set(-Math.sin(o.lon * RAD), 0, -Math.cos(o.lon * RAD)); north.crossVectors(up, east).normalize();
    const d = o.km * KM * (tall ? mix(1.12, 1, ss(.1, .5, p)) : 1), a = o.turn * RAD, b = o.tilt * RAD; fwd.copy(north).multiplyScalar(Math.cos(a)).addScaledVector(east, Math.sin(a));
    cam.position.copy(target).addScaledVector(up, Math.cos(b) * d).addScaledVector(fwd, -Math.sin(b) * d); cam.up.copy(fwd).multiplyScalar(Math.cos(b)).addScaledVector(up, Math.sin(b)); cam.lookAt(target);
    const alt = cam.position.length() - 1; cam.near = Math.max(alt * .12, 1e-5); cam.far = alt > 1 ? 60 : Math.max(d * 30, 40);
    if (tall) cam.setViewOffset(W, H, 0, (mix(.235, .06, ss(.05, .4, p)) * (1 - ss(.8, 1, p)) - .1 * ss(.8, 1, p)) * H, W, H); else cam.setViewOffset(W, H, -o.x * W, -o.y * H, W, H);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const km = alt / KM; stars.position.copy(cam.position); stars.material.uniforms.o.value = ss(700, 5000, km);
    globe.material.uniforms.cl.value = ss(2200, 9000, km); U.time.value = time; air.material.uniforms.o.value = ss(150, 3000, km); air.visible = km > 160;
    patches.forEach(m => { const f = 1 - ss(m.userData.near, m.userData.far, km); m.visible = f > .003 && !!m.material.uniforms.t.value; m.material.uniforms.o.value = f; m.material.uniforms.k.value = 3.2 * (1 - ss(40, 130, km)); });
    globe.visible = km > 40; const low = 1 - ss(16, 75, km); U.haze.value = low * .82; U.range.value = d * mix(9, 4.6, low); sky.visible = low > .01 && o.tilt > 24; sky.material.uniforms.o.value = low; sky.material.uniforms.up.value.copy(v.copy(cam.position).normalize()); sky.material.uniforms.dip.value = Math.sqrt(2 * alt) * .8;
    gl.setClearColor('#05070d', 1); gl.clear(); gl.render(scene, cam); return o;
  }
  // screen position of a place, for labels
  const spot = (lon, lat) => { at(lon, lat, 1, v); const f = v.dot(cam.position) > 1; v.project(cam); return {x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, on: f && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1}; };
  const E = globe.material.uniforms, t0 = performance.now();
  const ready = Promise.all([put(E.d, 'earth-t'), put(E.n, 'night-t', false), put(E.c, 'clouds-t', false, true)]);
  ready.then(async () => {
    await Promise.allSettled(slots.map(([u, n, color]) => put(u, n + '-t', color)));
    const slow = performance.now() - t0 > 2200 || !!(navigator.connection && navigator.connection.saveData), mid = small || slow ? '-s' : '';
    const jobs = [[E.d, 'earth' + mid], ...slots.map(([u, n, color]) => [u, color === false ? n : n + mid, color]), [E.c, 'clouds', false, true], [E.n, 'night', false]];
    for (const j of jobs) await put(...j).catch(() => {});
  }).catch(() => {});
  return {draw, size, spot, ready, gl};
}

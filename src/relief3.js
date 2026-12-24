// The thesis map: 52 districts as solid blocks. The page's script says which month, view and colouring to show.
import {Scene, PerspectiveCamera, WebGLRenderer, Shape, ExtrudeGeometry, EdgesGeometry, LineSegments, LineBasicMaterial, Mesh, MeshStandardMaterial, Group, DirectionalLight, HemisphereLight, Color, Raycaster, Vector2, Vector3, BufferGeometry, BufferAttribute, Points, ShaderMaterial, AdditiveBlending} from 'three';
const S = window.STUDY, D = S.districts, N = 72;
const STOPS = ['#2b3b33', '#5d5444', '#b0602c', '#f7913a', '#ffe3a0'].map(c => new Color(c)), PLAIN = new Color('#3d4d42'), GOLD = new Color('#ffcf5c');
export const MINED = {'Amansie West': 67.8, 'Wassa Amenfi East': 26.1, 'Tarkwa-Nsuaem': 18.9, 'Prestea-Huni Valley': 16.8, 'Amansie Central': 16.7, 'Wassa Amenfi Central': 15, 'Sekyere Afram Plains North': 13};
const ramp = (v, out) => { const t = Math.max(0, Math.min(1, (v - .07) / .5)) * 4, i = Math.min(3, Math.floor(t)); return out.copy(STOPS[i]).lerp(STOPS[i + 1], t - i); };
const at = (d, m) => { const a = Math.floor(m) % N, b = (a + 1) % N, u = m - Math.floor(m); return (d.prs[a] * (1 - u) + d.prs[b] * u) / 1000; };
const rings = d => d.split('M').filter(Boolean).map(r => r.replace(/Z/g, '').split('L').map(p => p.split(',').map(Number)));
const mix = (a, b, t) => a + (b - a) * t;
export function relief(box) {
  const gl = new WebGLRenderer({antialias: true, alpha: true}); gl.setPixelRatio(Math.min(2, devicePixelRatio)); box.append(gl.domElement);
  const scene = new Scene(), cam = new PerspectiveCamera(30, 1, 10, 6000), land = new Group(), tilt = new Group(); tilt.add(land); scene.add(tilt);
  scene.add(new HemisphereLight('#e4ecd8', '#0c120d', .85)); const sun = new DirectionalLight('#fff0dc', 2.5); sun.position.set(-420, 260, 620); scene.add(sun); const rim = new DirectionalLight('#7fb2a0', .8); rim.position.set(500, 200, 120); scene.add(rim);
  const parts = D.map((d, i) => {
    const g = new ExtrudeGeometry(rings(d.d).map(r => new Shape(r.map(([x, y]) => new Vector2(x - S.w / 2, S.h / 2 - y)))), {depth: 1, bevelEnabled: false});
    const mesh = new Mesh(g, new MeshStandardMaterial({roughness: .6, metalness: .05})); mesh.userData.i = i;
    mesh.add(new LineSegments(new EdgesGeometry(g, 60), new LineBasicMaterial({color: '#0b110c', transparent: true, opacity: .55}))); land.add(mesh); return mesh;
  });
  tilt.rotation.x = -.93;
  // drifting dust, released from the seven most mined districts
  const n = 700, pos = new Float32Array(n * 3), life = new Float32Array(n), src = D.map((d, i) => [i, MINED[d.name] || 0]).filter(a => a[1]), sum = src.reduce((a, b) => a + b[1], 0), P = [];
  const born = p => { let r = Math.random() * sum, k = 0; while (k < src.length - 1 && (r -= src[k][1]) > 0) k++; const c = D[src[k][0]].c; p.x = c[0] - S.w / 2 + (Math.random() - .5) * 34; p.y = S.h / 2 - c[1] + (Math.random() - .5) * 34; p.z = 60 + Math.random() * 20; p.a = 0; p.l = 2.6 + Math.random() * 2.4; p.w = Math.random() * 6; };
  for (let i = 0; i < n; i++) { const p = {}; born(p); p.a = Math.random() * p.l; P.push(p); }
  const pg = new BufferGeometry(); pg.setAttribute('position', new BufferAttribute(pos, 3)); pg.setAttribute('a', new BufferAttribute(life, 1));
  const dust = new Points(pg, new ShaderMaterial({transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: {o: {value: 0}, r: {value: gl.getPixelRatio()}}, vertexShader: 'attribute float a;uniform float r;varying float v;void main(){v=a;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=(4.+13.*(1.-a))*r*900./-q.z;}', fragmentShader: 'uniform float o;varying float v;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.78,.42,o*v*.62*smoothstep(.5,.0,d));}'}));
  dust.frustumCulled = false; land.add(dust);
  let W = 1, H = 1; const size = () => { W = box.clientWidth; H = box.clientHeight; gl.setSize(W, H, false); cam.aspect = W / H; };
  size(); const c = new Color(), c2 = new Color(), v3 = new Vector3(), ray = new Raycaster(), pt = new Vector2();
  const lift = D.map(() => 1);
  function draw(s, dt = .016) {
    const tall = W < 760, wide = tall ? 1 : W < 1300 ? .54 : .63, fit = Math.max(690 / Math.max(.3, cam.aspect * wide), tall ? 640 : 570);
    cam.position.set(0, 0, fit / 2 / Math.tan(cam.fov * Math.PI / 360) * 1.02 / (s.zoom || 1)); cam.lookAt(0, 0, 0);
    if (tall) cam.setViewOffset(W, H, 0, H * .115, W, H); else cam.setViewOffset(W, H, -W * (W < 1300 ? .19 : .17), H * (.02 + .055 * (s.up || 0)), W, H);
    cam.updateProjectionMatrix(); tilt.position.y = -42; land.rotation.z = s.spin;
    parts.forEach((p, i) => {
      const d = D[i], v = at(d, s.month), f = MINED[d.name] || 0, h1 = 4 + Math.max(0, v - .04) * 255, h2 = 8 + Math.max(0, d.mean - .255) * 900; lift[i] = mix(h1, h2, s.mean) * s.rise + 2; p.scale.z = lift[i];
      ramp(v, c); if (s.mean > 0) { c2.copy(PLAIN).lerp(GOLD, f ? .30 + .70 * Math.sqrt(f / 67.8) : 0); c.lerp(c2, s.mean); }
      p.material.color.copy(c); p.material.emissive.copy(c).multiplyScalar(i === s.hot ? .75 : .05 + .32 * Math.max(0, mix(v - .2, f / 200, s.mean)));
    });
    dust.visible = s.wind > .01; if (dust.visible) { dust.material.uniforms.o.value = s.wind; P.forEach((p, i) => { p.a += dt; if (p.a > p.l) born(p); p.x += dt * (34 + 10 * Math.sin(p.w)); p.y += dt * (40 + 12 * Math.cos(p.a * 1.7 + p.w)); p.z += dt * 9; pos.set([p.x, p.y, p.z], i * 3); const t = p.a / p.l; life[i] = Math.min(1, t * 5) * (1 - t); }); pg.attributes.position.needsUpdate = pg.attributes.a.needsUpdate = true; }
    gl.render(scene, cam);
  }
  const spot = i => { const k = D[i]; v3.set(k.c[0] - S.w / 2, S.h / 2 - k.c[1], lift[i]); land.localToWorld(v3); v3.project(cam); return {x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H}; };
  const pick = (x, y) => { pt.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(pt, cam); const h = ray.intersectObjects(parts, false)[0]; return h ? h.object.userData.i : null; };
  return {draw, size, spot, pick, el: gl.domElement};
}

// Ombres de contact : on relit la profondeur de l'image et on assombrit les creux. Demi-résolution, puis flou.
import * as THREE from 'three';

const PLEIN = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const VUE = /* glsl */ `
  uniform sampler2D prof; uniform mat4 inverse; varying vec2 vUv;
  vec3 vue(vec2 u) { vec4 p = inverse * vec4(vec3(u, texture2D(prof, u).r) * 2. - 1., 1.); return p.xyz / p.w; }`;

export function creerOcclusion(rendu, scene, camera) {
  const image = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
  const creux = new THREE.WebGLRenderTarget(1, 1, { format: THREE.RedFormat, depthBuffer: false });
  const u = { prof: { value: image.depthTexture }, inverse: { value: camera.projectionMatrixInverse }, pas: { value: new THREE.Vector2() }, echelle: { value: 1 } };
  const m1 = new THREE.ShaderMaterial({ uniforms: u, vertexShader: PLEIN, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: `${VUE}
    uniform vec2 pas; uniform float echelle;
    void main() {
      float d = texture2D(prof, vUv).r;
      if (d == 1.) { gl_FragColor = vec4(1.); return; }
      vec3 p = vue(vUv), a = vue(vUv + vec2(pas.x, 0.)) - p, b = p - vue(vUv - vec2(pas.x, 0.)), c = vue(vUv + vec2(0., pas.y)) - p, e = p - vue(vUv - vec2(0., pas.y));
      vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(e.z) ? c : e));
      float R = .34, r = R * echelle / -p.z, o = 0., g = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) * 6.2832;
      for (int i = 0; i < 14; i++) {
        float k = (float(i) + .5) / 14., t = g + float(i) * 2.399963;
        vec3 v = vue(vUv + vec2(cos(t) * pas.x / pas.y, sin(t)) * r * k) - p;
        float l = dot(v, v), f = max(0., R * R - l);
        o += f * f * f * max(0., (dot(v, n) + p.z * .0022) / (l + .0004));
      }
      gl_FragColor = vec4(max(0., 1. - o * 1.5 / (14. * pow(R, 5.) )* .42));
    }` });
  const m2 = new THREE.ShaderMaterial({ uniforms: { ...u, image: { value: image.texture }, creux: { value: creux.texture } }, vertexShader: PLEIN, depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true, blending: THREE.NoBlending, fragmentShader: `${VUE}
    uniform sampler2D image, creux; uniform vec2 pas;
    void main() {
      float z = vue(vUv).z, s = 0., w = 1e-4;
      for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) { vec2 q = vUv + vec2(x, y) * pas; float k = exp(-abs(vue(q).z - z) * 14.); s += texture2D(creux, q).r * k; w += k; }
      gl_FragColor = texture2D(image, vUv);
      float o = s / w;
      gl_FragColor.rgb *= mix(vec3(.30, .20, .24), vec3(1.), o); // des creux chauds, pas gris
      float a = gl_FragColor.a;
      gl_FragColor.rgb /= max(a, .001); // les bords sont prémultipliés : on corrige la couleur, pas la transparence
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb *= a;
    }` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m1), plan = new THREE.Scene(), oeil = new THREE.Camera();
  quad.frustumCulled = false;
  plan.add(quad);
  return {
    taille(L, H) { image.setSize(L, H); creux.setSize(L >> 1, H >> 1); u.pas.value.set(2 / L, 2 / H); },
    rendre() {
      u.echelle.value = camera.projectionMatrix.elements[5] / 2;
      rendu.setRenderTarget(image); rendu.render(scene, camera);
      quad.material = m1; rendu.setRenderTarget(creux); rendu.render(plan, oeil);
      quad.material = m2; rendu.setRenderTarget(null); rendu.render(plan, oeil);
    },
    /** Lance la compilation des ombrages, avec les mêmes cibles que le vrai rendu. */
    compiler() {
      rendu.setRenderTarget(image); rendu.compile(scene, camera);
      quad.material = m1; rendu.setRenderTarget(creux); rendu.compile(plan, oeil);
      quad.material = m2; rendu.setRenderTarget(null); rendu.compile(plan, oeil);
    },
    dispose() { image.dispose(); creux.dispose(); m1.dispose(); m2.dispose(); },
  };
}

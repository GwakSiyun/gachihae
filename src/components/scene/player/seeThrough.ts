// 지붕·종·기둥 뒤에 가려지면 그 사물이 캐릭터 둘레만 투명해져서 캐릭터가 보이게. 카메라는 움직이지 않는다.
// 방법: 마을 재질의 셰이더에 몇 줄을 끼워, "캐릭터보다 카메라에 가깝고 + 화면에서 캐릭터 둘레이고 + 발보다 위"인 점은
// 듬성듬성 안 그린다(촘촘한 망처럼 비쳐 보임). 발보다 위만 하는 이유: 바닥에 구멍이 나지 않게.
import { Vector2, Vector3, type Camera, type Material, type Mesh, type Object3D, type PerspectiveCamera } from "three";

/** 이 표시가 있는 묶음(캐릭터들)은 투명해지지 않음 — <group userData={KEEP_SOLID}> */
export const KEEP_SOLID = { keepSolid: true };

/** 투명해지는 동그라미 반지름 (캐릭터 둘레, m) */
const HOLE_RADIUS = 1.15;
/** 동그라미 가운데 높이 (발에서 위로, m) */
const HOLE_HEIGHT = 0.85;
/** 캐릭터보다 이만큼(m)은 앞에 있어야 가리는 것으로 봄 (바로 옆 난간은 그대로) */
const DEPTH_GAP = 0.7;
/** 발보다 이만큼(m) 위부터 투명해질 수 있음 (바닥·계단 디딤판은 그대로) */
const ABOVE_FEET = 0.3;

/** 모든 마을 재질이 같이 보는 값 — 매 프레임 updateSeeThrough 가 바꾼다 */
export const seeThroughUniforms = {
  uSeeCenter: { value: new Vector2() },
  uSeeRadius: { value: 0 },
  uSeeDepth: { value: 0 },
  uSeeFloor: { value: 0 },
};

const VERTEX_HEAD = "varying float vSeeY;\n";
const VERTEX_BODY = `#include <project_vertex>
  vec4 seeWorld = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    seeWorld = instanceMatrix * seeWorld;
  #endif
  vSeeY = (modelMatrix * seeWorld).y;`;

const FRAGMENT_HEAD = `varying float vSeeY;
uniform vec2 uSeeCenter;
uniform float uSeeRadius;
uniform float uSeeDepth;
uniform float uSeeFloor;
`;
// gl_FragCoord.w 의 역수 = 카메라에서 이 점까지의 깊이. 가운데는 85% 를 비우고 가장자리로 갈수록 채운다
const FRAGMENT_BODY = `void main() {
  if (uSeeRadius > 0.0 && 1.0 / gl_FragCoord.w < uSeeDepth && vSeeY > uSeeFloor) {
    float seeR = distance(gl_FragCoord.xy, uSeeCenter) / uSeeRadius;
    if (seeR < 1.0) {
      float seeKeep = mix(0.15, 1.0, smoothstep(0.65, 1.0, seeR));
      float seeNoise = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
      if (seeNoise > seeKeep) discard;
    }
  }`;

/** 셰이더 글에 투명 처리 끼워 넣기 */
export function injectSeeThrough(shader: { vertexShader: string; fragmentShader: string }): void {
  shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace("#include <project_vertex>", VERTEX_BODY);
  shader.fragmentShader = FRAGMENT_HEAD + shader.fragmentShader.replace("void main() {", FRAGMENT_BODY);
}

const patched = new WeakSet<Material>();

function patch(material: Material): void {
  // 직접 만든 셰이더(하늘·눈·빛 번짐)는 건드리지 않음
  if (patched.has(material) || material.type === "ShaderMaterial" || material.type === "RawShaderMaterial") return;
  patched.add(material);
  const before = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer): void => {
    before(shader, renderer);
    Object.assign(shader.uniforms, seeThroughUniforms);
    injectSeeThrough(shader);
  };
  material.customProgramCacheKey = (): string => `${key()}|see-through`;
  material.needsUpdate = true;
}

/** 장면의 마을 재질에 투명 처리를 붙인다. 여러 번 불러도 재질마다 한 번만 (나중에 생긴 것도 다음에 불릴 때 붙음) */
export function applySeeThrough(root: Object3D): void {
  if (root.userData.keepSolid) return;
  const mesh = root as Mesh;
  if (mesh.isMesh) (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(patch);
  root.children.forEach(applySeeThrough);
}

const point = new Vector3();
const size = new Vector2();

/** 매 프레임: 지금 캐릭터가 화면 어디에 얼마나 멀리 있는지 알려 줌 */
export function updateSeeThrough(
  camera: Camera,
  drawingBuffer: (target: Vector2) => Vector2,
  feet: { x: number; y: number; z: number },
): void {
  const view = camera as PerspectiveCamera;
  drawingBuffer(size);
  point.set(feet.x, feet.y + HOLE_HEIGHT, feet.z).applyMatrix4(view.matrixWorldInverse);
  const depth = -point.z;
  if (depth <= DEPTH_GAP) {
    seeThroughUniforms.uSeeRadius.value = 0;
    return;
  }
  point.applyMatrix4(view.projectionMatrix);
  seeThroughUniforms.uSeeCenter.value.set(((point.x + 1) / 2) * size.x, ((point.y + 1) / 2) * size.y);
  seeThroughUniforms.uSeeRadius.value = ((HOLE_RADIUS / depth) * (size.y / 2)) / Math.tan((view.fov * Math.PI) / 360);
  seeThroughUniforms.uSeeDepth.value = depth - DEPTH_GAP;
  seeThroughUniforms.uSeeFloor.value = feet.y + ABOVE_FEET;
}

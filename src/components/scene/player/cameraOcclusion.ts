// 카메라와 캐릭터 사이에 지붕·들보·종 같은 게 끼면 알아내기 — 장면의 불투명한 물체에 선을 쏴 본다.
import { Raycaster, Vector3, type Material, type Mesh, type Object3D } from "three";
import { FOLLOW, occludedDistance, orbitPosition } from "./followCamera";

/** 이 표시가 있는 묶음(캐릭터들)은 가리는 물체로 치지 않음 — <group userData={NO_OCCLUDE}> */
export const NO_OCCLUDE = { noOcclude: true };
/** 몸통 높이 — 바라보는 점(머리 근처)보다 이만큼 아래 */
const BODY_DROP = 0.55;

/** 화면을 실제로 가리는 물체만: 보이고, 불투명하고, 셰이더로 모양을 바꾸지 않는 메시 (하늘·눈·빛 번짐·이름표 제외) */
export function collectOccluders(root: Object3D): Mesh[] {
  const out: Mesh[] = [];
  const walk = (node: Object3D): void => {
    if (!node.visible || node.userData.noOcclude) return;
    const mesh = node as Mesh;
    if (mesh.isMesh) {
      const materials: Material[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      if (materials.every((m) => !m.transparent && m.type !== "ShaderMaterial")) out.push(mesh);
    }
    node.children.forEach(walk);
  };
  walk(root);
  return out;
}

const raycaster = new Raycaster();
const origin = new Vector3();
const direction = new Vector3();

/** 지금 각도에서 캐릭터가 보이려면 카메라를 얼마나 멀리 둘 수 있는지 (m) */
export function visibleDistance(
  occluders: Mesh[],
  target: readonly [number, number, number],
  yaw: number,
  pitch: number,
  wanted: number,
  groundY: number,
): number {
  const camera = orbitPosition(target, yaw, pitch, wanted, groundY);
  const hits = [0, BODY_DROP].map((drop): number | null => {
    origin.set(target[0], target[1] - drop, target[2]);
    direction.set(camera[0] - origin.x, camera[1] - origin.y, camera[2] - origin.z);
    const length = direction.length();
    if (length < 1e-3) return null;
    raycaster.set(origin, direction.divideScalar(length));
    raycaster.far = length;
    const first = raycaster.intersectObjects(occluders, false)[0];
    // 머리 기준 거리로 맞춰 돌려줌
    return first ? (first.distance / length) * Math.hypot(camera[0] - target[0], camera[1] - target[1], camera[2] - target[2]) : null;
  });
  return occludedDistance(Math.max(wanted, FOLLOW.minDistance), hits);
}

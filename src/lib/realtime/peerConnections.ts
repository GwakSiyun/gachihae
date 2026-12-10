// 한 사람(clientId)이 연결을 여러 개 가진 경우 — 같은 브라우저에서 탭을 두 개 열면 이름표가 같은 연결이 둘이 된다.
// 그대로 두면 두 탭의 위치가 번갈아 와서 캐릭터가 두 자리를 순간이동한다. 그래서 "지금 움직이고 있는 연결" 하나만 따라간다. 순수 로직.

/** 이만큼(m·라디안) 달라지면 움직인 것으로 봄 */
const MOVED = 0.05;

interface Pose {
  x: number;
  z: number;
  facing: number;
}

interface Visitor {
  /** 접속해 있는 연결들 → 그 연결이 마지막으로 보낸 위치 */
  connections: Map<string, Pose | null>;
  /** 화면에 그리는 위치를 가져오는 연결 */
  active: string | null;
}

const visitors = new Map<string, Visitor>();

function visitor(clientId: string): Visitor {
  let v = visitors.get(clientId);
  if (!v) {
    v = { connections: new Map(), active: null };
    visitors.set(clientId, v);
  }
  return v;
}

export function addConnection(clientId: string, connectionId: string): void {
  const v = visitor(clientId);
  if (!v.connections.has(connectionId)) v.connections.set(connectionId, null);
}

/** 연결 하나가 나감. 남은 연결이 없으면 true (그 사람을 지워도 됨) */
export function dropConnection(clientId: string, connectionId: string): boolean {
  const v = visitors.get(clientId);
  if (!v) return true;
  v.connections.delete(connectionId);
  if (v.active === connectionId) v.active = null;
  if (v.connections.size > 0) return false;
  visitors.delete(clientId);
  return true;
}

/** 이 위치를 화면에 반영할지 — 따라가던 연결이거나, 다른 연결이 실제로 움직이기 시작했을 때 */
export function followPose(clientId: string, connectionId: string, pose: Pose): boolean {
  const v = visitor(clientId);
  const before = v.connections.get(connectionId);
  v.connections.set(connectionId, { x: pose.x, z: pose.z, facing: pose.facing });
  if (v.active === null || v.active === connectionId) {
    v.active = connectionId;
    return true;
  }
  const moved =
    !!before && (Math.hypot(pose.x - before.x, pose.z - before.z) > MOVED || Math.abs(pose.facing - before.facing) > MOVED);
  if (moved) v.active = connectionId;
  return moved;
}

export function clearConnections(): void {
  visitors.clear();
}

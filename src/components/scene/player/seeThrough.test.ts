import { describe, expect, it } from "vitest";
import { BoxGeometry, Group, Mesh, MeshLambertMaterial, PerspectiveCamera, ShaderLib, Vector2 } from "three";
import { KEEP_SOLID, applySeeThrough, injectSeeThrough, seeThroughUniforms, updateSeeThrough } from "./seeThrough";

describe("가리는 사물 투명하게", () => {
  it("마을에서 쓰는 재질 셰이더에 끼워 넣을 자리가 있음", () => {
    for (const name of ["lambert", "basic", "standard"] as const) {
      const shader = { vertexShader: ShaderLib[name].vertexShader, fragmentShader: ShaderLib[name].fragmentShader };
      injectSeeThrough(shader);
      expect(shader.vertexShader).toContain("vSeeY = (modelMatrix * seeWorld).y");
      expect(shader.fragmentShader).toContain("discard");
    }
  });

  it("마을 재질에는 붙이고 캐릭터에는 안 붙임", () => {
    const scene = new Group();
    const wall = new Mesh(new BoxGeometry(), new MeshLambertMaterial());
    const player = new Group();
    player.userData = KEEP_SOLID;
    const body = new Mesh(new BoxGeometry(), new MeshLambertMaterial());
    player.add(body);
    scene.add(wall, player);
    applySeeThrough(scene);
    expect((wall.material as MeshLambertMaterial).customProgramCacheKey()).toContain("see-through");
    expect((body.material as MeshLambertMaterial).customProgramCacheKey()).not.toContain("see-through");
  });

  it("캐릭터가 화면 가운데 있으면 동그라미도 가운데", () => {
    const camera = new PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.set(0, 0.85, 6);
    camera.updateMatrixWorld();
    updateSeeThrough(camera, (t: Vector2) => t.set(800, 800), { x: 0, y: 0, z: 0 });
    expect(seeThroughUniforms.uSeeCenter.value.x).toBeCloseTo(400);
    expect(seeThroughUniforms.uSeeCenter.value.y).toBeCloseTo(400);
    expect(seeThroughUniforms.uSeeRadius.value).toBeGreaterThan(50);
    expect(seeThroughUniforms.uSeeDepth.value).toBeLessThan(6);
  });
});

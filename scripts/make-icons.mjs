// 앱 아이콘(남색 새벽 하늘 + 산 능선에 걸쳐 떠오르는 해) PNG·ICO 생성 스크립트
// 사용: node scripts/make-icons.mjs   (macOS · Google Chrome 필요)
// 크롬 헤드리스에서 캔버스로 그린 뒤 toDataURL 로 PNG 를 그대로 받는다 (투명 모서리 유지). 추가 패키지 없음.
// - 브라우저 탭(favicon.ico): 둥근 칸 + 바깥 투명
// - 홈 화면(apple-icon·manifest): 꽉 찬 사각형 (아이폰·안드로이드가 알아서 둥글게 깎음)
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const root = new URL("..", import.meta.url).pathname;
const work = mkdtempSync(join(tmpdir(), "gachihae-icons-"));

/**
 * size: 출력 px
 * rounded: 둥근 칸(바깥 투명) — 탭용
 * scale: 해·능선 크기 비율 (maskable 은 안드로이드가 가장자리를 잘라서 작게)
 * 64px 이상(홈 화면)엔 작은 별을 더한다.
 */
function html(size, { rounded = false, scale = 1 } = {}) {
  return `<!doctype html><html><head><meta charset="utf-8"></head><body><script>
(() => { // 전역 이름(top 등)과 안 부딪히게 함수 안에서
const s = ${size}, rounded = ${rounded}, k = ${scale}, big = s >= 64;
const c = document.createElement("canvas");
c.width = c.height = s;
const ctx = c.getContext("2d");
const cx = s / 2;

if (rounded) { ctx.beginPath(); ctx.roundRect(0, 0, s, s, s * 0.22); ctx.clip(); }

// 남색 하늘 (아래로 갈수록 살짝 밝게)
const sky = ctx.createLinearGradient(0, 0, 0, s);
sky.addColorStop(0, "#16204a");
sky.addColorStop(0.62, "#2b2f63");
sky.addColorStop(1, "#2b2f63");
ctx.fillStyle = sky;
ctx.fillRect(0, 0, s, s);

if (big) {
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  for (const [x, y, r] of [[0.18, 0.16, 0.012], [0.8, 0.13, 0.01], [0.66, 0.27, 0.007], [0.3, 0.32, 0.007], [0.88, 0.36, 0.008]]) {
    ctx.beginPath(); ctx.arc(x * s, y * s, r * s, 0, Math.PI * 2); ctx.fill();
  }
}

// 능선·해 — 가운데 기준으로 k 배 (maskable 여백)
const Y = (v) => s / 2 + (v - 0.5) * s * k;
const X = (v) => s / 2 + (v - 0.5) * s * k;
const ridgeY = Y(0.66);
const sunR = s * 0.27 * k;
const sunY = ridgeY + s * 0.02 * k;

// 해 둘레 빛
const glow = ctx.createRadialGradient(cx, sunY, sunR * 0.8, cx, sunY, sunR * 1.9);
glow.addColorStop(0, "rgba(255,170,90,0.55)");
glow.addColorStop(1, "rgba(255,150,80,0)");
ctx.fillStyle = glow;
ctx.fillRect(0, 0, s, s);

// 해
const sun = ctx.createLinearGradient(0, sunY - sunR, 0, sunY);
sun.addColorStop(0, "#ffe08a");
sun.addColorStop(1, "#ff8a3d");
ctx.fillStyle = sun;
ctx.beginPath(); ctx.arc(cx, sunY, sunR, 0, Math.PI * 2); ctx.fill();

// 완만한 산 능선 (화면 끝까지)
ctx.fillStyle = "#0e1636";
ctx.beginPath();
ctx.moveTo(0, Y(0.7));
ctx.lineTo(X(0), Y(0.7));
ctx.quadraticCurveTo(X(0.25), Y(0.6), X(0.5), Y(0.68));
ctx.quadraticCurveTo(X(0.78), Y(0.75), X(1), Y(0.64));
ctx.lineTo(s, Y(0.64));
ctx.lineTo(s, s); ctx.lineTo(0, s); ctx.closePath(); ctx.fill();

document.body.textContent = "PNG:" + c.toDataURL("image/png") + ":END";
})();
</script></body></html>`;
}

function render(name, size, options) {
  const file = join(work, `${name}.html`);
  writeFileSync(file, html(size, options));
  const dom = execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--dump-dom", `file://${file}`], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  const match = /PNG:data:image\/png;base64,([A-Za-z0-9+/=]+):END/.exec(dom);
  if (!match) throw new Error(`${name}: 캔버스 결과를 못 받음`);
  const png = Buffer.from(match[1], "base64");
  const w = png.readUInt32BE(16);
  const h = png.readUInt32BE(20);
  if (w !== size || h !== size) throw new Error(`${name}: ${w}x${h} (기대 ${size}x${size})`);
  return png;
}

/** PNG 여러 장을 담은 .ico (PNG 내장 ICO — 최신 브라우저 지원) */
function toIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  const dir = Buffer.alloc(16 * entries.length);
  let offset = 6 + dir.length;
  entries.forEach(({ size, png }, i) => {
    const o = i * 16;
    dir.writeUInt8(size >= 256 ? 0 : size, o);
    dir.writeUInt8(size >= 256 ? 0 : size, o + 1);
    dir.writeUInt8(0, o + 2);
    dir.writeUInt8(0, o + 3);
    dir.writeUInt16LE(1, o + 4);
    dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(png.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += png.length;
  });
  return Buffer.concat([header, dir, ...entries.map((e) => e.png)]);
}

mkdirSync(join(root, "public/icons"), { recursive: true });

// 홈 화면·manifest용 (꽉 찬 사각형)
writeFileSync(join(root, "public/icons/icon-192.png"), render("icon-192", 192));
writeFileSync(join(root, "public/icons/icon-512.png"), render("icon-512", 512));
writeFileSync(join(root, "public/icons/icon-maskable-512.png"), render("maskable-512", 512, { scale: 0.8 }));
// 아이폰 '홈 화면에 추가' (Next.js 파일 규칙: app/apple-icon.png)
writeFileSync(join(root, "src/app/apple-icon.png"), render("apple-180", 180));
// 브라우저 탭 (16·32·48) — 둥근 칸, 바깥 투명
const ico = toIco([16, 32, 48].map((size) => ({ size, png: render(`fav-${size}`, size, { rounded: true }) })));
writeFileSync(join(root, "src/app/favicon.ico"), ico);

console.log("아이콘 생성 완료:", work);

// 링크 미리보기 이미지 생성 스크립트 — 새벽 하늘 · 떠오르는 해 · 소원 등불 · 눈 덮인 마을
// 사용: node scripts/make-og.mjs   (macOS · Google Chrome · Apple SD Gothic Neo 필요)
// 결과: src/app/opengraph-image.png (Next.js 파일 규칙 → og:image 자동 연결)
// 서버에서 그리면 한글 글꼴이 없어 빠지므로, 미리 PNG로 찍어 넣는다. (며칠쉬지 make-og.mjs 방식)
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const root = new URL("..", import.meta.url).pathname;
const work = mkdtempSync(join(tmpdir(), "gachihae-og-"));
const W = 1200;
const H = 630;

/** 등불 하나 (위가 넓은 종이 등 + 아래 불꽃) — x·y 는 중심, h 는 높이 */
function lantern(x, y, h, opacity = 1) {
  const w = 78; // viewBox(100) 기준 폭 — 크기는 svg width/height 로만 바꾼다
  return `<svg class="lantern" style="left:${x - h}px;top:${y - h}px;opacity:${opacity}" width="${h * 2}" height="${h * 2}" viewBox="-50 -50 100 100">
  <defs>
    <radialGradient id="g${x}" cx="0" cy="0" r="50" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#ffc277" stop-opacity="0.55"/><stop offset="1" stop-color="#ff9a4d" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="b${x}" x1="0" y1="-25" x2="0" y2="25" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#ffe7a8"/><stop offset="0.55" stop-color="#ffb25e"/><stop offset="1" stop-color="#ff8a3d"/>
    </linearGradient>
    <radialGradient id="f${x}" cx="0" cy="18" r="8" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#fffbe6"/><stop offset="1" stop-color="#ffe6a0" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle r="50" fill="url(#g${x})"/>
  <path d="M${-w / 4} -21 Q0 -28 ${w / 4} -21 L${(w / 4) * 0.6} 23 Q0 26.5 ${(-w / 4) * 0.6} 23 Z" fill="url(#b${x})"/>
  <circle cy="18" r="8" fill="url(#f${x})"/>
</svg>`;
}

// 등불 배치 (오른쪽 하늘, 멀수록 작고 흐리게)
const lanterns = [
  [820, 150, 120, 1],
  [1010, 240, 92, 0.95],
  [690, 300, 70, 0.85],
  [1110, 110, 58, 0.8],
  [930, 90, 46, 0.7],
  [600, 150, 40, 0.6],
  [1060, 380, 44, 0.65],
  [760, 420, 34, 0.55],
]
  .map(([x, y, h, o]) => lantern(x, y, h, o))
  .join("");

// 별 (위치 고정)
const stars = [
  [70, 60, 2], [210, 110, 1.5], [380, 40, 2], [520, 90, 1.5], [660, 40, 2], [1150, 300, 1.5], [460, 210, 1.2], [140, 250, 1.4],
]
  .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="0.8"/>`)
  .join("");

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;width:${W}px;height:${H}px;overflow:hidden}
body{position:relative;font-family:"Apple SD Gothic Neo",sans-serif;color:#f4f1ea;
  background:linear-gradient(180deg,#0b1530 0%,#1b2552 38%,#4a3f74 62%,#c9705a 82%,#f08a4b 100%)}
.bg{position:absolute;inset:0}
.lantern{position:absolute}
.text{position:absolute;left:80px;top:150px;width:560px}
.brand{display:flex;align-items:center;gap:14px;font-size:30px;font-weight:800;letter-spacing:-0.5px}
.brand i{display:block;width:14px;height:14px;border-radius:50%;background:#ffb25e;box-shadow:0 0 16px #ffb25e}
h1{margin:26px 0 0;font-size:66px;line-height:1.22;font-weight:800;letter-spacing:-2px;text-shadow:0 2px 18px rgba(11,21,48,0.6)}
h1 em{font-style:normal;color:#ffc277}
.sub{margin:22px 0 0;font-size:27px;line-height:1.55;color:#dfe3f2;text-shadow:0 2px 12px rgba(11,21,48,0.6)}
</style></head><body>
<svg class="bg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <radialGradient id="sunGlow" cx="900" cy="462" r="360" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#ffd08a" stop-opacity="0.9"/><stop offset="0.35" stop-color="#ff9a5a" stop-opacity="0.45"/><stop offset="1" stop-color="#ff8a4b" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="snow" x1="0" y1="480" x2="0" y2="630" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#eef2fb"/><stop offset="1" stop-color="#c9d2ea"/>
    </linearGradient>
  </defs>
  ${stars}
  <circle cx="900" cy="462" r="360" fill="url(#sunGlow)"/>
  <!-- 산 능선 위로 반쯤 떠오른 해 -->
  <circle cx="900" cy="462" r="66" fill="#ffe1ad"/>
  <!-- 먼 산 -->
  <path d="M0 520 Q160 455 330 505 T700 488 T1010 470 T1200 500 L1200 630 L0 630Z" fill="#3a3560"/>
  <!-- 기와지붕 실루엣 (곡선 처마) -->
  <g fill="#262447">
    <path d="M150 545 Q175 520 205 512 L295 512 Q325 520 350 545 Q300 535 250 538 Q200 535 150 545Z"/>
    <rect x="182" y="540" width="136" height="26"/>
    <path d="M1010 540 Q1032 518 1058 511 L1138 511 Q1164 518 1186 540 Q1142 531 1098 534 Q1054 531 1010 540Z"/>
    <rect x="1038" y="535" width="120" height="24"/>
  </g>
  <!-- 눈 덮인 언덕 -->
  <path d="M0 575 Q200 540 420 566 T820 560 T1200 548 L1200 630 L0 630Z" fill="url(#snow)"/>
</svg>
${lanterns}
<div class="text">
  <div class="brand"><i></i>같이해맞이</div>
  <h1>새해 소원,<br><em>등불</em>로 같이 날려요</h1>
  <p class="sub">소원을 적어 하늘로 날리고<br>1월 1일엔 다 같이 해맞이</p>
</div>
</body></html>`;

const file = join(work, "og.html");
const out = join(work, "og.png");
writeFileSync(file, html);
execFileSync(
  CHROME,
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    `--window-size=${W},${H}`,
    `--screenshot=${out}`,
    `file://${file}`,
  ],
  { stdio: "ignore" },
);
const png = readFileSync(out);
const w = png.readUInt32BE(16);
const h = png.readUInt32BE(20);
if (w !== W || h !== H) throw new Error(`og: ${w}x${h} (기대 ${W}x${H})`);
writeFileSync(join(root, "src/app/opengraph-image.png"), png);
writeFileSync(
  join(root, "src/app/opengraph-image.alt.txt"),
  "같이해맞이 — 새해 소원, 등불로 같이 날려요. 새벽 하늘에 떠오르는 해와 소원 등불들, 눈 덮인 기와 마을",
);
console.log("미리보기 이미지 생성 완료");

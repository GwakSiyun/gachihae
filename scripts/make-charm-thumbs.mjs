// 부적 원본(public/img/<종류>_<번호>.png, 장당 약 1.6MB)을 화면용 작은 webp 로 줄여 public/charms 에 만든다.
// 원본은 그대로 두고(나중 저장용), 화면에는 이 가벼운 파일을 쓴다. 사용: node scripts/make-charm-thumbs.mjs
import sharp from "sharp";

const KINDS = { health: "건강", love: "연애", job: "취업", wealth: "재물" };
const WIDTH = 680; // 창 안 이미지 최대 약 340px 의 2배 (선명하게)

for (const [id, label] of Object.entries(KINDS)) {
  for (let n = 1; n <= 4; n++) {
    const out = `public/charms/${id}_${n}.webp`;
    const info = await sharp(`public/img/${label}_${n}.png`).resize({ width: WIDTH }).webp({ quality: 80 }).toFile(out);
    console.log(out, Math.round(info.size / 1024) + "KB");
  }
}

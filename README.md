# 같이해맞이 — 새해 소원 등불 날리기 · 온라인 해맞이

3D 새벽 언덕에서 새해 소원을 적어 등불로 날리고, 다른 사람들 등불도 같이 보는 사이트.

```bash
npm install
npm run dev
npm run build && npm run typecheck && npm run lint && npm test
```

- 성능 수치 보기: 주소 뒤에 `?debug` (FPS·최저 FPS·픽셀 비율·삼각형·draw call)
- 유입 측정: `?from=instagram` / `?from=youtube` → Vercel Analytics 에 `/from/{출처}` 가상 경로로 기록

## 에셋(3D·소리) 출처·라이선스

| 에셋 | 출처 | 라이선스 |
| --- | --- | --- |
| 하늘·별·언덕·등불 | 코드로 만든 기본 도형(three.js geometry) | 해당 없음(직접 제작) |
| 보신각 종소리 `public/sounds/bell.mp3` | Pixabay — "midnight bell" by soundreality (Pixabay ID 644161), 사용자가 Pixabay 에서 받음 | Pixabay Content License — 출처 표기 의무 없음, 상업·비상업 사용 가능, 파일을 그대로 따로 판매·배포 금지 (https://pixabay.com/service/license-summary/, 2026-12-03 확인) |
| 배경음악 `public/sounds/bgm.mp3` | Pixabay — "start of something new" by music_for_videos (Pixabay ID 163681), 사용자가 Pixabay 에서 받음 | Pixabay Content License — 종소리와 같음 (2026-12-03 확인) |

외부 3D 모델·텍스처·소리를 추가하면 이 표에 출처 URL과 라이선스(CC0 등 상업 이용 가능)를 먼저 적는다. 확인 안 되면 쓰지 않는다.

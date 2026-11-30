# 같이해맞이 — 새해 소원 등불 날리기 · 온라인 해맞이

3D 새벽 언덕에서 새해 소원을 적어 등불로 날리고, 다른 사람들 등불도 같이 보는 사이트.

```bash
npm install
npm run dev
npm run build && npm run typecheck && npm run lint && npm test
```

- 성능 수치 보기: 주소 뒤에 `?debug` (FPS·최저 FPS·픽셀 비율·삼각형·draw call)
- 유입 측정: `?from=instagram` / `?from=youtube` → Vercel Analytics 에 `/from/{출처}` 가상 경로로 기록

## 3D 에셋 출처·라이선스

| 에셋 | 출처 | 라이선스 |
| --- | --- | --- |
| 하늘·별·언덕·등불 | 코드로 만든 기본 도형(three.js geometry) | 해당 없음(직접 제작) |

외부 3D 모델·텍스처를 추가하면 이 표에 출처 URL과 라이선스(CC0 등 상업 이용 가능)를 먼저 적는다. 확인 안 되면 쓰지 않는다.

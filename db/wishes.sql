-- 같이해맞이 소원 등불 — 소원 전용 Neon 프로젝트 (의견 feedback 테이블과 다른 DB)
-- Neon 콘솔 SQL Editor 에서 한 번 실행한다. 여러 번 실행해도 안전하다.
-- 쓰기는 서버(Server Action)에서만. 접속 정보는 서버 전용 환경변수 WISHES_DATABASE_DATABASE_URL (Vercel Neon 연결, prefix WISHES_DATABASE).
-- 2026-12-01 새 Neon 프로젝트(gachihae-wishes, 싱가포르)에 실행함.

create table if not exists wishes (
  id            bigint      generated always as identity primary key,
  message       text        not null check (char_length(message) between 1 and 40),
  nickname      text        not null check (char_length(nickname) between 2 and 10),  -- 랜덤 생성("포근한 눈송이") 또는 사용자가 고친 값(서버가 검사)
  color         text        not null default 'orange' check (color in ('orange', 'pink', 'yellow', 'sky', 'green')),  -- 등불 색
  place         text        not null default 'sky' check (place in ('sky', 'river')),  -- sky = 날리기(하늘), river = 띄우기(강)
  is_public     boolean     not null default true,  -- false = 등불은 모두에게 보이지만 글은 쓴 사람만 볼 수 있음
  room          text        not null default 'hill-01',                                 -- v5 방 나누기 대비 (해맞이 언덕 01, 02…)
  client_hash   text        not null,   -- 같은 사람 판별: HMAC(익명 쿠키 id, 서버 비밀값). 원본 값 저장 X
  ip_hash       text        not null,   -- 같은 IP 판별: HMAC(IP, 서버 비밀값). 원본 IP 저장 X
  source        text        not null default 'direct',                                  -- instagram · youtube · direct
  report_count  integer     not null default 0,
  hidden_reason text        check (hidden_reason in ('reports', 'admin')),              -- null = 공개
  hidden_at     timestamptz,
  deleted_at    timestamptz,  -- 작성자가 지웠지만 신고 이력이 있어 보관 중 (신고 없으면 줄을 진짜 지움) — 2026-12-02 추가(db/2026-12-02-wish-author-delete.sql)
  created_at    timestamptz not null default now(),
  -- 숨김 사유와 숨긴 시각은 함께 있거나 함께 비어 있어야 한다
  constraint wishes_hidden_pair check ((hidden_reason is null) = (hidden_at is null))
);

-- 하늘·강에 띄울 최근 등불 N개 (숨김 안 된 것)
create index if not exists wishes_visible_recent_idx on wishes (room, place, created_at desc) where hidden_at is null;
-- 도배 제한 (최근 몇 초·몇 시간 안에 몇 개 날렸는지) + 내 소원 목록
create index if not exists wishes_client_recent_idx on wishes (client_hash, created_at desc);
create index if not exists wishes_ip_recent_idx on wishes (ip_hash, created_at desc);

-- 신고: 한 사람이 같은 소원을 여러 번 신고해도 1번만 센다 (기본키로 막음)
create table if not exists wish_reports (
  wish_id       bigint      not null references wishes (id) on delete cascade,
  reporter_hash text        not null,
  created_at    timestamptz not null default now(),
  primary key (wish_id, reporter_hash)
);

-- 운영용 조회 예시
-- 신고 많은 순: select id, message, report_count, hidden_reason from wishes where report_count > 0 order by report_count desc;
-- 경로별 소원 수: select source, count(*) from wishes group by source;

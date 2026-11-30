-- 같이해맞이 소원 등불 — 소원 전용 Neon 프로젝트 (의견 feedback 테이블과 다른 DB)
-- Neon 콘솔 SQL Editor 에서 한 번 실행한다. 여러 번 실행해도 안전하다.
-- 쓰기는 서버(Server Action)에서만. 접속 정보는 서버 전용 환경변수 WISHES_DATABASE_URL.

create table if not exists wishes (
  id            bigint      generated always as identity primary key,
  message       text        not null check (char_length(message) between 1 and 40),
  nickname      text        not null check (char_length(nickname) between 1 and 20),  -- 서버가 랜덤 생성("포근한 눈송이"), 사용자 입력 아님
  room          text        not null default 'hill-01',                                 -- v5 방 나누기 대비 (해맞이 언덕 01, 02…)
  client_hash   text        not null,   -- 같은 사람 판별: HMAC(익명 쿠키 id, 서버 비밀값). 원본 값 저장 X
  ip_hash       text        not null,   -- 같은 IP 판별: HMAC(IP, 서버 비밀값). 원본 IP 저장 X
  source        text        not null default 'direct',                                  -- instagram · youtube · direct
  report_count  integer     not null default 0,
  hidden_reason text        check (hidden_reason in ('reports', 'admin')),              -- null = 공개
  hidden_at     timestamptz,
  created_at    timestamptz not null default now(),
  -- 숨김 사유와 숨긴 시각은 함께 있거나 함께 비어 있어야 한다
  constraint wishes_hidden_pair check ((hidden_reason is null) = (hidden_at is null))
);

-- 하늘에 띄울 최근 공개 소원 N개
create index if not exists wishes_visible_recent_idx on wishes (room, created_at desc) where hidden_at is null;
-- 도배 제한 (최근 몇 초·몇 시간 안에 몇 개 날렸는지)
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

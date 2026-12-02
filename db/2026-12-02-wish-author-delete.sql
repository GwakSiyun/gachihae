-- 작성자 삭제 (2026-12-02) — 이미 만든 소원 DB 에 한 번 실행. 여러 번 실행해도 안전하다. (칸 추가만, 기존 데이터 변경 없음)
-- 신고가 1회 이상인 소원은 작성자가 지워도 운영 확인용으로 남기고 deleted_at 만 찍는다 (하늘·내 소원에선 사라짐).
-- 신고가 없는 소원은 진짜 지운다 (이 칸은 쓰지 않음).
-- hidden_reason(신고·관리자 숨김)과 따로 두어, 신고로 숨겨진 소원을 지워도 그 기록이 덮이지 않게 한다.
alter table wishes add column if not exists deleted_at timestamptz;

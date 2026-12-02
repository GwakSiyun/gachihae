import "server-only";

import { neon } from "@neondatabase/serverless";
import { cacheLife, cacheTag } from "next/cache";
import {
  AUTO_HIDE_REPORTS,
  DEFAULT_ROOM,
  VISIBLE_WISH_LIMIT,
  WISHES_CACHE_TAG,
  toLanternColor,
  toLanternPlace,
  type LanternColor,
  type LanternPlace,
  type RecentCounts,
} from "./rules";
import type { AdminWish, MyWish, PublicWish } from "./types";

/**
 * 소원 저장소 — 소원 전용 Neon 프로젝트 (서버 전용 환경변수). 테이블 정의는 db/wishes.sql.
 * Vercel 의 Neon 연결이 prefix(WISHES_DATABASE) 뒤에 원래 이름(DATABASE_URL)을 붙여
 * 실제 이름은 WISHES_DATABASE_DATABASE_URL 이 된다 (2026-12-01 연결 결과 확인).
 * 의견(feedback)은 다른 DB(DATABASE_URL)라 섞지 않는다.
 */

const DB_URL_ENV = "WISHES_DATABASE_DATABASE_URL";

export function hasWishesDb(): boolean {
  return Boolean(process.env[DB_URL_ENV]);
}

function db(): ReturnType<typeof neon> {
  const url = process.env[DB_URL_ENV];
  if (!url) throw new Error(`${DB_URL_ENV} 이 설정되지 않았어요.`);
  return neon(url);
}

interface WishRow {
  id: string; // bigint 는 문자열로 온다
  message: string | null;
  nickname: string;
  color: string;
  place: string;
  created_at: string | Date;
}

interface MyWishRow extends WishRow {
  message: string;
  is_public: boolean;
  hidden: boolean;
  reported: boolean;
}

function toPublicWish(row: WishRow): PublicWish {
  return {
    id: Number(row.id),
    message: row.message,
    nickname: row.nickname,
    // DB check 제약으로 목록 밖 값은 들어올 수 없지만, 타입을 좁히려고 한 번 더 확인
    color: toLanternColor(row.color) ?? "orange",
    place: toLanternPlace(row.place) ?? "sky",
    createdAt: new Date(row.created_at).toISOString(),
  };
}

function toMyWish(row: MyWishRow): MyWish {
  const base = toPublicWish(row);
  return { ...base, message: row.message, isPublic: row.is_public, hidden: row.hidden, reported: row.reported };
}

/**
 * 하늘(또는 강)에 띄울 최근 등불. 1분 단위로 캐시하고, 새 소원·신고 숨김 때 태그로 바로 비운다.
 * 비공개 소원도 등불은 보이지만 글은 SQL 단계에서 null 로 바꿔서, 서버 밖으로 아예 나가지 않는다.
 * DB 연결이 없으면(로컬·미설정) 빈 목록 — 화면은 "아직 등불이 없어요"로 처리하고 가짜 소원은 만들지 않는다.
 */
export async function listVisibleWishes(place: LanternPlace = "sky", room: string = DEFAULT_ROOM): Promise<PublicWish[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(WISHES_CACHE_TAG);
  if (!hasWishesDb()) return [];
  const rows = (await db()`
    select id, case when is_public then message else null end as message, nickname, color, place, created_at
    from wishes
    where room = ${room} and place = ${place} and hidden_at is null and deleted_at is null
    order by created_at desc
    limit ${VISIBLE_WISH_LIMIT}
  `) as WishRow[];
  return rows.map(toPublicWish);
}

/** 같은 익명 쿠키로 쓴 소원 (최근 50개). 쿠키가 바뀌면 예전 소원은 찾을 수 없다 — 로그인 없는 구조의 한계 */
export async function listMyWishes(clientHash: string): Promise<MyWish[]> {
  const rows = (await db()`
    select id, message, nickname, color, place, is_public, hidden_at is not null as hidden, report_count > 0 as reported, created_at
    from wishes
    where client_hash = ${clientHash} and deleted_at is null
    order by created_at desc
    limit ${VISIBLE_WISH_LIMIT}
  `) as MyWishRow[];
  return rows.map(toMyWish);
}

export async function countRecentWishes(clientHash: string, ipHash: string): Promise<RecentCounts> {
  const rows = (await db()`
    select
      count(*) filter (where client_hash = ${clientHash} and created_at > now() - interval '30 seconds')::int as client_30s,
      count(*) filter (where client_hash = ${clientHash})::int as client_hour,
      count(*) filter (where ip_hash = ${ipHash})::int as ip_hour
    from wishes
    where created_at > now() - interval '1 hour'
      and (client_hash = ${clientHash} or ip_hash = ${ipHash})
  `) as { client_30s: number; client_hour: number; ip_hour: number }[];
  const row = rows[0];
  return {
    clientLast30s: row?.client_30s ?? 0,
    clientLastHour: row?.client_hour ?? 0,
    ipLastHour: row?.ip_hour ?? 0,
  };
}

export interface NewWish {
  message: string;
  nickname: string;
  color: LanternColor;
  place: LanternPlace;
  isPublic: boolean;
  clientHash: string;
  ipHash: string;
  source: string;
}

export async function insertWish(input: NewWish): Promise<PublicWish> {
  const rows = (await db()`
    insert into wishes (message, nickname, color, place, is_public, room, client_hash, ip_hash, source)
    values (${input.message}, ${input.nickname}, ${input.color}, ${input.place}, ${input.isPublic},
            ${DEFAULT_ROOM}, ${input.clientHash}, ${input.ipHash}, ${input.source})
    returning id, message, nickname, color, place, created_at
  `) as WishRow[];
  const row = rows[0];
  if (!row) throw new Error("소원 저장 결과가 비었어요.");
  return toPublicWish(row);
}

export type ReportResult = "reported" | "already_reported" | "not_found";

/**
 * 신고 한 번에 처리: 비공개 소원은 글이 안 보이므로 신고 대상이 아니다(숨기기만 가능).
 * 같은 사람 중복 신고는 기본키로 무시 → 새 신고일 때만 수를 올리고,
 * 서로 다른 사람 AUTO_HIDE_REPORTS 명이 되면 그 자리에서 숨김(공개 중이던 소원만).
 */
export async function reportWish(wishId: number, reporterHash: string): Promise<{ result: ReportResult; hidden: boolean }> {
  const rows = (await db()`
    with target as (
      select id from wishes where id = ${wishId} and is_public and deleted_at is null
    ),
    inserted as (
      insert into wish_reports (wish_id, reporter_hash)
      select id, ${reporterHash} from target
      on conflict do nothing
      returning wish_id
    ),
    updated as (
      update wishes w
      set report_count = w.report_count + 1,
          hidden_reason = case when w.hidden_at is null and w.report_count + 1 >= ${AUTO_HIDE_REPORTS} then 'reports' else w.hidden_reason end,
          hidden_at     = case when w.hidden_at is null and w.report_count + 1 >= ${AUTO_HIDE_REPORTS} then now() else w.hidden_at end
      from inserted i
      where w.id = i.wish_id
      returning w.hidden_at is not null as hidden
    )
    select
      (select count(*) from target)::int as found,
      (select count(*) from inserted)::int as inserted,
      coalesce((select hidden from updated), false) as hidden
  `) as { found: number; inserted: number; hidden: boolean }[];
  const row = rows[0];
  if (!row || row.found === 0) return { result: "not_found", hidden: false };
  if (row.inserted === 0) return { result: "already_reported", hidden: false };
  return { result: "reported", hidden: row.hidden };
}

/** 관리자 목록 — 신고 많은 순 → 최근 순, 숨긴 것도 포함 (최근 200개). 비공개 글은 SQL 에서 빼고 가져옴 */
export async function listAdminWishes(): Promise<AdminWish[]> {
  const rows = (await db()`
    select id, case when is_public then message else null end as message, nickname, color, is_public,
           report_count, hidden_reason, deleted_at is not null as deleted, created_at
    from wishes
    order by report_count desc, created_at desc
    limit 200
  `) as {
    id: string;
    message: string | null;
    nickname: string;
    color: string;
    is_public: boolean;
    report_count: number;
    hidden_reason: string | null;
    deleted: boolean;
    created_at: string | Date;
  }[];
  return rows.map((r) => ({
    id: Number(r.id),
    message: r.message,
    nickname: r.nickname,
    color: toLanternColor(r.color) ?? "orange",
    isPublic: r.is_public,
    reportCount: r.report_count,
    hiddenReason: r.hidden_reason === "reports" || r.hidden_reason === "admin" ? r.hidden_reason : null,
    deletedByAuthor: r.deleted,
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

/** 관리자가 숨김 */
export async function adminHideWish(id: number): Promise<boolean> {
  const rows = (await db()`
    update wishes set hidden_reason = 'admin', hidden_at = now()
    where id = ${id}
    returning id
  `) as { id: string }[];
  return rows.length > 0;
}

/**
 * 관리자가 복구 — 다시 공개하고 신고 수를 0으로 (그대로 두면 다음 신고 한 번에 바로 다시 숨겨짐).
 * 이미 신고한 사람 기록(wish_reports)은 남겨 같은 사람이 또 신고해도 세지 않음
 */
export async function adminRestoreWish(id: number): Promise<boolean> {
  const rows = (await db()`
    update wishes set hidden_reason = null, hidden_at = null, report_count = 0
    where id = ${id}
    returning id
  `) as { id: string }[];
  return rows.length > 0;
}

/** 내가 쓴 소원 하나 (수정·삭제 전 확인용). 남의 소원이거나 지운 소원이면 null */
export async function getMyWish(id: number, clientHash: string): Promise<MyWish | null> {
  const rows = (await db()`
    select id, message, nickname, color, place, is_public, hidden_at is not null as hidden, report_count > 0 as reported, created_at
    from wishes
    where id = ${id} and client_hash = ${clientHash} and deleted_at is null
  `) as MyWishRow[];
  const row = rows[0];
  return row ? toMyWish(row) : null;
}

/**
 * 내 소원 글 고치기 — 새 줄을 만들지 않고 그 줄을 고친다. 쓴 사람(같은 익명 쿠키)만.
 * 숨겨진 소원(신고·관리자)은 못 고침 (고쳐서 다시 보이게 하는 꼼수 방지). 신고 수는 그대로.
 * 반환: 모두에게 보이는 모양(비공개면 글 null) / 못 고쳤으면 null
 */
export async function updateMyWish(id: number, clientHash: string, message: string): Promise<PublicWish | null> {
  const rows = (await db()`
    update wishes set message = ${message}
    where id = ${id} and client_hash = ${clientHash} and deleted_at is null and hidden_at is null
    returning id, case when is_public then message else null end as message, nickname, color, place, created_at
  `) as WishRow[];
  const row = rows[0];
  return row ? toPublicWish(row) : null;
}

export type DeleteMyWishResult = "deleted" | "kept" | "not_found";

/**
 * 내 소원 지우기 — 쓴 사람만.
 * - 신고 0회: 줄을 진짜 지움 (신고 기록 테이블은 cascade)
 * - 신고 1회 이상: 운영 확인용으로 남기고 deleted_at 만 찍음 (하늘·내 소원에선 사라짐, 관리자만 봄)
 */
export async function deleteMyWish(id: number, clientHash: string): Promise<DeleteMyWishResult> {
  const rows = (await db()`
    with target as (
      select id, report_count from wishes
      where id = ${id} and client_hash = ${clientHash} and deleted_at is null
    ),
    kept as (
      update wishes w set deleted_at = now()
      from target t
      where w.id = t.id and t.report_count > 0
      returning w.id
    ),
    removed as (
      delete from wishes w
      using target t
      where w.id = t.id and t.report_count = 0
      returning w.id
    )
    select (select count(*) from kept)::int as kept, (select count(*) from removed)::int as removed
  `) as { kept: number; removed: number }[];
  const row = rows[0];
  if (row && row.removed > 0) return "deleted";
  if (row && row.kept > 0) return "kept";
  return "not_found";
}

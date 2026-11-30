import "server-only";

import { neon } from "@neondatabase/serverless";
import { cacheLife, cacheTag } from "next/cache";
import { AUTO_HIDE_REPORTS, DEFAULT_ROOM, VISIBLE_WISH_LIMIT, WISHES_CACHE_TAG, type RecentCounts } from "./rules";
import type { PublicWish } from "./types";

/**
 * 소원 저장소 — 소원 전용 Neon 프로젝트 (WISHES_DATABASE_URL, 서버 전용). 테이블 정의는 db/wishes.sql.
 * 의견(feedback)은 다른 DB(DATABASE_URL)라 섞지 않는다.
 */

export function hasWishesDb(): boolean {
  return Boolean(process.env.WISHES_DATABASE_URL);
}

function db(): ReturnType<typeof neon> {
  const url = process.env.WISHES_DATABASE_URL;
  if (!url) throw new Error("WISHES_DATABASE_URL 이 설정되지 않았어요.");
  return neon(url);
}

interface WishRow {
  id: string; // bigint 는 문자열로 온다
  message: string;
  nickname: string;
  created_at: string | Date;
}

function toPublicWish(row: WishRow): PublicWish {
  return {
    id: Number(row.id),
    message: row.message,
    nickname: row.nickname,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

/**
 * 하늘에 띄울 최근 공개 소원. 1분 단위로 캐시하고, 새 소원·신고 숨김 때 태그로 바로 비운다.
 * DB 연결이 없으면(로컬·미설정) 빈 목록 — 화면은 "아직 등불이 없어요"로 처리하고 가짜 소원은 만들지 않는다.
 */
export async function listVisibleWishes(room: string = DEFAULT_ROOM): Promise<PublicWish[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(WISHES_CACHE_TAG);
  if (!hasWishesDb()) return [];
  const rows = (await db()`
    select id, message, nickname, created_at
    from wishes
    where room = ${room} and hidden_at is null
    order by created_at desc
    limit ${VISIBLE_WISH_LIMIT}
  `) as WishRow[];
  return rows.map(toPublicWish);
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
  clientHash: string;
  ipHash: string;
  source: string;
}

export async function insertWish(input: NewWish): Promise<PublicWish> {
  const rows = (await db()`
    insert into wishes (message, nickname, room, client_hash, ip_hash, source)
    values (${input.message}, ${input.nickname}, ${DEFAULT_ROOM}, ${input.clientHash}, ${input.ipHash}, ${input.source})
    returning id, message, nickname, created_at
  `) as WishRow[];
  const row = rows[0];
  if (!row) throw new Error("소원 저장 결과가 비었어요.");
  return toPublicWish(row);
}

export type ReportResult = "reported" | "already_reported" | "not_found";

/**
 * 신고 한 번에 처리: 같은 사람 중복 신고는 기본키로 무시 → 새 신고일 때만 수를 올리고,
 * 서로 다른 사람 AUTO_HIDE_REPORTS 명이 되면 그 자리에서 숨김(공개 중이던 소원만).
 */
export async function reportWish(wishId: number, reporterHash: string): Promise<{ result: ReportResult; hidden: boolean }> {
  const rows = (await db()`
    with target as (
      select id from wishes where id = ${wishId}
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

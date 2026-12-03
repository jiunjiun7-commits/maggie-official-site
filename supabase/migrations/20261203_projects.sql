-- ==========================================================================
-- Migration：專業服務實錄（PROJECTS & CASE STUDIES）
-- 建立日期：2026/12/03
-- 狀態：⚠️ 尚未在正式資料庫執行。等 Maggie 確認後，在 Supabase → SQL Editor
--       開一個「新的空白分頁」貼上整份執行。可重複執行（全部都有 if not exists / on conflict）。
--
-- 權限設計（重點）：
--   1. 網站只在伺服器端用 service_role 金鑰讀寫，service_role 本來就略過 RLS。
--   2. projects 資料表開啟 RLS，而且「不建立任何 policy」，並收回 anon / authenticated 的權限：
--      → 未登入訪客就算拿到公開的 anon key，直接打 Supabase API 也讀不到任何一列，草稿當然也讀不到。
--   3. 前台頁面只會拿 status = 'published' 的文章；草稿只能從後台
--      /admin/projects/[id]/preview 看，那個路徑受 LINE 登入保護。
--   4. 圖片放在公開的 project-images 空間（網址要能直接顯示在網頁上），
--      但 storage.objects 沒有任何 policy：訪客無法上傳、修改、刪除，也無法列出檔案清單。
--      上傳只走後台 API（需登入）→ 伺服器用 service_role 寫入。
--      檔名是隨機 UUID；草稿裡的圖片除非知道完整網址，否則找不到。
-- ==========================================================================

begin;

-- ---------- 1. 資料表 ----------
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique,                       -- 自訂網址 /projects/[slug]，草稿可以先空白
  status      text not null default 'draft' check (status in ('draft', 'published')),
  data        jsonb not null default '{}'::jsonb, -- 標題、分類、封面、摘要、數據、內文、媒體報導、SEO…
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint projects_slug_format check (slug is null or slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create index if not exists projects_status_idx on public.projects (status);

comment on table public.projects is
  '專業服務實錄文章。記錄服務經歷，不是成交紀錄，不列入成交實績統計。';

-- ---------- 2. RLS 與權限 ----------
alter table public.projects enable row level security;

-- 收回公開角色的所有權限（Supabase 預設會把 public schema 的表開給 anon / authenticated）
revoke all on table public.projects from anon, authenticated;

-- 只有伺服器端的 service_role 能讀寫
grant select, insert, update, delete on table public.projects to service_role;

-- 刻意不建立任何 policy：開了 RLS 又沒有 policy = anon / authenticated 一列都看不到。

-- ---------- 3. 圖片儲存空間 ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-images',
  'project-images',
  true,                                           -- 公開讀取：網頁上的 <img> 才能顯示
  4194304,                                        -- 單檔上限 4MB（與後台上傳限制一致）
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- storage.objects 不為 project-images 建立任何 policy：
--   訪客 / 一般登入者 → 不能上傳、覆寫、刪除、列出檔案。
--   service_role（網站伺服器）→ 略過 RLS，可以上傳。

commit;

-- ==========================================================================
-- 執行後的檢查（全部是唯讀查詢，可以放心執行）
-- ==========================================================================
-- (a) RLS 有開：應該回傳 true
-- select relrowsecurity from pg_class where oid = 'public.projects'::regclass;
--
-- (b) 沒有任何 policy：應該回傳 0 列
-- select * from pg_policies where schemaname = 'public' and tablename = 'projects';
--
-- (c) 只有 service_role（與擁有者 postgres）有權限，不應出現 anon / authenticated
-- select grantee, privilege_type from information_schema.role_table_grants
--  where table_schema = 'public' and table_name = 'projects' order by grantee;
--
-- (d) 圖片空間設定
-- select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'project-images';
--
-- (e) storage.objects 上沒有針對 project-images 的 policy：應該回傳 0 列
-- select policyname from pg_policies
--  where schemaname = 'storage' and tablename = 'objects'
--    and (qual like '%project-images%' or with_check like '%project-images%');

-- ==========================================================================
-- 萬一要撤回（會刪掉所有文章資料，執行前務必確認！）
-- ==========================================================================
-- drop table if exists public.projects;
-- 圖片空間要先在 Storage 介面清空檔案，再刪除 project-images。

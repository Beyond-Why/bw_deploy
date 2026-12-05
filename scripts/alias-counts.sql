-- Read-only: rows the engagement aliases (src/lib/engagementAliases.ts)
-- count toward /the-field-that-powers-the-world. Run in Supabase's SQL
-- editor on production. It changes nothing.
with keys(content_type, content_id) as (
  values
    ('series',  'deep-dives/the-field-that-powers-the-world'),
    ('episode', 'deep-dives/the-field-that-powers-the-world/episode_1'),
    ('episode', 'deep-dives/the-field-that-powers-the-world/episode_2'),
    ('episode', 'deep-dives/the-field-that-powers-the-world/episode_3'),
    ('episode', 'deep-dives/the-field-that-powers-the-world/episode_4')
)
select 'likes' as kind, count(*) as rows, count(distinct user_id) as people
  from likes join keys using (content_type, content_id)
union all
select 'bookmarks', count(*), count(distinct user_id)
  from bookmarks join keys using (content_type, content_id)
union all
select 'reading_progress', count(*), count(distinct user_id)
  from reading_progress join keys using (content_type, content_id)
union all
select 'comments (not deleted)', count(*), count(distinct user_id)
  from comments join keys using (content_type, content_id)
  where not is_deleted;

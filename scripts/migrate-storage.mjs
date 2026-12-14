// 이전 Supabase 프로젝트의 공개 스토리지 이미지를 새 프로젝트로 복사한다.
// 백업 SQL(supabase/backups/261214)에 등장하는 URL만 대상이며, 버킷/경로는 그대로 유지한다.
//
// 실행 (새 프로젝트 값이 들어있는 .env.local 사용):
//   node --env-file=.env.local scripts/migrate-storage.mjs
//
// 필요 환경변수: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (모두 "새" 프로젝트 값)
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';

const OLD_HOST = 'https://lrqqxzlxuilwfumitwmc.supabase.co';
const BACKUP_DIR = 'supabase/backups/261214';
const URL_RE = /https:\/\/lrqqxzlxuilwfumitwmc\.supabase\.co\/storage\/v1\/object\/public\/([^/]+)\/([^'",)\s]+)/g;

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
if (!url || !key) throw new Error('NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY가 필요합니다.');
if (url.includes('lrqqxzlxuilwfumitwmc')) throw new Error('.env.local이 아직 이전 프로젝트를 가리킵니다.');

const files = new Map(); // "bucket/path" -> { bucket, path }
for (const name of readdirSync(BACKUP_DIR).filter((f) => f.endsWith('.sql'))) {
  const sql = readFileSync(join(BACKUP_DIR, name), 'utf8');
  for (const [, bucket, path] of sql.matchAll(URL_RE)) files.set(`${bucket}/${path}`, { bucket, path });
}
console.log(`대상 파일 ${files.size}개 → ${url}`);

const supabase = createClient(url, key);
let ok = 0;
const failed = [];

for (const { bucket, path } of files.values()) {
  try {
    const res = await fetch(`${OLD_HOST}/storage/v1/object/public/${bucket}/${path}`);
    if (!res.ok) throw new Error(`download ${res.status}`);
    const body = Buffer.from(await res.arrayBuffer());
    const { error } = await supabase.storage.from(bucket).upload(path, body, {
      contentType: res.headers.get('content-type') ?? 'application/octet-stream',
      upsert: true,
    });
    if (error) throw error;
    ok += 1;
  } catch (e) {
    failed.push(`${bucket}/${path} — ${e.message ?? e}`);
  }
}

console.log(`완료 ${ok}/${files.size}`);
if (failed.length) {
  console.error(`실패 ${failed.length}건:\n${failed.join('\n')}`);
  process.exit(1);
}

import { neon } from '@neondatabase/serverless';

const url = process.env.DATABASE_URL;
console.log('Has DATABASE_URL?', !!url);

try {
  const sql = neon(url);
  const rows = await sql`select 1 as ok`;
  console.log('DB OK:', rows);
} catch (e) {
  console.error('DB FAIL:', e.name, e.message);
  console.error(e.stack?.split('\n').slice(0,5).join('\n'));
}

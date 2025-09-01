import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);

export const handler = async () => {
  try {
    const rows = await sql`SELECT now() as server_time`;
    return {
      statusCode: 200,
      body: JSON.stringify({ ok: true, db_time: rows[0].server_time })
    };
  } catch (err) {
    console.error('[db-test error]', err);
    return {
      statusCode: 500,
      body: JSON.stringify({
        ok: false,
        error: err.message,
        stack: err.stack?.split('\n').slice(0,3)
      })
    };
  }
};

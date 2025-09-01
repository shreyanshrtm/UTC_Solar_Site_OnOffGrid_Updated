import { neon } from '@neondatabase/serverless';
import { stringify } from 'csv-stringify/sync';

const connectionString =
  process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL;

const sql = neon(connectionString);

export const handler = async (event) => {
  const ADMIN_KEY = process.env.ADMIN_KEY;
  const key = event.queryStringParameters.key;

  if (!ADMIN_KEY || key !== ADMIN_KEY) {
    return { statusCode: 403, body: 'Forbidden' };
  }

  // optional filters
  const form = event.queryStringParameters.form || null;
  const since = event.queryStringParameters.since || null;
  const until = event.queryStringParameters.until || null;

  try {
    let where = [];
    if (form) where.push(sql`form_type = ${form}`);
    if (since) where.push(sql`created_at >= ${since}`);
    if (until) where.push(sql`created_at <= ${until}`);

    const query = where.length
      ? sql`SELECT * FROM leads WHERE ${sql.join(where, sql` AND `)} ORDER BY created_at DESC`
      : sql`SELECT * FROM leads ORDER BY created_at DESC`;

    const rows = await query;

    // CSV export
    const csv = stringify(rows, { header: true });

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": "attachment; filename=leads.csv"
      },
      body: csv
    };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: 'Server error' };
  }
};

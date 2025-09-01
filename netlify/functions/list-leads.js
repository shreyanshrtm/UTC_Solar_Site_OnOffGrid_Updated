import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);
const ok = (status, body) => ({
  statusCode: status,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body)
});

export const handler = async (event) => {
  const token = event.headers['x-admin-token'];
  if (!token || token !== process.env.ADMIN_TOKEN) {
    return ok(401, { message: 'Unauthorized' });
  }

  try {
    const qp = event.queryStringParameters || {};
    const form_type = qp.form_type?.toLowerCase();
    const q = qp.q?.trim();
    const limit = Math.min(parseInt(qp.limit || '50', 10), 200);
    const offset = Math.max(parseInt(qp.offset || '0', 10), 0);

    // Build where conditions
    const conds = [];
    const params = [];

    if (form_type && ['residential','commercial','society','service'].includes(form_type)) {
      conds.push(`form_type = $${params.length + 1}`); params.push(form_type);
    }
    if (q) {
      conds.push(`(name ilike $${params.length + 1} or phone ilike $${params.length + 1} or email ilike $${params.length + 1} or city ilike $${params.length + 1})`);
      params.push(`%${q}%`);
    }

    const where = conds.length ? `where ${conds.join(' and ')}` : '';
    const items = await sql(
      `select id, form_type, name, phone, email, city, company_name, load_requirement_kw,
              society_name, flats_count, service_type, address, notes, created_at, source
         from leads
         ${where}
         order by created_at desc
         limit ${limit} offset ${offset}`,
      params
    );

    // total count for pagination
    const totalRows = await sql(`select count(*)::int as c from leads ${where}`, params);
    const total = totalRows?.[0]?.c || 0;

    return ok(200, { items, total, limit, offset });
  } catch (e) {
    console.error(e);
    return ok(500, { message: 'Server error' });
  }
};

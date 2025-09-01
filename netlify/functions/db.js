// Use Neon’s serverless driver (best for lambda-style functions)
import { neon } from '@neondatabase/serverless';

const DATABASE_URL = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;

if (!DATABASE_URL) {
  console.error('❌ Missing DATABASE_URL (or NEON_DATABASE_URL). Set it in Netlify → Site settings → Environment.');
}

// `sql` is a tagged template function: await sql`SELECT 1`
export const sql = neon(DATABASE_URL);

// Helper: run a statement with params object -> named columns mapping
export async function insertLead(row) {
  // normalize/guard
  const {
    form_type, name, phone, email, pincode, city, company_name, society_name,
    bill_range, avg_bill, service_type, capacity_kw, notes, consent,
    ua, ip, page
  } = row;

  const res = await sql/*sql*/`
    INSERT INTO leads (
      form_type, name, phone, email, pincode, city,
      company_name, society_name, bill_range, avg_bill,
      service_type, capacity_kw, notes, consent,
      ua, ip, page
    )
    VALUES (
      ${form_type}, ${name}, ${phone}, ${email}, ${pincode}, ${city},
      ${company_name}, ${society_name}, ${bill_range}, ${avg_bill},
      ${service_type}, ${capacity_kw}, ${notes}, ${consent},
      ${ua}, ${ip}, ${page}
    )
    RETURNING id, created_at
  `;
  return res[0];
}

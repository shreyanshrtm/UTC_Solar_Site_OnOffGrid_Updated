// netlify/functions/submit-form.js
import { neon } from '@neondatabase/serverless';

const connectionString =
  process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL;

const sql = neon(connectionString);

export const handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  };

  try {
    // CORS preflight (optional)
    if (event.httpMethod === 'OPTIONS') {
      return { statusCode: 204, headers };
    }
    if (event.httpMethod !== 'POST') {
      return { statusCode: 405, headers, body: JSON.stringify({ ok: false, message: 'Method Not Allowed' }) };
    }

    if (!connectionString) {
      throw new Error('DATABASE_URL not set');
    }

    const body = JSON.parse(event.body || '{}');

    // Required for routing
    const form_type = String(body.form_type || '').toLowerCase().trim();
    const allowed = new Set(['residential', 'commercial', 'society', 'service']);
    if (!allowed.has(form_type)) {
      return { statusCode: 400, headers, body: JSON.stringify({ ok: false, message: 'Invalid form_type' }) };
    }

    // Basic shared validation
    const name = (body.name || '').toString().trim();
    const phone = (body.phone || '').toString().trim();

    // Honeypot (anti-spam)
    if (body.honeypot) {
      return { statusCode: 200, headers, body: JSON.stringify({ ok: true, message: 'Thanks!' }) };
    }

    if (!name || !phone) {
      return { statusCode: 400, headers, body: JSON.stringify({ ok: false, message: 'Name and phone are required.' }) };
    }

    // Normalize optional fields
    const email   = body.email?.toString().trim() || null;
    const city    = body.city?.toString().trim() || null;
    const pincode = body.pincode?.toString().trim() || null;
    const address = body.address?.toString().trim() || null;
    const bill_range = body.bill_range?.toString().trim() || null;

    // consent → boolean (handles '1','true','yes', etc.)
    const consentRaw = body.consent;
    const consent = (typeof consentRaw === 'boolean')
      ? consentRaw
      : (typeof consentRaw === 'string'
          ? /^(1|true|t|yes|y|on)$/i.test(consentRaw.trim())
          : null);

    const company_name        = body.company_name?.toString().trim() || null;
    const load_requirement_kw = body.load_requirement_kw != null ? Number(body.load_requirement_kw) : null;

    const society_name = body.society_name?.toString().trim() || null;
    const flats_count  = body.flats_count != null ? Number(body.flats_count) : null;

    const service_type = body.service_type?.toString().trim() || null; // 'cleaning' | 'maintenance' | 'both'
    const notes        = body.notes?.toString().trim() || null;

    // Insert — explicit column list
    const result = await sql/*sql*/`
      INSERT INTO leads (
        form_type, name, phone,
        email, city, pincode, address, bill_range, consent,
        company_name, load_requirement_kw,
        society_name, flats_count, service_type,
        notes, source
      ) VALUES (
        ${form_type}, ${name}, ${phone},
        ${email}, ${city}, ${pincode}, ${address}, ${bill_range}, ${consent},
        ${company_name}, ${load_requirement_kw},
        ${society_name}, ${flats_count}, ${service_type},
        ${notes}, 'utc-solar-website'
      )
      RETURNING id, created_at
    `;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true, message: 'Saved successfully', id: result[0]?.id }),
    };
  } catch (err) {
    // Log full error to Netlify console
    console.error('[submit-form error]', err);

    // Helpful debug JSON in dev only
    const debug = process.env.NETLIFY_DEV
      ? {
          name: err?.name,
          code: err?.code,
          message: err?.message,
          stack: String(err?.stack || '').split('\n').slice(0, 5),
        }
      : undefined;

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ ok: false, message: 'Server error', debug }),
    };
  }
};

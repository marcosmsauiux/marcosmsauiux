import pg from 'pg';

let pool;
export function banco() {
  if (!pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL não configurada');
    const local = /@?(localhost|127\.0\.0\.1)[:/]/.test(url) || url.includes('host=/');
    const ca = process.env.DATABASE_CA?.replace(/\\n/g, '\n');
    // sslmode na URL sobrescreveria a opção ssl e descartaria o certificado.
    const limpa = url.replace(/([?&])sslmode=[^&]*&?/, '$1').replace(/[?&]$/, '');
    pool = new pg.Pool({
      connectionString: limpa,
      max: 3,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 8_000,
      ssl: local ? false : { rejectUnauthorized: true, ...(ca && { ca }) },
    });
    pool.on('error', (e) => console.error('banco:', e.message));
  }
  return pool;
}

export async function q(sql, args = []) {
  return (await banco().query(sql, args)).rows;
}

export async function fechar() {
  await pool?.end();
  pool = undefined;
}

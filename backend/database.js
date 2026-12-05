require('dotenv').config();

const { Pool } = require('pg');

const cloudUrl = process.env.STORAGE_POSTGRES_URL || process.env.DATABASE_URL;
const usarSupabase = Boolean(cloudUrl || process.env.DB_SSL_CA);

if (process.env.VERCEL && !usarSupabase) {
    throw new Error('Falta configurar la conexión a Supabase en Vercel');
}

const config = {
    max: usarSupabase ? 2 : 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
};

if (cloudUrl) {
    const url = new URL(cloudUrl);
    // Las opciones SSL de la URI pueden sustituir la configuración TLS de pg.
    for (const key of ['sslmode', 'sslcert', 'sslkey', 'sslrootcert', 'ssl']) {
        url.searchParams.delete(key);
    }
    config.connectionString = url.toString();
} else {
    Object.assign(config, {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 5432),
        database: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD
    });
}

if (usarSupabase) {
    const ca = process.env.DB_SSL_CA;
    if (!ca) {
        throw new Error('Falta el certificado raíz DB_SSL_CA de Supabase');
    }
    config.ssl = {
        ca: ca.replace(/\\n/g, '\n'),
        rejectUnauthorized: true
    };
}

const pool = new Pool(config);
// El esquema de PostGIS difiere entre la instalación local y Supabase.
pool.postgisSchema = usarSupabase ? 'extensions' : 'public';

pool.on('error', (error) => {
    console.error('Error en conexión PostgreSQL:', error.message);
});

module.exports = pool;


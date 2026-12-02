
require('dotenv').config();

const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

// Probar la conexión con PostgreSQL
async function probarConexion() {
    try {
        const resultado = await pool.query(`
            SELECT
                current_database() AS base_datos,
                COUNT(*) AS total_poligonos
            FROM public.poligonos_zonificacion;
        `);

        console.log('Conexión exitosa a PostgreSQL');
        console.log('Base de datos:', resultado.rows[0].base_datos);
        console.log('Polígonos:', resultado.rows[0].total_poligonos);

    } catch (error) {
        console.error('Error de conexión:', error.message);
    } finally {
        await pool.end();
    }
}

probarConexion();

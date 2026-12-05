
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const pool = require('./database');
const postgis = pool.postgisSchema;

const app = express();
const PORT = process.env.PORT || 3000;

// Seguridad básica
app.use(helmet());
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173'
}));
app.use(express.json({ limit: '100kb' }));

app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-8',
    legacyHeaders: false
}));

// Comprobar que la API funciona
app.get('/api/estado', (req, res) => {
    res.json({
        proyecto: 'GeoNorma AQP',
        estado: 'Servidor funcionando'
    });
});

// Consultar un polígono y sus parámetros normativos
app.get('/api/poligonos/:fid', async (req, res) => {
    const fid = req.params.fid;

    // Validar identificador
    if (!/^\d+$/.test(fid)) {
        return res.status(400).json({
            error: 'El fid debe ser un número entero positivo o cero'
        });
    }

    try {
        const resultado = await pool.query(`
            SELECT
                p.fid,
                p.codigo_zona,
                z.nombre_zona,
                pn.id_parametro,
                pn.uso_principal,
                pn.densidad_neta,
                pn.lote_minimo,
                pn.frente_minimo,
                pn.altura_edificacion,
                pn.coeficiente_edificacion,
                pn.area_libre,
                pn.retiros,
                pn.alineamiento_fachada,
                pn.estacionamientos,
                pn.observaciones,
                f.titulo AS fuente_normativa
            FROM public.poligonos_zonificacion p
            JOIN public.zonificacion_normativa z
                ON z.codigo_zona = p.codigo_zona
            LEFT JOIN public.parametros_normativa pn
                ON pn.fid = p.fid
            LEFT JOIN public.fuente_normativa f
                ON f.id_fuente = pn.id_fuente
            WHERE p.fid = $1
            ORDER BY pn.id_parametro
        `, [fid]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                error: 'Polígono no encontrado'
            });
        }

        const primerRegistro = resultado.rows[0];

        res.json({
            fid: primerRegistro.fid,
            codigo_zona: primerRegistro.codigo_zona,
            nombre_zona: primerRegistro.nombre_zona,
            parametros: resultado.rows
                .filter(fila => fila.id_parametro !== null)
                .map(fila => ({
                    uso_principal: fila.uso_principal,
                    densidad_neta: fila.densidad_neta,
                    lote_minimo: fila.lote_minimo,
                    frente_minimo: fila.frente_minimo,
                    altura_edificacion: fila.altura_edificacion,
                    coeficiente_edificacion: fila.coeficiente_edificacion,
                    area_libre: fila.area_libre,
                    retiros: fila.retiros,
                    alineamiento_fachada: fila.alineamiento_fachada,
                    estacionamientos: fila.estacionamientos,
                    observaciones: fila.observaciones,
                    fuente_normativa: fila.fuente_normativa
                }))
        });

    } catch (error) {
        console.error('Error al consultar polígono:', error.message);

        res.status(500).json({
            error: 'Error interno del servidor'
        });
    }
});



 // Obtener polígonos de GeoNorma AQP en formato GeoJSON
app.get('/api/poligonos', async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                fid,
                codigo_zona,
                ${postgis}.ST_AsGeoJSON(${postgis}.ST_Transform(geom, 4326)) AS geometria
            FROM public.poligonos_zonificacion
            ORDER BY fid;
        `);

        const geojson = {
            type: 'FeatureCollection',
            features: resultado.rows.map(fila => ({
                type: 'Feature',
                properties: {
                    fid: fila.fid,
                    codigo_zona: fila.codigo_zona
                },
                geometry: JSON.parse(fila.geometria)
            }))
        };

        res.json(geojson);

    } catch (error) {
        console.error('Error al obtener polígonos:', error.message);
        res.status(500).json({
            error: 'No se pudieron obtener los polígonos'
        });
    }
});



 // Consultar zonificación mediante coordenadas
app.get('/api/consultaZona', async (req, res) => {
    const { lat, lon } = req.query;

    // Validar que las coordenadas sean numéricas
    if (
        lat === undefined ||
        lon === undefined ||
        String(lat).trim() === '' ||
        String(lon).trim() === ''
    ) {
        return res.status(400).json({
            error: 'Debes proporcionar latitud y longitud'
        });
    }

    const latitud = Number(lat);
    const longitud = Number(lon);

    if (
        !Number.isFinite(latitud) ||
        !Number.isFinite(longitud) ||
        latitud < -90 || latitud > 90 ||
        longitud < -180 || longitud > 180
    ) {
        return res.status(400).json({
            error: 'Coordenadas no válidas'
        });
    }

    try {
        const resultado = await pool.query(`
            SELECT
                p.fid,
                p.codigo_zona,
                z.nombre_zona
            FROM public.poligonos_zonificacion p
            JOIN public.zonificacion_normativa z
                ON z.codigo_zona = p.codigo_zona
            WHERE ${postgis}.ST_Intersects(
                p.geom,
                ${postgis}.ST_Transform(
                    ${postgis}.ST_SetSRID(${postgis}.ST_MakePoint($1, $2), 4326),
                    32719
                )
            )
            ORDER BY p.fid
        `, [longitud, latitud]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'No se encontró zonificación para esta ubicación'
            });
        }

        // Informar si existen polígonos superpuestos
        res.json({
            encontrado: true,
            total_coincidencias: resultado.rows.length,
            poligonos: resultado.rows,
            advertencia: resultado.rows.length > 1
                ? 'La ubicación coincide con más de un polígono. Se requiere revisar la zonificación.'
                : null
        });

    } catch (error) {
        console.error('Error en consulta espacial:', error.message);

        res.status(500).json({
            error: 'Error interno al consultar la zonificación'
        });
    }
});


app.listen(PORT, () => {
    console.log(`GeoNorma AQP ejecutándose en http://localhost:${PORT}`);
});


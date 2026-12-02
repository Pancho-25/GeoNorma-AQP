// Desarrollo: API local en puerto 3000.
// Producción en dominio separado: asignar aquí la URL HTTPS pública del backend.
// Producción con proxy /api en el mismo dominio: dejar el valor vacío.
window.GEONORMA_API_BASE = '';
window.GeoNormaAPI = (window.GEONORMA_API_BASE ||
  (['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'http://localhost:3000' : location.origin)).replace(/\/$/, '');

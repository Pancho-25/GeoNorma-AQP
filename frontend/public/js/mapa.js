
/*
  GeoNorma AQP
  Visor de zonificación de Arequipa.

  Fuente de datos:
  API Express + PostgreSQL/PostGIS.

  Funciona en dos modos:
  1. Dentro de index.html: envía datos al panel principal.
  2. Mapa completo: muestra su propia ficha normativa.
*/

const API = ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'http://localhost:3000'
    : 'https://geonorma-aqp-api.vercel.app';

const mapaIndependiente = window.parent === window;


// =====================================================
// 1. MAPAS BASE
// =====================================================

const tileDia = L.tileLayer(
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }
);

const tileNoche = L.tileLayer(
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }
);

tileNoche.on('add', () => {
  const contenedor = tileNoche.getContainer();

  if (contenedor) {
    contenedor.style.filter =
      'invert(1) hue-rotate(180deg) brightness(0.75) contrast(0.9)';
  }
});

const map = L.map('map', {
  center: [-16.409, -71.537],
  zoom: 12,
  layers: [tileDia]
});

let modoNoche = false;

document.querySelector('#themeToggle').addEventListener(
  'click',
  () => {
    map.removeLayer(modoNoche ? tileNoche : tileDia);

    map.addLayer(modoNoche ? tileDia : tileNoche);

    modoNoche = !modoNoche;

    document.querySelector('#themeIcon').textContent =
      modoNoche ? '☀️' : '🌙';

    document.querySelector('#themeText').textContent =
      modoNoche ? 'Modo Día' : 'Modo Noche';
  }
);


// =====================================================
// 2. COLORES DE ZONIFICACIÓN
// =====================================================

// Colores aproximados del PDM.
// Verificar contra la leyenda oficial.

const colores = {
  'RDB': '#FFF9A5',
  'RDM-1': '#FFE600',
  'RDM-2': '#FFCC00',
  'RDA-1': '#FF9900',
  'RDA-2': '#F07800',
  'I1R': '#FFFDD0',

  'CE': '#A50000',
  'CS': '#EA0000',
  'CZ': '#FF0000',
  'CIn': '#B50016',
  'CM': '#FF5959',

  'I-1': '#DA8BDE',
  'I-2': '#A52BB5',

  'E-1': '#1477C9',
  'E-2': '#1477C9',
  'E-3': '#1477C9',

  'H-1': '#34C5E8',
  'H-2': '#34C5E8',
  'H-3': '#34C5E8',
  'H-4': '#34C5E8',

  'OU1': '#C7C7C7',
  'OU2': '#696969',
  'ZR': '#17B600',

  'ZRE-CH': '#E9A9BB',
  'ZRE-PA': '#78D7A4',
  'ZRE-PN': '#98577B',
  'ZRE-PP': '#B98994',
  'ZRE-RI1': '#83893D',
  'ZRE-RI2': '#A4AF4E',
  'ZRE-RU': '#65364F',

  'ZA': '#76CB85',
  'ZAQ': '#999999',
  'ZM': '#4B4B4B',
  'RP': '#30B475',
  'EA': '#57C783'
};

const nombresZonas = {
  'RDB': 'Residencial de Densidad Baja',
  'RDM-1': 'Residencial de Densidad Media 1',
  'RDM-2': 'Residencial de Densidad Media 2',
  'RDA-1': 'Residencial de Densidad Alta 1',
  'RDA-2': 'Residencial de Densidad Alta 2',
  'I1R': 'Industria Elemental y Complementaria',

  'CE': 'Comercio Especializado',
  'CS': 'Comercio Sectorial',
  'CZ': 'Comercio Zonal',
  'CIn': 'Comercio Intensivo',
  'CM': 'Comercio Metropolitano',

  'I-1': 'Industria Elemental y Complementaria',
  'I-2': 'Industria Liviana',

  'E-1': 'Educación Básica',
  'E-2': 'Educación Superior Tecnológica',
  'E-3': 'Educación Superior Universitaria',

  'H-1': 'Centro de Salud',
  'H-2': 'Hospital General',
  'H-3': 'Hospital Especializado',
  'H-4': 'Instituto Especializado',

  'OU1': 'Otros Usos 1',
  'OU2': 'Otros Usos 2',
  'ZR': 'Zona de Recreación',

  'ZRE-CH': 'Zona de Reglamentación Especial - Centro Histórico',
  'ZRE-PA': 'Zona de Reglamentación Especial - Patrimonio Arqueológico',
  'ZRE-PN': 'Zona de Reglamentación Especial - Patrimonio Natural',
  'ZRE-PP': 'Zona de Reglamentación Especial - Protección Paisajista',
  'ZRE-RI1': 'Zona de Reglamentación Especial - Riesgo 1',
  'ZRE-RI2': 'Zona de Reglamentación Especial - Riesgo 2',
  'ZRE-RU': 'Zona de Reglamentación Especial - Renovación Urbana',

  'ZA': 'Zona Agrícola',
  'ZAQ': 'Zona de Actividades Extractivas',
  'ZM': 'Zona Monumental',
  'RP': 'Reserva Paisajista',
  'EA': 'Expansión Agrícola'
};

function estilo(feature) {
  return {
    color: '#555',
    weight: 0.6,
    fillColor:
      colores[feature.properties.codigo_zona] || '#BDBDBD',
    fillOpacity: 0.64
  };
}


// =====================================================
// 3. LEYENDA DE ZONIFICACIÓN
// =====================================================

const leyenda = L.control({
  position: 'bottomright'
});

leyenda.onAdd = function () {
  const contenedor = L.DomUtil.create('div');

  Object.assign(contenedor.style, {
    background: 'white',
    padding: '10px',
    borderRadius: '8px',
    boxShadow: '0 2px 8px #0003',
    maxHeight: '300px',
    maxWidth: 'min(310px, 80vw)',
    overflowY: 'auto',
    fontSize: '12px'
  });

  const titulo = document.createElement('details');

  const resumen = document.createElement('summary');

  resumen.textContent = 'Leyenda de zonificación';
  resumen.style.fontWeight = 'bold';
  resumen.style.cursor = 'pointer';

  titulo.appendChild(resumen);

  Object.entries(colores).forEach(([codigo, color]) => {
    const fila = document.createElement('div');

    Object.assign(fila.style, {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      marginTop: '7px'
    });

    const muestra = document.createElement('span');

    Object.assign(muestra.style, {
      width: '16px',
      height: '16px',
      display: 'inline-block',
      flexShrink: '0',
      backgroundColor: color,
      border: '1px solid #777'
    });

    const etiqueta = document.createElement('span');

    etiqueta.textContent =
      `${codigo} - ${nombresZonas[codigo] || 'Zona sin descripción'}`;

    fila.append(muestra, etiqueta);
    titulo.appendChild(fila);
  });

  contenedor.appendChild(titulo);

  L.DomEvent.disableClickPropagation(contenedor);
  L.DomEvent.disableScrollPropagation(contenedor);

  return contenedor;
};

leyenda.addTo(map);


// =====================================================
// 4. FUNCIONES PARA CREAR CONTENIDO
// =====================================================

function n(tag, value, className) {
  const elemento = document.createElement(tag);

  if (value !== undefined) {
    elemento.textContent = String(value);
  }

  if (className) {
    elemento.className = className;
  }

  return elemento;
}

function linea(nombre, valor) {
  const p = n('p');

  p.append(
    n('strong', nombre + ': '),
    document.createTextNode(valor ?? 'No especificado')
  );

  return p;
}

const fichaCampos = [
  ['Uso principal', 'uso_principal'],
  ['Densidad neta', 'densidad_neta'],
  ['Lote mínimo', 'lote_minimo'],
  ['Frente mínimo', 'frente_minimo'],
  ['Altura', 'altura_edificacion'],
  ['Coeficiente de edificación', 'coeficiente_edificacion'],
  ['Área libre', 'area_libre'],
  ['Retiros', 'retiros'],
  ['Alineamiento de fachada', 'alineamiento_fachada'],
  ['Estacionamientos', 'estacionamientos'],
  ['Observaciones', 'observaciones'],
  ['Fuente normativa', 'fuente_normativa']
];


// =====================================================
// 5. PANEL NORMATIVO PARA MAPA COMPLETO
// =====================================================

let panelNormativa = null;
let cuerpoNormativa = null;

if (mapaIndependiente) {

  // Estilos del panel.
  // No es necesario modificar mapa.css.

  const estilos = document.createElement('style');

  estilos.textContent = `
    
#panel-normativa-completo {
  position: fixed;
  top: 90px;
  right: 20px;
  bottom: auto;
  width: 370px;
  max-width: calc(100vw - 32px);
  max-height: calc(100dvh - 115px);
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  box-shadow: 0 8px 35px rgba(0,0,0,0.25);
  z-index: 2000;
  display: none;
  flex-direction: column;
  overflow: hidden;
  font-family: Arial, sans-serif;
  color: #111827;
}


    #panel-normativa-completo.abierto {
      display: flex;
    }

    .geonorma-panel-cabecera {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px 18px;
      background: #047857;
      color: white;
      flex-shrink: 0;
    }

    .geonorma-panel-cabecera h3 {
      margin: 0;
      font-size: 16px;
      color: white;
    }

    #cerrar-panel-normativa {
      background: transparent;
      border: 0;
      color: white;
      font-size: 26px;
      cursor: pointer;
      padding: 0 5px;
    }

    #cuerpo-panel-normativa {
      padding: 18px;
      overflow-y: auto;
      flex: 1;
      min-height: 0;
      font-size: 13px;
      line-height: 1.55;
    }

    #cuerpo-panel-normativa .badge {
      display: inline-block;
      background: #7c3aed;
      color: white;
      border-radius: 7px;
      font-weight: bold;
      padding: 5px 11px;
      margin-bottom: 10px;
    }

    #cuerpo-panel-normativa h4 {
      margin: 8px 0 12px;
      font-size: 15px;
      color: #111827;
    }

    #cuerpo-panel-normativa p {
      margin: 6px 0;
      overflow-wrap: anywhere;
    }

    #cuerpo-panel-normativa .norma-option {
      margin: 16px 0;
      padding: 14px;
      background: #f8fafc;
      border: 1px solid #dbe3ea;
      border-radius: 10px;
    }

    #cuerpo-panel-normativa .norma-option h4 {
      color: #047857;
      margin-top: 0;
    }

    #cuerpo-panel-normativa small {
      display: block;
      margin-top: 15px;
      padding: 10px;
      background: #fff7ed;
      color: #9a3412;
      border-radius: 8px;
      line-height: 1.5;
    }

    @media (max-width: 700px) {
      #panel-normativa-completo {
        top: auto;
        left: 0;
        right: 0;
        bottom: 0;
        width: 100%;
        max-width: 100%;
        max-height: 70dvh;
        border-radius: 18px 18px 0 0;
      }

      #cuerpo-panel-normativa {
        padding: 15px;
      }
    }
  `;

  document.head.appendChild(estilos);

  // Crear panel.

  panelNormativa = document.createElement('aside');

  panelNormativa.id = 'panel-normativa-completo';
  panelNormativa.setAttribute('aria-label', 'Ficha normativa');

  const cabecera = document.createElement('div');

  cabecera.className = 'geonorma-panel-cabecera';

  const titulo = document.createElement('h3');

  titulo.textContent = 'Ficha normativa';

  const cerrar = document.createElement('button');

  cerrar.id = 'cerrar-panel-normativa';
  cerrar.type = 'button';
  cerrar.textContent = '×';
  cerrar.setAttribute('aria-label', 'Cerrar ficha normativa');

  cabecera.append(titulo, cerrar);

  cuerpoNormativa = document.createElement('div');

  cuerpoNormativa.id = 'cuerpo-panel-normativa';

  panelNormativa.append(cabecera, cuerpoNormativa);

  document.body.appendChild(panelNormativa);

  cerrar.addEventListener('click', () => {
    panelNormativa.classList.remove('abierto');
  });
}


// =====================================================
// 6. GENERAR FICHA NORMATIVA
// =====================================================

function crearFicha(datos) {
  const div = n('div', undefined, 'info-panel');

  div.append(
    n('span', datos.codigo_zona, 'badge'),
    n('h4', datos.nombre_zona || datos.codigo_zona),
    linea('FID', datos.fid)
  );

  const parametros = datos.parametros || [];

  if (parametros.length > 1) {
    div.append(
      n(
        'p',
        `Existen ${parametros.length} alternativas normativas. ` +
        'Revisa las condiciones de cada una.'
      )
    );
  }

  parametros.forEach((parametro, indice) => {
    const seccion = n(
      'section',
      undefined,
      'norma-option'
    );

    seccion.append(
      n(
        'h4',
        `Alternativa ${indice + 1}: ` +
        (parametro.uso_principal || 'Uso no especificado')
      )
    );

    fichaCampos
      .filter(([etiqueta]) => etiqueta !== 'Uso principal')
      .forEach(([etiqueta, clave]) => {
        const valor = parametro[clave];

        if (
          valor !== null &&
          valor !== undefined &&
          valor !== ''
        ) {
          seccion.append(
            linea(etiqueta, valor)
          );
        }
      });

    div.append(seccion);
  });

  if (!parametros.length) {
    div.append(
      n(
        'p',
        'No se registraron parámetros normativos para esta zona.'
      )
    );
  }

  div.append(
    n(
      'small',
      'Información de referencia del PDM 2016–2025. ' +
      'Verificar vigencia normativa y condiciones con ' +
      'la autoridad competente.'
    )
  );

  return div;
}


// =====================================================
// 7. COMUNICACIÓN CON LA PÁGINA PRINCIPAL
// =====================================================

function enviarFicha(datos) {

  if (!mapaIndependiente) {

    // Mapa integrado en index.html.
    // Conserva la ficha lateral existente.

    window.parent.postMessage(
      {
        type: 'SELECT_ZONE',
        payload: datos
      },
      location.origin
    );

  } else {

    // Mapa completo.
    // Muestra su propia ficha normativa.

    cuerpoNormativa.replaceChildren(
      crearFicha(datos)
    );

    panelNormativa.classList.add('abierto');
  }
}

function limpiarFicha() {
  if (!mapaIndependiente) {
    window.parent.postMessage(
      { type: 'CLEAR_ZONE' },
      location.origin
    );
  }
}


// =====================================================
// 8. CONSULTAR PARÁMETROS DESDE LA API
// =====================================================

async function cargarFicha(fid) {
  const respuesta = await fetch(
    `${API}/api/poligonos/${encodeURIComponent(fid)}`
  );

  if (!respuesta.ok) {
    throw new Error(
      `Error consultando ficha: ${respuesta.status}`
    );
  }

  return await respuesta.json();
}


// =====================================================
// 9. SELECCIONAR POLÍGONOS
// =====================================================

async function seleccionarPoligono(
  fid,
  marker,
  tituloExtra = ''
) {

  marker.bindPopup(
    n('p', 'Identificando zonificación...'),
    { maxWidth: 280 }
  ).openPopup();

  try {

    const datos = await cargarFicha(fid);

    const contenido = n('div');

    if (tituloExtra) {
      contenido.append(
        n('p', tituloExtra)
      );
    }

    contenido.append(
      n('strong', `Zona: ${datos.codigo_zona}`)
    );

    contenido.append(
      linea('FID', datos.fid)
    );

    if (mapaIndependiente) {
      contenido.append(
        n('small', 'La ficha normativa se muestra en el panel.')
      );
    } else {
      contenido.append(
        n('small', 'Consulta los parámetros en el panel lateral.')
      );
    }

    marker.setPopupContent(contenido);

    // Enviar los parámetros a la ficha correspondiente.
    enviarFicha(datos);

  } catch (error) {

    console.error(error);

    marker.setPopupContent(
      n(
        'p',
        'No se pudieron consultar los parámetros normativos.'
      )
    );
  }
}

// Mantener el comportamiento original del mapa integrado.
map.on('popupclose', () => {
  if (!mapaIndependiente) {
    limpiarFicha();
  }
});


// =====================================================
// 10. CARGAR POLÍGONOS POSTGIS
// =====================================================

let capaGeojson = null;

const estado = L.control({
  position: 'bottomleft'
});

estado.onAdd = () => {
  const div = L.DomUtil.create(
    'div',
    'estado-mapa'
  );

  div.id = 'estado-mapa';

  div.textContent =
    'Cargando polígonos desde PostGIS…';

  return div;
};

estado.addTo(map);

fetch(`${API}/api/poligonos`)

  .then(respuesta => {
    if (!respuesta.ok) {
      throw new Error(
        'HTTP ' + respuesta.status
      );
    }

    return respuesta.json();
  })

  .then(datos => {

    if (
      datos.type !== 'FeatureCollection' ||
      !Array.isArray(datos.features)
    ) {
      throw new Error('GeoJSON inválido');
    }

    capaGeojson = L.geoJSON(datos, {

      style: estilo,

      onEachFeature: (feature, layer) => {

        layer.on('click', () => {
          seleccionarPoligono(
            feature.properties.fid,
            layer
          );
        });

        layer.on('mouseover', () => {
          layer.setStyle({
            weight: 2,
            fillOpacity: 0.78
          });
        });

        layer.on('mouseout', () => {
          capaGeojson.resetStyle(layer);
        });

      }

    }).addTo(map);

    if (capaGeojson.getLayers().length) {
      map.fitBounds(
        capaGeojson.getBounds()
      );
    }

    document.querySelector('#estado-mapa').textContent =
      `${datos.features.length} polígonos · PostGIS`;

  })

  .catch(error => {

    console.error('Carga PostGIS:', error);

    document.querySelector('#estado-mapa').textContent =
      'Error de conexión con GeoNorma API';

  });


// =====================================================
// 11. BUSCADOR DE DIRECCIONES
// =====================================================

// Las búsquedas comienzan cuando el usuario las solicita.

let marcadorBusqueda = null;

const geocoder = L.Control.geocoder({

  defaultMarkGeocode: false,

  placeholder: 'Buscar dirección o lugar en Arequipa…',

  geocoder: L.Control.Geocoder.nominatim({
    geocodingQueryParams: {
      countrycodes: 'pe',
      limit: 5
    }
  })

}).addTo(map);


// =====================================================
// 12. MOSTRAR ZONAS COINCIDENTES
// =====================================================

function popupCoincidencias(lugar, poligonos) {

  const contenedor = n(
    'div',
    undefined,
    'info-panel'
  );

  contenedor.append(
    n('strong', lugar)
  );

  if (poligonos.length > 1) {
    contenedor.append(
      n(
        'p',
        `${poligonos.length} polígonos coinciden: ` +
        'se requiere revisión.'
      )
    );
  }

  poligonos.forEach(zona => {

    const boton = n(
      'button',
      `Ver zona ${zona.codigo_zona} (FID ${zona.fid})`,
      'accion-zona'
    );

    boton.type = 'button';

    boton.addEventListener('click', () => {

      seleccionarPoligono(
        zona.fid,
        marcadorBusqueda,
        lugar
      );

    });

    contenedor.append(boton);
  });

  return contenedor;
}


// =====================================================
// 13. CONSULTA ESPACIAL POR DIRECCIÓN
// =====================================================

geocoder.on('markgeocode', async evento => {

  const latlng = evento.geocode.center;

  map.setView(latlng, 17);

  if (marcadorBusqueda) {
    map.removeLayer(marcadorBusqueda);
  }

  marcadorBusqueda = L.circleMarker(
    latlng,
    {
      radius: 8,
      color: '#fff',
      weight: 2,
      fillColor: '#db2777',
      fillOpacity: 1
    }
  ).addTo(map);

  marcadorBusqueda.bindPopup(
    n('p', 'Identificando zonificación…')
  ).openPopup();

  try {

    const url =
      `${API}/api/consultaZona` +
      `?lat=${encodeURIComponent(latlng.lat)}` +
      `&lon=${encodeURIComponent(latlng.lng)}`;

    const respuesta = await fetch(url);

    if (respuesta.status === 404) {

      marcadorBusqueda.setPopupContent(
        n(
          'p',
          'Ubicación encontrada, pero fuera de las zonas cartografiadas.'
        )
      );

      limpiarFicha();

      if (
        mapaIndependiente &&
        panelNormativa
      ) {
        panelNormativa.classList.remove('abierto');
      }

      return;
    }

    if (!respuesta.ok) {
      throw new Error(
        'Consulta espacial HTTP ' + respuesta.status
      );
    }

    const resultado = await respuesta.json();

    const zonas = resultado.poligonos || [];

    marcadorBusqueda.setPopupContent(
      popupCoincidencias(
        evento.geocode.name,
        zonas
      )
    );

    if (zonas.length === 1) {

      await seleccionarPoligono(
        zonas[0].fid,
        marcadorBusqueda,
        evento.geocode.name
      );

    } else {

      limpiarFicha();

      if (
        mapaIndependiente &&
        panelNormativa
      ) {
        panelNormativa.classList.remove('abierto');
      }

    }

  } catch (error) {

    console.error(error);

    marcadorBusqueda.setPopupContent(
      n(
        'p',
        'No fue posible consultar PostGIS. Revisa el backend.'
      )
    );

  }

});



/* ===========================================
   BOTÓN DE BÚSQUEDA PARA CELULARES
   =========================================== */

const estiloBusquedaMovil = document.createElement('style');


estiloBusquedaMovil.textContent = `
  .geonorma-boton-buscar {
    display: none;
  }

  @media (max-width: 700px) {

    .leaflet-control-geocoder {
      max-width: calc(100vw - 110px) !important;
      box-sizing: border-box;
      border-radius: 8px !important;
    }

    .leaflet-control-geocoder-expanded {
      min-width: 0 !important;
    }

    
    .leaflet-control-geocoder-form input {
      width: 105px !important;
      min-width: 0 !important;
      font-size: 12px !important;
      box-sizing: border-box;
    }

    .geonorma-boton-buscar {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: #047857;
      color: white;
      border: none;
      border-radius: 5px;
      padding: 7px 8px;
      font-size: 11px;
      font-weight: bold;
      cursor: pointer;
      white-space: nowrap;
    }
  }
`;

document.head.appendChild(estiloBusquedaMovil);

const formularioBusqueda = document.querySelector(
  '.leaflet-control-geocoder-form'
);

if (formularioBusqueda) {

  // Mantener abierto el buscador en celulares
  const contenedorBuscador = formularioBusqueda.closest(
    '.leaflet-control-geocoder'
  );


if (contenedorBuscador) {

  const mantenerBuscadorAbierto = () => {
    if (window.matchMedia('(max-width: 700px)').matches) {
      if (!contenedorBuscador.classList.contains(
        'leaflet-control-geocoder-expanded'
      )) {
        contenedorBuscador.classList.add(
          'leaflet-control-geocoder-expanded'
        );
      }
    }
  };

  mantenerBuscadorAbierto();

  // Si Leaflet cambia las clases al escribir,
  // recuperamos automáticamente el diseño.
  const observadorBuscador = new MutationObserver(() => {
    mantenerBuscadorAbierto();
  });

  observadorBuscador.observe(contenedorBuscador, {
    attributes: true,
    attributeFilter: ['class']
  });
}


  // Evitar sugerencias guardadas del navegador
  const campoDireccion = formularioBusqueda.querySelector('input');

  if (campoDireccion) {
    campoDireccion.setAttribute('autocomplete', 'off');
  }

  const botonBuscar = document.createElement('button');

  botonBuscar.type = 'button';
  botonBuscar.className = 'geonorma-boton-buscar';
  botonBuscar.textContent = 'Buscar';

  formularioBusqueda.appendChild(botonBuscar);

  L.DomEvent.disableClickPropagation(formularioBusqueda);

 
botonBuscar.addEventListener('click', async () => {
  const campo = formularioBusqueda.querySelector('input');
  const direccion = campo?.value.trim();

  if (!direccion) {
    alert('Escribe una dirección o lugar para buscar.');
    campo?.focus();
    return;
  }

  botonBuscar.disabled = true;
  botonBuscar.textContent = 'Buscando...';

  const controlador = new AbortController();
  const tiempoLimite = setTimeout(() => controlador.abort(), 12000);

  try {
    const url = new URL('https://nominatim.openstreetmap.org/search');

    url.searchParams.set('q', direccion + ', Arequipa, Perú');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('limit', '1');
    url.searchParams.set('countrycodes', 'pe');

    const respuesta = await fetch(url.toString(), {
      signal: controlador.signal,
      headers: { 'Accept-Language': 'es' }
    });

    if (!respuesta.ok) {
      throw new Error('Error HTTP ' + respuesta.status);
    }

    const resultados = await respuesta.json();

    if (!resultados.length) {
      alert('No se encontró esa dirección. Prueba con otro nombre.');
      return;
    }

    const lugar = resultados[0];

    const latlng = L.latLng(
      Number(lugar.lat),
      Number(lugar.lon)
    );

    // Utilizamos el mecanismo existente para consultar PostGIS.
    geocoder.fire('markgeocode', {
      geocode: {
        center: latlng,
        name: lugar.display_name
      }
    });

    campo.blur();

  } catch (error) {
    console.error('Error buscando dirección:', error);

    if (error.name === 'AbortError') {
      alert('La búsqueda tardó demasiado. Inténtalo nuevamente.');
    } else {
      alert('No se pudo realizar la búsqueda. Revisa la conexión.');
    }

  } finally {
    clearTimeout(tiempoLimite);
    botonBuscar.disabled = false;
    botonBuscar.textContent = 'Buscar';
  }
});

}


/* ============================================
   GEONORMA AQP
   EVITAR CONTROLES DUPLICADOS EN MAPA INTEGRADO
   ============================================ */

if (window.parent !== window) {
    // El mapa está dentro de index.html.
    // La página principal ya tiene navegación.
    // Retiramos los controles que ocupan espacio.
    const controles = document.querySelector('.top-controls');

    if (controles) {
        controles.remove();
    }
}






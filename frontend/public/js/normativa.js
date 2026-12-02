// Expande el catálogo sin salir de la sección Normativa.
(() => {
  const boton = document.getElementById('toggle-documentos');
  const adicionales = document.querySelectorAll('[data-documento-extra]');
  if (!boton) return;
  boton.addEventListener('click', () => {
    const expandir = boton.getAttribute('aria-expanded') !== 'true';
    adicionales.forEach(documento => { documento.hidden = !expandir; });
    boton.setAttribute('aria-expanded', String(expandir));
    boton.querySelector('span').textContent = expandir
      ? '📁 Ver menos documentos'
      : `📁 Ver más documentos (${adicionales.length})`;
  });
})();

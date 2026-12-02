// 1. Lógica del Carrusel Automático de Fondo
const slides = document.querySelectorAll('.carousel-slide');
const indicators = document.querySelectorAll('#carousel-indicators button');
let currentSlide = 0;
const slideInterval = 5000;

function showSlide(index) {
  slides.forEach((slide, i) => {
    if (i === index) {
      slide.classList.remove('opacity-0');
      slide.classList.add('opacity-100');
    } else {
      slide.classList.remove('opacity-100');
      slide.classList.add('opacity-0');
    }
  });

  indicators.forEach((indicator, i) => {
    if (i === index) {
      indicator.classList.remove('bg-gray-300', 'w-2.5');
      indicator.classList.add('bg-emerald-600', 'w-6');
    } else {
      indicator.classList.remove('bg-emerald-600', 'w-6');
      indicator.classList.add('bg-gray-300', 'w-2.5');
    }
  });

  currentSlide = index;
}

function nextSlide() {
  const next = (currentSlide + 1) % slides.length;
  showSlide(next);
}

let autoSlide = setInterval(nextSlide, slideInterval);

indicators.forEach((btn, index) => {
  btn.addEventListener('click', () => {
    clearInterval(autoSlide);
    showSlide(index);
    autoSlide = setInterval(nextSlide, slideInterval);
  });
});

// 2. Menú desplegable Mobile
const menuBtn = document.getElementById('menu-btn');
const mobileMenu = document.getElementById('mobile-menu');
const mobileLinks = document.querySelectorAll('.mobile-link');

menuBtn.addEventListener('click', () => {
  const isExpanded = menuBtn.getAttribute('aria-expanded') === 'true';
  menuBtn.setAttribute('aria-expanded', !isExpanded);
  mobileMenu.classList.toggle('hidden');
});

mobileLinks.forEach(link => {
  link.addEventListener('click', () => {
    mobileMenu.classList.add('hidden');
    menuBtn.setAttribute('aria-expanded', 'false');
  });
});

// 3. Detección de Sección Activa (ScrollSpy & Active Links)
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-link');
const mobileNavLinks = document.querySelectorAll('.mobile-link');

function setActiveLink(id) {
  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href === `#${id}`) {
      link.classList.add('text-emerald-700', 'border-emerald-600', 'font-bold');
      link.classList.remove('text-gray-700', 'border-transparent');
    } else {
      link.classList.remove('text-emerald-700', 'border-emerald-600', 'font-bold');
      link.classList.add('text-gray-700', 'border-transparent');
    }
  });

  mobileNavLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href === `#${id}`) {
      link.classList.add('bg-emerald-50', 'text-emerald-700', 'font-bold');
      link.classList.remove('hover:bg-gray-100');
    } else {
      link.classList.remove('bg-emerald-50', 'text-emerald-700', 'font-bold');
      link.classList.add('hover:bg-gray-100');
    }
  });
}

const observerOptions = {
  root: null,
  rootMargin: '-20% 0px -60% 0px',
  threshold: 0
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      setActiveLink(entry.target.id);
    }
  });
}, observerOptions);

sections.forEach(section => observer.observe(section));


// 4. La ficha lateral utiliza la respuesta completa del backend, no un diccionario local.
const mapaFrame = document.getElementById('mapa-frame');
const ficha = document.getElementById('card-zonificacion');
const resumenIds = ['param-densidad','param-altura','param-area-libre','param-lote','param-frente','param-estacionamiento'];
const fichaDetalle = document.createElement('div');
fichaDetalle.id = 'ficha-opciones';
fichaDetalle.className = 'space-y-3 text-xs border-t border-gray-100 pt-3';
ficha.append(fichaDetalle);
const oldButton=ficha.querySelector('.pt-2 button');
if (oldButton) oldButton.parentElement.remove();
function setText(id,value) { document.getElementById(id).textContent = value ?? '—'; }
function resetFicha() {
  setText('zone-code','—');
  setText('zone-title','Selecciona una zona en el mapa');
  setText('zone-use','Haz clic en un polígono o busca una dirección para consultar los datos de PostGIS.');
  for (const id of [...resumenIds,'zone-source']) setText(id,'—');
  fichaDetalle.replaceChildren();
}
function par(label,value) {
  const p = document.createElement('p');
  const strong = document.createElement('strong');
  strong.textContent = label+': ';
  p.append(strong,document.createTextNode(value ?? 'No especificado'));
  return p;
}
function mostrarFicha(datos) {
  const parametros=Array.isArray(datos.parametros)?datos.parametros:[];
  const p=parametros[0]||{};
  setText('zone-code',datos.codigo_zona);
  setText('zone-title',datos.nombre_zona||datos.codigo_zona);
  setText('zone-use',parametros.map(x=>x.uso_principal).filter(Boolean).join(' / ')||'Sin usos registrados');
  setText('param-densidad',p.densidad_neta);
 

const alturaElemento = document.getElementById('param-altura');

if (alturaElemento) {
    alturaElemento.replaceChildren();

    parametros.forEach((opcion) => {
        const lineaAltura = document.createElement('div');

        lineaAltura.textContent =
            `${opcion.uso_principal}: ${opcion.altura_edificacion ?? 'No especificada'}`;

        lineaAltura.style.marginBottom = '5px';

        alturaElemento.appendChild(lineaAltura);
    });
}

  setText('param-area-libre',p.area_libre);
  setText('param-lote',p.lote_minimo);
  setText('param-frente',p.frente_minimo);
  setText('param-estacionamiento',p.estacionamientos);
  setText('zone-source',p.fuente_normativa);
  fichaDetalle.replaceChildren();
  fichaDetalle.append(par('FID',datos.fid));
  if(parametros.length>1) {
    const aviso=document.createElement('p'); aviso.className='font-bold text-amber-700';
    aviso.textContent='Existen varias alternativas normativas. Revisar las condiciones de cada una.';
    fichaDetalle.append(aviso);
  }
  parametros.forEach((z,i)=>{
    const section=document.createElement('section');section.className='rounded-lg border border-gray-200 p-3 bg-gray-50 space-y-1';
    const head=document.createElement('h4');head.className='font-bold text-emerald-800';
    head.textContent=`Alternativa ${i+1}: ${z.uso_principal||'Sin uso definido'}`;
    section.append(head);
    for (const [etiqueta,key] of [
      ['Densidad','densidad_neta'],['Lote mínimo','lote_minimo'],['Frente mínimo','frente_minimo'],
      ['Altura','altura_edificacion'],['Coeficiente','coeficiente_edificacion'],['Área libre','area_libre'],
      ['Retiros','retiros'],['Alineamiento','alineamiento_fachada'],
      ['Estacionamientos','estacionamientos'],['Observaciones','observaciones'],['Fuente','fuente_normativa']
    ]) if(z[key]!==null && z[key]!==undefined && z[key]!=='') section.append(par(etiqueta,z[key]));
    fichaDetalle.append(section);
  });
}
window.addEventListener('message',event=>{
  if(event.source!==mapaFrame.contentWindow || event.origin!==location.origin)return;
  if(event.data?.type==='CLEAR_ZONE'){resetFicha();return;}
  if(event.data?.type==='SELECT_ZONE' && event.data.payload && typeof event.data.payload.codigo_zona==='string'){
    mostrarFicha(event.data.payload);
  }
});
resetFicha();

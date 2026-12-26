const $ = id => document.getElementById(id);
let categorias = [];
let productos = [], categoria = '';

function leer(k) { try { return localStorage.getItem(k); } catch { return null; } }
function guardar(k, v) { try { localStorage.setItem(k, v); } catch {} }
let favs = [];
try { favs = JSON.parse(leer('eko-favs')) || []; } catch {}

function el(tag, texto, clase) {
  const n = document.createElement(tag);
  if (texto !== undefined) n.textContent = texto;
  if (clase) n.className = clase;
  return n;
}
function boton(texto, accion, clase, etiqueta) {
  const b = el('button', texto, clase);
  b.onclick = accion;
  if (etiqueta) b.setAttribute('aria-label', etiqueta);
  return b;
}
const dinero = n => '$' + Number(n).toFixed(2);

function pintarCategorias() {
  const lista = [['', 'Todo'], ...categorias.map(c => [c.nombre, c.nombre])];
  if (favs.length) lista.push(['favoritos', 'Favoritos']);
  // Solo se muestran las categorías que tienen productos visibles
  $('categorias').replaceChildren(...lista
    .filter(([id]) => !id || productos.some(p => enCategoria(p, id)))
    .map(([id, nombre]) => boton(nombre, () => { categoria = id; pintar(); }, id === categoria ? 'activa' : '')));
}
function enCategoria(p, c) {
  return !c || (c === 'favoritos' ? favs.includes(p.id) : p.categoria === c);
}

function pintar() {
  const q = $('buscar').value.toLowerCase(), orden = $('orden').value;
  const lista = productos.filter(p => enCategoria(p, categoria) && (p.nombre + ' ' + p.descripcion).toLowerCase().includes(q));
  if (orden === 'menor') lista.sort((a, b) => a.precio - b.precio);
  if (orden === 'mayor') lista.sort((a, b) => b.precio - a.precio);
  if (orden === 'nombre') lista.sort((a, b) => a.nombre.localeCompare(b.nombre));
  $('estado').textContent = lista.length ? '' : 'No hay productos para mostrar.';
  $('grid').replaceChildren(...lista.map(p => {
    const card = el('article'), img = el('img'), pie = el('div', undefined, 'pie');
    img.src = p.imagen || 'img/logo.svg';
    img.alt = p.nombre;
    img.loading = 'lazy';
    img.title = p.descripcion;
    const fav = boton(favs.includes(p.id) ? '♥' : '♡', () => {
      favs = favs.includes(p.id) ? favs.filter(i => i !== p.id) : [...favs, p.id];
      guardar('eko-favs', JSON.stringify(favs));
      pintar();
    }, favs.includes(p.id) ? 'fav on' : 'fav', 'Favorito');
    pie.append(el('span', dinero(p.precio)));
    card.tabIndex = 0;
    card.onclick = e => { if (!e.target.closest('button')) abrirFicha(p); };
    card.onkeydown = e => { if (e.key === 'Enter' && e.target === card) abrirFicha(p); };
    card.append(img, fav, el('h3', p.nombre), pie);
    return card;
  }));
  pintarCategorias();
}

function abrirFicha(p) {
  const fotos = [p.imagen, ...(p.fotos || [])].filter(Boolean);
  if (!fotos.length) fotos.push('img/logo.svg');
  const ver = url => {
    $('f-img').src = url;
    [...$('f-minis').children].forEach(b => b.classList.toggle('activa', b.dataset.url === url));
  };
  $('f-minis').replaceChildren(...(fotos.length > 1 ? fotos : []).map((url, i) => {
    const b = boton('', () => ver(url), '', 'Foto ' + (i + 1)), img = el('img');
    img.src = url;
    img.alt = '';
    b.dataset.url = url;
    b.append(img);
    return b;
  }));
  ver(fotos[0]);
  $('f-img').alt = p.nombre;
  $('f-nombre').textContent = p.nombre;
  $('f-cat').textContent = p.categoria;
  $('f-precio').textContent = dinero(p.precio);
  $('f-desc').textContent = p.descripcion || 'Escríbenos para más información.';
  $('f-wa').href = 'https://wa.me/5354830898?text=' + encodeURIComponent(`Hola EKO, me interesa: ${p.nombre} (${dinero(p.precio)})`);
  $('ficha').showModal();
}
$('cerrar-ficha').onclick = () => $('ficha').close();
$('ficha').onclick = e => { if (e.target === $('ficha')) $('ficha').close(); };
$('buscar').oninput = pintar;
$('orden').onchange = pintar;
$('inicio').onclick = () => { categoria = ''; $('buscar').value = ''; pintar(); scrollTo(0, 0); };
document.documentElement.classList.toggle('claro', leer('eko-tema') === 'claro');
$('tema').onclick = () => guardar('eko-tema', document.documentElement.classList.toggle('claro') ? 'claro' : 'oscuro');

Promise.all([
  db.from('productos').select('*').eq('visible', true).order('id'),
  db.from('categorias').select('*').order('nombre')
]).then(([p, c]) => {
  if (p.error || c.error) return $('estado').textContent = 'No se pudieron cargar los productos. Recarga la página.';
  productos = p.data;
  categorias = c.data;
  pintar();
});

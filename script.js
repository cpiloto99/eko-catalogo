const $ = id => document.getElementById(id);
const CATS = { 'linea-blanca': 'Línea Blanca', cocinas: 'Cocinas', bombas: 'Bombas de Agua', electronica: 'Electrónica', hogar: 'Hogar', deportes: 'Deportes', utensilios: 'Utensilios' };
let productos = [], categoria = '';
const carrito = new Map();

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
  const lista = [['', 'Todo'], ...Object.entries(CATS)];
  if (favs.length) lista.push(['favoritos', 'Favoritos']);
  $('categorias').replaceChildren(...lista.map(([id, nombre]) => {
    const n = productos.filter(p => enCategoria(p, id)).length;
    const b = boton(nombre, () => { categoria = id; pintar(); }, id === categoria ? 'activa' : '');
    b.append(el('span', n));
    return b;
  }));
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
    pie.append(el('span', dinero(p.precio)), boton('🛒', () => sumar(p, 1), 'azul', 'Añadir al carrito'));
    card.append(img, fav, el('h3', p.nombre), pie);
    return card;
  }));
  pintarCategorias();
}

function sumar(p, n) {
  const cant = (carrito.get(p) || 0) + n;
  cant > 0 ? carrito.set(p, cant) : carrito.delete(p);
  pintarCarrito();
}
function pintarCarrito() {
  let total = 0, unidades = 0;
  $('items').replaceChildren(...[...carrito].map(([p, n]) => {
    total += p.precio * n;
    unidades += n;
    const fila = el('div', undefined, 'fila');
    fila.append(el('span', `${p.nombre} (${dinero(p.precio)})`), boton('−', () => sumar(p, -1)), el('b', n), boton('+', () => sumar(p, 1)));
    return fila;
  }));
  $('total').textContent = unidades ? 'Total: ' + dinero(total) : 'El carrito está vacío.';
  $('cuenta').textContent = unidades;
  $('cuenta').hidden = !unidades;
  $('enviar').hidden = !unidades;
}

$('enviar').onclick = () => {
  if (!WHATSAPP) return alert('La tienda todavía no tiene un número de WhatsApp configurado.');
  let total = 0;
  const lineas = [...carrito].map(([p, n]) => { total += p.precio * n; return `• ${n} x ${p.nombre}: ${dinero(p.precio * n)}`; });
  const texto = `Hola EKO, quiero pedir:\n${lineas.join('\n')}\nTotal: ${dinero(total)}`;
  location.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
};
$('buscar').oninput = pintar;
$('orden').onchange = pintar;
$('inicio').onclick = () => { categoria = ''; $('buscar').value = ''; pintar(); scrollTo(0, 0); };
$('ver-carrito').onclick = () => $('carrito').showModal();
document.querySelector('.cerrar').onclick = () => $('carrito').close();
document.documentElement.classList.toggle('claro', leer('eko-tema') === 'claro');
$('tema').onclick = () => guardar('eko-tema', document.documentElement.classList.toggle('claro') ? 'claro' : 'oscuro');
pintarCarrito();

db.from('productos').select('*').eq('visible', true).order('id').then(({ data, error }) => {
  if (error) return $('estado').textContent = 'No se pudieron cargar los productos. Recarga la página.';
  productos = data;
  pintar();
});

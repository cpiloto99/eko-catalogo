const $ = id => document.getElementById(id);
let productos = [], actual = null, reloj;

function aviso(t) {
  $('msg').textContent = t;
  clearTimeout(reloj);
  reloj = setTimeout(() => $('msg').textContent = '', 5000);
}

async function iniciar() {
  const { data: { session } } = await db.auth.getSession();
  $('panel').hidden = true;
  $('login').hidden = !!session;
  if (!session) return;
  const { data, error } = await db.from('admins').select('user_id');
  if (error || !data.length) {
    await db.auth.signOut();
    $('login').hidden = false;
    return aviso('No se pudo confirmar tu permiso de administrador.');
  }
  $('panel').hidden = false;
  await cargarCategorias();
  cargar();
}

let categorias = [];

async function cargarCategorias() {
  const { data, error } = await db.from('categorias').select('*').order('nombre');
  if (error) return aviso('No se pudieron cargar las categorías: ' + error.message);
  categorias = data;
  for (const [id, vacio] of [['categoria', 'Elige una categoría'], ['filtro', 'Todas las categorías']]) {
    const antes = $(id).value;
    $(id).replaceChildren(new Option(vacio, ''), ...data.map(c => new Option(c.nombre, c.nombre)));
    $(id).value = data.some(c => c.nombre === antes) ? antes : '';
  }
  $('lista-cats').replaceChildren(...data.map(c => {
    const fila = nodo('div');
    fila.append(nodo('span', c.nombre),
      boton('Renombrar', () => renombrar(c)),
      boton('Borrar', () => borrarCategoria(c), 'danger'));
    return fila;
  }));
}

async function cambioCategorias(error) {
  $('error-cat').textContent = !error ? ''
    : error.code === '23505' ? 'Ya existe una categoría con ese nombre.'
    : error.code === '23503' ? 'Tiene productos. Cámbialos de categoría antes de borrarla.'
    : error.message;
  await cargarCategorias();
  cargar();
}

async function renombrar(c) {
  const nombre = (prompt('Nuevo nombre', c.nombre) || '').trim();
  if (!nombre || nombre === c.nombre) return;
  const { error } = await db.from('categorias').update({ nombre }).eq('id', c.id);
  cambioCategorias(error);
}

async function borrarCategoria(c) {
  if (!confirm(`¿Borrar la categoría "${c.nombre}"?`)) return;
  const { error } = await db.from('categorias').delete().eq('id', c.id);
  cambioCategorias(error);
}

async function cargar() {
  const { data, error } = await db.from('productos').select('*').order('id', { ascending: false });
  if (error) return aviso('No se pudo cargar: ' + error.message);
  productos = data;
  pintar();
}

function nodo(etiqueta, texto, clase) {
  const n = document.createElement(etiqueta);
  if (texto !== undefined) n.textContent = texto;
  if (clase) n.className = clase;
  return n;
}

function boton(texto, accion, clase) {
  const b = nodo('button', texto, clase);
  b.onclick = accion;
  return b;
}

function pintar() {
  const q = $('buscar').value.toLowerCase(), cat = $('filtro').value;
  $('total').textContent = productos.length;
  $('visibles').textContent = productos.filter(p => p.visible).length;
  $('ocultos').textContent = productos.filter(p => !p.visible).length;
  const filas = productos.filter(p => p.nombre.toLowerCase().includes(q) && (!cat || p.categoria === cat)).map(p => {
    const tr = nodo('tr'), foto = nodo('td'), img = nodo('img'), estado = nodo('td'), acciones = nodo('td');
    img.src = p.imagen || 'img/logo.svg';
    img.alt = '';
    foto.append(img);
    estado.append(nodo('span', p.visible ? 'Visible' : 'Oculto', p.visible ? 'pill on' : 'pill'));
    acciones.append(
      boton('Editar', () => abrir(p)),
      boton(p.visible ? 'Ocultar' : 'Mostrar', () => alternar(p)),
      boton('Borrar', () => borrar(p), 'danger'));
    tr.append(foto, nodo('td', p.nombre), nodo('td', p.categoria),
      nodo('td', '$' + Number(p.precio).toFixed(2)), estado, acciones);
    return tr;
  });
  if (!filas.length) {
    const tr = nodo('tr'), td = nodo('td', productos.length ? 'Sin resultados.' : 'Todavía no hay productos.');
    td.colSpan = 6;
    tr.append(td);
    filas.push(tr);
  }
  $('lista').replaceChildren(...filas);
}

let extras = [];

function pintarExtras() {
  $('extras').replaceChildren(...extras.map(url => {
    const d = nodo('div'), img = nodo('img'), quitar = boton('Quitar', () => {
      extras = extras.filter(u => u !== url);
      pintarExtras();
    }, 'danger');
    img.src = url;
    img.alt = '';
    quitar.type = 'button';
    d.append(img, quitar);
    return d;
  }));
}

function abrir(p) {
  extras = [...(p?.fotos || [])];
  pintarExtras();
  actual = p || null;
  $('form').reset();
  $('error').textContent = '';
  $('titulo').textContent = p ? 'Editar producto' : 'Nuevo producto';
  if (p) {
    for (const c of ['nombre', 'precio', 'categoria', 'descripcion']) $(c).value = p[c];
    $('visible').checked = p.visible;
  }
  $('modal').showModal();
}

async function alternar(p) {
  const { error } = await db.from('productos').update({ visible: !p.visible }).eq('id', p.id);
  if (error) return aviso('No se pudo cambiar: ' + error.message);
  cargar();
}

async function borrar(p) {
  if (!confirm(`¿Borrar "${p.nombre}"? No se puede deshacer.`)) return;
  const { error } = await db.from('productos').delete().eq('id', p.id);
  aviso(error ? 'No se pudo borrar: ' + error.message : 'Producto borrado.');
  cargar();
}

// Reduce la foto a 800 px como máximo para que cargue rápido
async function reducir(archivo) {
  const img = await createImageBitmap(archivo);
  const k = Math.min(1, 800 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = img.width * k;
  c.height = img.height * k;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise(ok => c.toBlob(ok, 'image/webp', 0.8));
}

// Guarda la foto en el almacenamiento de Supabase
async function subirFoto(archivo, prefijo) {
  const blob = await reducir(archivo);
  const ruta = `${prefijo}-${crypto.randomUUID()}.${blob.type.split('/')[1]}`;
  const { error } = await db.storage.from('productos').upload(ruta, blob, { contentType: blob.type });
  if (error) throw error;
  return db.storage.from('productos').getPublicUrl(ruta).data.publicUrl;
}

// Borra la clave de GitHub que guardaba la versión anterior
localStorage.removeItem('eko-github');

$('form').onsubmit = async e => {
  e.preventDefault();
  $('guardar').disabled = true;
  $('error').textContent = 'Guardando...';
  try {
    const p = {
      nombre: $('nombre').value.trim(), precio: Number($('precio').value),
      categoria: $('categoria').value, descripcion: $('descripcion').value.trim(),
      visible: $('visible').checked
    };
    const archivo = $('foto').files[0];
    if (archivo) {
      p.imagen = await subirFoto(archivo, 'producto');
    }
    const nuevas = [];
    for (const f of $('mas-fotos').files) nuevas.push(await subirFoto(f, 'producto'));
    p.fotos = [...extras, ...nuevas];
    const t = db.from('productos');
    const { error } = actual ? await t.update(p).eq('id', actual.id) : await t.insert(p);
    if (error) throw error;
    aviso('Producto guardado.');
    $('modal').close();
    cargar();
  } catch (err) {
    $('error').textContent = 'No se pudo guardar: ' + err.message;
  } finally {
    $('guardar').disabled = false;
  }
};

$('form-logo').onsubmit = async e => {
  e.preventDefault();
  $('error-logo').textContent = 'Subiendo logo...';
  try {
    const url = await subirFoto($('logo').files[0], 'logo');
    const { data, error } = await db.from('ajustes').update({ logo: url }).eq('id', 1).select();
    if (error || !data.length) throw error || new Error('sin permiso');
    document.querySelectorAll('.logo-img').forEach(i => i.src = url);
    $('error-logo').textContent = '';
    $('form-logo').reset();
    aviso('Logo cambiado.');
  } catch (err) {
    $('error-logo').textContent = 'No se pudo cambiar el logo: ' + err.message;
  }
};

$('login').onsubmit = async e => {
  e.preventDefault();
  const { error } = await db.auth.signInWithPassword({ email: $('email').value.trim().includes('@') ? $('email').value.trim() : $('email').value.trim() + '@floric.com.cn', password: $('clave').value });
  if (error) return aviso('No se pudo entrar: ' + error.message);
  aviso('');
  iniciar();
};
$('salir').onclick = async () => { await db.auth.signOut(); aviso(''); iniciar(); };
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('activa', x === b));
  for (const s of ['productos', 'categorias', 'ajustes']) $('sec-' + s).hidden = s !== b.dataset.sec;
  $('error-cat').textContent = $('error-logo').textContent = '';
});
$('form-cat').onsubmit = async e => {
  e.preventDefault();
  const nombre = $('cat-nombre').value.trim();
  if (!nombre) return;
  const { error } = await db.from('categorias').insert({ nombre });
  if (!error) $('form-cat').reset();
  cambioCategorias(error);
};
$('nuevo').onclick = () => abrir();
document.querySelectorAll('.cerrar').forEach(b => b.onclick = () => b.closest('dialog').close());
$('buscar').oninput = pintar;
$('filtro').onchange = pintar;
iniciar();

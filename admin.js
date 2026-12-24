const $ = id => document.getElementById(id);
let productos = [], actual = null;
const aviso = t => $('msg').textContent = t;

async function iniciar() {
  const { data: { session } } = await db.auth.getSession();
  $('login').hidden = !!session;
  $('salir').hidden = !session;
  $('panel').hidden = true;
  if (!session) return;
  const { data } = await db.from('admins').select('user_id');
  if (!data || !data.length) return aviso('Esta cuenta no tiene permiso de administrador.');
  $('panel').hidden = false;
  cargar();
}

async function cargar() {
  const { data, error } = await db.from('productos').select('*').order('id');
  if (error) return aviso('No se pudo cargar: ' + error.message);
  productos = data;
  pintar();
}

function boton(texto, accion) {
  const b = document.createElement('button');
  b.textContent = texto;
  b.onclick = accion;
  return b;
}

function pintar() {
  const q = $('buscar').value.toLowerCase();
  $('lista').replaceChildren(...productos.filter(p => p.nombre.toLowerCase().includes(q)).map(p => {
    const li = document.createElement('li');
    const img = document.createElement('img');
    img.src = p.imagen || 'img/logo.svg';
    img.alt = '';
    const s = document.createElement('span');
    s.textContent = `${p.nombre}, $${p.precio}${p.visible ? '' : ' (oculto)'}`;
    li.append(img, s, boton('Editar', () => editar(p)), boton('Borrar', () => borrar(p)));
    return li;
  }));
}

function limpiar() {
  actual = null;
  $('form').reset();
}

function editar(p) {
  actual = p;
  $('form').reset();
  for (const c of ['nombre', 'precio', 'categoria', 'descripcion']) $(c).value = p[c];
  $('visible').checked = p.visible;
  aviso('Editando: ' + p.nombre);
  scrollTo(0, 0);
}

async function borrar(p) {
  if (!confirm(`¿Borrar "${p.nombre}"?`)) return;
  const { error } = await db.from('productos').delete().eq('id', p.id);
  aviso(error ? 'No se pudo borrar: ' + error.message : 'Producto borrado.');
  if (actual && actual.id === p.id) limpiar();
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

// Guarda la foto en la carpeta img/ del repositorio de GitHub
async function subirFoto(archivo, prefijo) {
  const token = $('token').value.trim();
  if (!token) throw new Error('falta la clave de GitHub');
  if (!location.hostname.endsWith('.github.io')) throw new Error('las fotos solo se pueden subir desde el panel publicado en GitHub Pages');
  const dueno = location.hostname.split('.')[0];
  const repo = location.pathname.split('/')[1];
  const blob = await reducir(archivo);
  const ruta = `img/${prefijo}-${Date.now()}.${blob.type.split('/')[1]}`;
  const base64 = await new Promise((ok, mal) => {
    const r = new FileReader();
    r.onload = () => ok(r.result.split(',')[1]);
    r.onerror = mal;
    r.readAsDataURL(blob);
  });
  const res = await fetch(`https://api.github.com/repos/${dueno}/${repo}/contents/${ruta}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
    body: JSON.stringify({ message: 'Foto añadida desde el panel', content: base64 })
  });
  if (!res.ok) throw new Error('GitHub respondió ' + res.status + '. Revisa la clave y sus permisos.');
  localStorage.setItem('eko-github', token);
  return ruta;
}

$('token').value = localStorage.getItem('eko-github') || '';
$('salir').addEventListener('click', () => { localStorage.removeItem('eko-github'); $('token').value = ''; });

$('form').onsubmit = async e => {
  e.preventDefault();
  $('guardar').disabled = true;
  aviso('Guardando...');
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
    const t = db.from('productos');
    const { error } = actual ? await t.update(p).eq('id', actual.id) : await t.insert(p);
    if (error) throw error;
    aviso('Producto guardado.');
    limpiar();
    cargar();
  } catch (err) {
    aviso('No se pudo guardar: ' + err.message);
  } finally {
    $('guardar').disabled = false;
  }
};

$('form-logo').onsubmit = async e => {
  e.preventDefault();
  aviso('Subiendo logo...');
  try {
    const url = await subirFoto($('logo').files[0], 'logo');
    const { data, error } = await db.from('ajustes').update({ logo: url }).eq('id', 1).select();
    if (error || !data.length) throw error || new Error('sin permiso');
    document.querySelector('#form-logo img').src = url;
    $('form-logo').reset();
    aviso('Logo cambiado.');
  } catch (err) {
    aviso('No se pudo cambiar el logo: ' + err.message);
  }
};

$('login').onsubmit = async e => {
  e.preventDefault();
  const { error } = await db.auth.signInWithPassword({ email: $('email').value, password: $('clave').value });
  if (error) return aviso('No se pudo entrar: ' + error.message);
  aviso('');
  iniciar();
};
$('salir').onclick = async () => { await db.auth.signOut(); aviso(''); iniciar(); };
$('cancelar').onclick = () => { limpiar(); aviso(''); };
$('buscar').oninput = pintar;
iniciar();

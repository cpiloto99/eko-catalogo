(function() {
    'use strict';

    function esc(t) {
        return String(t).replace(/[&<>"']/g, function(c) { return '&#' + c.charCodeAt(0) + ';'; });
    }

    // ========================================
    // BASE DE DATOS DE PRODUCTOS
    // ========================================
    let productos = [];
    // ========================================
    // ESTADO
    // ========================================
    let carrito = [];

    // ========================================
    // SVGs para iconos dinámicos
    // ========================================
    const iconos = {
        cartPlus: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path><line x1="12" y1="8" x2="12" y2="14"></line><line x1="9" y1="11" x2="15" y2="11"></line></svg>',
        check: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>',
        trash: '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>'
    };

    // ========================================
    // RENDERIZAR PRODUCTOS
    // ========================================
    function renderizarProductos(listaProductos) {
        const contenedor = document.getElementById('product-container');
        const noResults = document.getElementById('no-results');
        const resultsCount = document.getElementById('results-count');
        
        contenedor.innerHTML = '';

        if (listaProductos.length === 0) {
            noResults.classList.remove('hidden');
            resultsCount.textContent = '';
            return;
        }

        noResults.classList.add('hidden');
        resultsCount.textContent = listaProductos.length + ' producto' + (listaProductos.length !== 1 ? 's' : '') + ' encontrado' + (listaProductos.length !== 1 ? 's' : '');

        listaProductos.forEach(function(producto) {
            const tarjeta = document.createElement('div');
            tarjeta.className = 'product-card';
            tarjeta.innerHTML = 
                '<div class="product-image-container">' +
                    '<img src="' + esc(producto.imagen) + '" alt="' + esc(producto.nombre) + '" loading="lazy" draggable="false" onerror="this.onerror=null;this.src=\'img/logo.svg\'">' +
                '</div>' +
                '<div class="card-info">' +
                    '<h3>' + esc(producto.nombre) + '</h3>' +
                    '<p class="price">$' + producto.precio + ' USD</p>' +
                    '<p class="description">' + esc(producto.descripcion) + '</p>' +
                    '<button class="add-btn" data-id="' + producto.id + '">' + iconos.cartPlus + ' Añadir</button>' +
                '</div>';
            contenedor.appendChild(tarjeta);
        });

        // Asignar eventos a los botones de añadir
        const botones = contenedor.querySelectorAll('.add-btn');
        botones.forEach(function(btn) {
            btn.addEventListener('click', function() {
                const id = parseInt(this.getAttribute('data-id'));
                agregarAlCarrito(id, this);
            });
        });
    }

    // ========================================
    // AGREGAR AL CARRITO
    // ========================================
    function agregarAlCarrito(idProducto, btnElement) {
        const producto = productos.find(function(p) { return p.id === idProducto; });
        if (!producto) return;

        const itemEnCarrito = carrito.find(function(item) { return item.id === idProducto; });
        
        if (itemEnCarrito) {
            itemEnCarrito.cantidad++;
        } else {
            carrito.push({ id: producto.id, nombre: producto.nombre, precio: producto.precio, imagen: producto.imagen, cantidad: 1 });
        }

        actualizarContadorCarrito();
        
        if (btnElement) {
            const textoOriginal = btnElement.innerHTML;
            btnElement.innerHTML = iconos.check + ' Añadido';
            btnElement.classList.add('added');
            setTimeout(function() {
                btnElement.innerHTML = textoOriginal;
                btnElement.classList.remove('added');
            }, 1200);
        }
    }

    // ========================================
    // ACTUALIZAR CONTADOR
    // ========================================
    function actualizarContadorCarrito() {
        const totalItems = carrito.reduce(function(sum, item) { return sum + item.cantidad; }, 0);
        document.getElementById('cart-count').textContent = totalItems;
    }

    // ========================================
    // ABRIR/CERRAR CARRITO
    // ========================================
    function toggleCartView() {
        const cartView = document.getElementById('cart-view');
        const overlay = document.getElementById('cart-overlay');
        const isOpen = !cartView.classList.contains('hidden');

        if (isOpen) {
            cartView.classList.remove('open');
            overlay.classList.remove('show');
            setTimeout(function() {
                cartView.classList.add('hidden');
                overlay.classList.add('hidden');
            }, 300);
            document.body.style.overflow = '';
        } else {
            cartView.classList.remove('hidden');
            overlay.classList.remove('hidden');
            setTimeout(function() {
                cartView.classList.add('open');
                overlay.classList.add('show');
            }, 10);
            document.body.style.overflow = 'hidden';
            renderizarCarrito();
        }
    }

    // ========================================
    // RENDERIZAR CARRITO
    // ========================================
    function renderizarCarrito() {
        const cartItems = document.getElementById('cart-items');
        const cartTotal = document.getElementById('cart-total-price');

        if (carrito.length === 0) {
            cartItems.innerHTML = '<div class="empty-cart"><svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg><p>Tu carrito está vacío</p></div>';
            cartTotal.textContent = '$0 USD';
            return;
        }

        let total = 0;
        let html = '';
        
        carrito.forEach(function(item) {
            const subtotal = item.precio * item.cantidad;
            total += subtotal;
            html += '<div class="cart-item">' +
                '<img src="' + esc(item.imagen) + '" alt="' + esc(item.nombre) + '" class="cart-item-img" draggable="false" onerror="this.onerror=null;this.src=\'img/logo.svg\'">' +
                '<div class="cart-item-info">' +
                    '<h4>' + esc(item.nombre) + '</h4>' +
                    '<p class="item-price">$' + item.precio + ' USD</p>' +
                    '<div class="cart-item-qty">' +
                        '<button class="qty-btn" data-id="' + item.id + '" data-action="decrease">−</button>' +
                        '<span>' + item.cantidad + '</span>' +
                        '<button class="qty-btn" data-id="' + item.id + '" data-action="increase">+</button>' +
                    '</div>' +
                '</div>' +
                '<button class="remove-btn" data-id="' + item.id + '" aria-label="Eliminar">' + iconos.trash + '</button>' +
            '</div>';
        });

        cartItems.innerHTML = html;
        cartTotal.textContent = '$' + total + ' USD';

        // Asignar eventos a botones del carrito
        const qtyBtns = cartItems.querySelectorAll('.qty-btn');
        qtyBtns.forEach(function(btn) {
            btn.addEventListener('click', function() {
                const id = parseInt(this.getAttribute('data-id'));
                const action = this.getAttribute('data-action');
                cambiarCantidad(id, action === 'increase' ? 1 : -1);
            });
        });

        const removeBtns = cartItems.querySelectorAll('.remove-btn');
        removeBtns.forEach(function(btn) {
            btn.addEventListener('click', function() {
                const id = parseInt(this.getAttribute('data-id'));
                eliminarDelCarrito(id);
            });
        });
    }

    // ========================================
    // CAMBIAR CANTIDAD
    // ========================================
    function cambiarCantidad(id, delta) {
        const item = carrito.find(function(i) { return i.id === id; });
        if (!item) return;

        item.cantidad += delta;
        if (item.cantidad <= 0) {
            carrito = carrito.filter(function(i) { return i.id !== id; });
        }
        actualizarContadorCarrito();
        renderizarCarrito();
    }

    // ========================================
    // ELIMINAR DEL CARRITO
    // ========================================
    function eliminarDelCarrito(id) {
        carrito = carrito.filter(function(i) { return i.id !== id; });
        actualizarContadorCarrito();
        renderizarCarrito();
    }

    // ========================================
    // FILTRAR PRODUCTOS
    // ========================================
    function filtrarProductos() {
        const texto = document.getElementById('search-input').value.toLowerCase().trim();
        const categoria = document.getElementById('category-filter').value;

        const filtrados = productos.filter(function(p) {
            const coincideTexto = p.nombre.toLowerCase().indexOf(texto) !== -1 || p.descripcion.toLowerCase().indexOf(texto) !== -1;
            const coincideCategoria = categoria === 'todos' || p.categoria === categoria;
            return coincideTexto && coincideCategoria;
        });

        renderizarProductos(filtrados);
    }

    // ========================================
    // ENVIAR COTIZACIÓN POR WHATSAPP
    // ========================================
    function enviarCotizacion() {
        if (carrito.length === 0) {
            alert('Tu carrito está vacío. Añade productos primero.');
            return;
        }

        let total = 0;
        let mensaje = '¡Hola EKO!\n\nMe interesa cotizar los siguientes productos:\n\n';

        carrito.forEach(function(item, index) {
            const subtotal = item.precio * item.cantidad;
            total += subtotal;
            mensaje += (index + 1) + '. *' + esc(item.nombre) + '*\n';
            mensaje += '   Cantidad: ' + item.cantidad + ' | Precio unitario: $' + item.precio + ' USD\n';
            mensaje += '   Subtotal: $' + subtotal + ' USD\n\n';
        });

        mensaje += ' *Total estimado: $' + total + ' USD*\n\n';
        mensaje += '¿Podrían confirmarme disponibilidad y forma de pago? ¡Gracias!';

        const numeroWhatsApp = WHATSAPP;
        if (!numeroWhatsApp) {
            alert('La tienda todavía no tiene un número de WhatsApp configurado.');
            return;
        }
        const url = 'https://wa.me/' + numeroWhatsApp + '?text=' + encodeURIComponent(mensaje);
        
        window.open(url, '_blank');
    }

    // ========================================
    // INICIALIZACIÓN
    // ========================================
    document.addEventListener('DOMContentLoaded', async function() {
        const contador = document.getElementById('results-count');
        contador.textContent = 'Cargando productos...';
        const res = await db.from('productos').select('*').eq('visible', true).order('id');
        if (res.error) {
            contador.textContent = 'No se pudieron cargar los productos. Recarga la página.';
            return;
        }
        productos = res.data;
        filtrarProductos();

        
        document.getElementById('search-input').addEventListener('input', filtrarProductos);
        document.getElementById('category-filter').addEventListener('change', filtrarProductos);
    });

    // Exponer funciones necesarias globalmente
    window.toggleCartView = toggleCartView;
    window.enviarCotizacion = enviarCotizacion;

})();
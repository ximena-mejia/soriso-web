<script setup>
import { ref, onMounted } from 'vue'
import { supabase } from '../services/supabase'
const mensajeCarrito = ref('')
const mostrarCarritoMovil = ref(false)
const carrito = ref([])

const mostrarCheckout = ref(false)
const enviandoPedido = ref(false)
const pedidoConfirmado = ref(null)

const cliente = ref({
  nombre: '',
  telefono: '',
  hora_recogida: '',
  metodo_pago: 'Pago en caja',
  notas: ''
})

function abrirCheckout() {
  if (carrito.value.length === 0) return
  mostrarCheckout.value = true
  mostrarCarritoMovil.value = false
}

function cerrarCheckout() {
  mostrarCheckout.value = false
}

function generarCodigoRecoleccion() {
  return Math.random()
    .toString(36)
    .substring(2, 8)
    .toUpperCase()
}

async function ordenarPedido() {
    const codigo = generarCodigoRecoleccion()
  if (!cliente.value.nombre || !cliente.value.hora_recogida) {
    alert('Escribe tu nombre y la hora de recogida.')
    return
  }

  enviandoPedido.value = true

  const { data: pedido, error: errorPedido } = await supabase
    .from('pedidos')
    .insert({
      nombre_cliente: cliente.value.nombre,
      telefono: cliente.value.telefono,
      hora_recogida: cliente.value.hora_recogida,
      metodo_pago: cliente.value.metodo_pago,
      total: totalCarrito(),
      estado: 'Recibido',
      notas: cliente.value.notas,
      codigo_recoleccion: codigo,
    })
    .select()
    .single()

  if (errorPedido) {
    console.log(errorPedido)
    alert('No se pudo crear el pedido.')
    enviandoPedido.value = false
    return
  }

  const detalles = carrito.value.map(item => ({
    pedido_id: pedido.id,
    producto_id: item.producto_id,
    presentacion_id: item.presentacion_id,
    cantidad: item.cantidad,
    precio_unitario: item.precio,
    subtotal: item.precio * item.cantidad
  }))

  const { error: errorDetalles } = await supabase
    .from('pedido_detalles')
    .insert(detalles)

  if (errorDetalles) {
    console.log(errorDetalles)
    alert('El pedido se creó, pero no se guardó el detalle.')
    enviandoPedido.value = false
    return
  }

  pedidoConfirmado.value = pedido
  carrito.value = []
  mostrarCheckout.value = false
  enviandoPedido.value = false

  cliente.value = {
    nombre: '',
    telefono: '',
    hora_recogida: '',
    metodo_pago: 'Pago en caja',
    notas: ''
  }
}

function agregarAlCarrito(producto, presentacion) {
  const itemExistente = carrito.value.find(
    item => item.producto_id === producto.id && item.presentacion_id === presentacion.id
  )

  if (itemExistente) {
    itemExistente.cantidad++
  } else {
    carrito.value.push({
      producto_id: producto.id,
      presentacion_id: presentacion.id,
      nombre: producto.nombre,
      presentacion: presentacion.nombre,
      precio: Number(presentacion.precio),
      cantidad: 1
    })
  }

  mensajeCarrito.value = 'Agregado a la canasta'

  setTimeout(() => {
    mensajeCarrito.value = ''
  }, 1800)
}

function quitarDelCarrito(index) {
  carrito.value.splice(index, 1)
}

function totalCarrito() {
  return carrito.value.reduce((total, item) => {
    return total + (item.precio * item.cantidad)
  }, 0)
}
const categorias = ref([])
const productos = ref([])
const categoriaSeleccionada = ref(null)

onMounted(async () => {
  const { data } = await supabase
    .from('categorias')
    .select('*')
    .order('id', { ascending: true })

  categorias.value = data || []
})

async function verProductos(categoria) {
  categoriaSeleccionada.value = categoria

  const { data, error } = await supabase
    .from('productos')
    .select(`
      *,
      presentaciones (*)
    `)
    .eq('categoria_id', categoria.id)
    .eq('disponible', true)
    .order('orden', { ascending: true })

  if (!error) productos.value = data || []
}
</script>

<template>
  <div class="page">
    <header class="navbar">
      <div class="logo">
        <i class="fa-solid fa-film"></i>
        <span>Soriso</span>
      </div>

      <div class="search">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input type="text" placeholder="Buscar café, frappes, comida..." />
      </div>

      <button class="cart">
        <i class="fa-solid fa-bag-shopping"></i>
      </button>
    </header>

    <section class="hero">
      <div>
       
        <h1 >Pide en Soriso y recoge sin hacer fila</h1>
        <p class="hero-text">Elige tus productos, selecciona hora de recogida y paga en caja.</p>
      </div>
    </section>

    <main class="layout">
      <aside class="sidebar">
        <h3>Categorías</h3>

        <button
          v-for="categoria in categorias"
          :key="categoria.id"
          class="cat-btn"
          :class="{ active: categoriaSeleccionada?.id === categoria.id }"
          @click="verProductos(categoria)"
        >
          {{ categoria.nombre }}
        </button>
      </aside>

      <section class="menu">
        <h2>{{ categoriaSeleccionada ? categoriaSeleccionada.nombre : 'Menú Soriso' }}</h2>
        <p class="muted">Selecciona una categoría para ver productos disponibles.</p>

        <div class="grid">
          <article v-for="producto in productos" :key="producto.id" class="card">
            <div class="info">
              <h3>{{ producto.nombre }}</h3>
              <p>{{ producto.descripcion }}</p>

              <div class="prices">
                <button
                  v-for="presentacion in producto.presentaciones"
                  :key="presentacion.id"
                  @click="agregarAlCarrito(producto, presentacion)"
                >
                  {{ presentacion.nombre }}
                  <strong>${{ presentacion.precio }}</strong>
                </button>
              </div>
            </div>

            <div class="image-box">
              <i class="fa-solid fa-mug-saucer"></i>
            </div>
          </article>
        </div>

        <div v-if="categoriaSeleccionada && productos.length === 0" class="empty">
          No hay productos en esta categoría todavía.
        </div>
      </section>

      <aside class="order-box">
        <h3>Tu pedido</h3>

        <p v-if="carrito.length === 0">Agrega productos para comenzar.</p>

        <div v-else>
          <div class="cart-item" v-for="(item, index) in carrito" :key="index">
            <div>
              <strong>{{ item.nombre }}</strong>
              <small>{{ item.presentacion }} x{{ item.cantidad }}</small>
            </div>

            <div>
              <span>${{ item.precio * item.cantidad }}</span>
              <button class="remove-btn" @click="quitarDelCarrito(index)">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>
          </div>

          <div class="cart-total">
            <span>Total</span>
            <strong>${{ totalCarrito() }}</strong>
          </div>

          <button @click="abrirCheckout">Continuar pedido</button>
        </div>
      </aside>
    </main>

    <div v-if="mensajeCarrito" class="toast">
      <i class="fa-solid fa-circle-check"></i>
      {{ mensajeCarrito }}
    </div>

    <button
      v-if="carrito.length > 0"
      class="mobile-cart-btn"
      @click="mostrarCarritoMovil = true"
    >
      <span>
        <i class="fa-solid fa-bag-shopping"></i>
        Ver canasta
      </span>
      <strong>${{ totalCarrito() }}</strong>
    </button>

      <div
        v-if="mostrarCarritoMovil"
        class="mobile-cart-overlay"
        @click.self="mostrarCarritoMovil = false"
      >
      <div class="mobile-cart-panel">
        <div class="mobile-cart-header">
          <h3>Tu pedido</h3>
          <button @click="mostrarCarritoMovil = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>

        <p v-if="carrito.length === 0">Agrega productos para comenzar.</p>

        <div v-else>
          <div class="cart-item" v-for="(item, index) in carrito" :key="index">
            <div>
              <strong>{{ item.nombre }}</strong>
              <small>{{ item.presentacion }} x{{ item.cantidad }}</small>
            </div>

            <div>
              <span>${{ item.precio * item.cantidad }}</span>
              <button class="remove-btn" @click="quitarDelCarrito(index)">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>
          </div>

          <div class="cart-total">
            <span>Total</span>
            <strong>${{ totalCarrito() }}</strong>
          </div>

         <button @click="abrirCheckout">Continuar pedido</button>
        </div>
      </div>
    </div>



    <div v-if="mostrarCheckout" class="checkout-overlay" @click.self="cerrarCheckout">
        <div class="checkout-modal">
          <div class="checkout-header">
            <h2>Resumen de pedido</h2>
            <button @click="cerrarCheckout">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <div class="checkout-list">
            <div class="checkout-item" v-for="(item, index) in carrito" :key="index">
              <div>
                <strong>{{ item.nombre }}</strong>
                <small>{{ item.presentacion }} x{{ item.cantidad }}</small>
              </div>
              <span>${{ item.precio * item.cantidad }}</span>
            </div>
          </div>

          <div class="checkout-total">
            <span>Total</span>
            <strong>${{ totalCarrito() }}</strong>
          </div>

          <div class="checkout-form">
            <label>
              Nombre para el pedido
              <input v-model="cliente.nombre" type="text" placeholder="Ej. Ximena">
            </label>

            <label>
              Teléfono
              <input v-model="cliente.telefono" type="tel" placeholder="Ej. 55 1234 5678">
            </label>

            <label>
              Hora de recogida
              <input v-model="cliente.hora_recogida" type="time">
            </label>

            <label>
              Método de pago
              <select v-model="cliente.metodo_pago">
                <option>Pago en caja</option>
                <option>Efectivo</option>
                <option>Tarjeta en caja</option>
                <option>Transferencia</option>
              </select>
            </label>

            <label>
              Notas para Soriso
              <textarea v-model="cliente.notas" rows="3" placeholder="Ej. Sin azúcar, sin crema, extra caliente..."></textarea>
            </label>
          </div>

          <button class="place-order-btn" @click="ordenarPedido" :disabled="enviandoPedido">
            {{ enviandoPedido ? 'Enviando pedido...' : 'Ordenar pedido' }}
          </button>
        </div>
      </div>

      <div v-if="pedidoConfirmado" class="success-overlay">
        <div class="success-modal">
          <i class="fa-solid fa-circle-check"></i>
          <h2>Pedido recibido</h2>
          <p>Tu código de recolección es:</p>
            <strong>{{ pedidoConfirmado.codigo_recoleccion }}</strong>
            <p class="pedido-numero">Pedido #{{ pedidoConfirmado.id }}</p>
          <strong>#{{ pedidoConfirmado.id }}</strong>
          <p>Pasa a Soriso a recogerlo a la hora indicada.</p>

          <button @click="pedidoConfirmado = null">Cerrar</button>
        </div>
      </div>
  </div>
</template>

<style>
* {
  box-sizing: border-box;
 font-family: 'Manrope', sans-serif;
}

html, body, #app {
  width: 100%;
  min-height: 100%;
  margin: 0;
}

body {
  background: #f6f6f6;
 font-family: 'Manrope', sans-serif;
  color: #111;
}

.page {
  width: 100%;
  min-height: 100vh;
}

.navbar {
  width: 100%;
  min-height: 72px;
  background: white;
  display: grid;
  grid-template-columns: 180px minmax(220px, 1fr) 60px;
  align-items: center;
  gap: 20px;
  padding: 12px clamp(16px, 4vw, 48px);
  position: sticky;
  top: 0;
  z-index: 10;
  box-shadow: 0 1px 0 rgba(0,0,0,.08);
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: clamp(22px, 2vw, 28px);
  font-weight: 800;
}

.search {
  background: #eeeeee;
  height: 48px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  padding: 0 18px;
  gap: 12px;
}

.search input {
  border: 0;
  outline: 0;
  background: transparent;
  width: 100%;
  font-size: 16px;
}

.cart {
  width: 46px;
  height: 46px;
  border: 0;
  background: #111;
  color: white;
  border-radius: 50%;
  font-size: 18px;
}

.hero {
  width: min(100% - 32px, 1280px);
  margin: 24px auto;
  min-height: 330px;
  color: white;
  display: flex;
  align-items: center;
  padding: clamp(28px, 5vw, 64px);
  background:
    linear-gradient(90deg, rgba(0,0,0,.72), rgba(0,0,0,.25)),
    url('/banner-soriso.png');
  background-size: cover;
  background-position: center;
}

.label {
  display: inline-block;
  background: white;
  color: #111;
  padding: 8px 14px;
  border-radius: 999px;
  font-weight: 700;
  margin-bottom: 18px;
}

.hero h1 {
  max-width: 720px;
  font-size: clamp(34px, 5vw, 64px);
  line-height: .95;
  margin: 0 0 16px;
  color: #fff;
}

.hero-text {
  font-size: clamp(16px, 2vw, 20px);
  max-width: 620px;
  margin: 0;
}

.layout {
  width: min(100% - 32px, 1280px);
  margin: 0 auto 40px;
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr) 300px;
  gap: 24px;
  align-items: start;
}

.sidebar,
.order-box {
  background: white;
  padding: 18px;
  border-radius: 16px;
  position: sticky;
  top: 92px;
}

.cat-btn {
  width: 100%;
  border: 0;
  background: white;
  text-align: left;
  padding: 13px 12px;
  border-radius: 10px;
  font-weight: 700;
  cursor: pointer;
}

.cat-btn:hover,
.cat-btn.active {
  background: #111;
  color: white;
}

.menu h2 {
  font-size: clamp(28px, 3vw, 40px);
  margin: 0;
}

.muted {
  color: #666;
  margin-bottom: 20px;
}

.grid {
  display: grid;
  gap: 18px;
}

.card {
  background: white;
  border-radius: 18px;
  padding: 18px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 150px;
  gap: 18px;
}

.image-box {
  min-height: 140px;
  background: #eee6dd;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 44px;
  color: #4a2d1f;
}

.prices {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.prices button,
.order-box button {
  cursor: pointer;
}

.prices button {
  border: 1px solid #ddd;
  background: white;
  border-radius: 999px;
  padding: 9px 13px;
}

.order-box button {
  width: 100%;
  height: 44px;
  border: 0;
  border-radius: 999px;
  background: #111;
  color: white;
  font-weight: 800;
}

@media (max-width: 1050px) {
  .layout {
    grid-template-columns: 220px minmax(0, 1fr);
  }

  .order-box {
    display: none;
  }
}

@media (max-width: 760px) {
  .navbar {
    grid-template-columns: 1fr 50px;
  }

  .search {
    grid-column: 1 / 3;
    grid-row: 2;
  }

  .layout {
    grid-template-columns: 1fr;
  }

  .sidebar {
    position: static;
    display: flex;
    gap: 10px;
    overflow-x: auto;
  }

  .sidebar h3 {
    display: none;
  }

  .cat-btn {
    width: auto;
    white-space: nowrap;
  }

  .card {
    grid-template-columns: 1fr;
  }

  .image-box {
    min-height: 180px;
  }
}


.cart-item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #eee;
}

.cart-item small {
  display: block;
  color: #666;
  margin-top: 3px;
}

.remove-btn {
  border: 0;
  background: transparent;
  margin-left: 8px;
  cursor: pointer;
}

.cart-total {
  display: flex;
  justify-content: space-between;
  padding: 16px 0;
  font-size: 18px;
}
.toast {
  position: fixed;
  left: 50%;
  bottom: 90px;
  transform: translateX(-50%);
  background: #111;
  color: white;
  padding: 13px 18px;
  border-radius: 999px;
  font-weight: 800;
  z-index: 100;
  box-shadow: 0 10px 30px rgba(0,0,0,.25);
  display: flex;
  align-items: center;
  gap: 8px;
}

.mobile-cart-btn {
  display: none;
}

.checkout-btn {
  width: 100%;
  height: 44px;
  border: 0;
  border-radius: 999px;
  background: #111;
  color: white;
  font-weight: 800;
}

.mobile-cart-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,.45);
  z-index: 200;
  display: flex;
  align-items: flex-end;
}

.mobile-cart-panel {
  background: white;
  width: 100%;
  max-height: 80vh;
  overflow-y: auto;
  border-top-left-radius: 24px;
  border-top-right-radius: 24px;
  padding: 20px;
}

.mobile-cart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.mobile-cart-header button {
  border: 0;
  background: #eee;
  width: 36px;
  height: 36px;
  border-radius: 50%;
}

@media (max-width: 1050px) {
  .mobile-cart-btn {
    display: flex;
    position: fixed;
    left: 16px;
    right: 16px;
    bottom: 16px;
    height: 56px;
    border: 0;
    border-radius: 999px;
    background: #111;
    color: white;
    z-index: 150;
    align-items: center;
    justify-content: space-between;
    padding: 0 20px;
    font-weight: 800;
    box-shadow: 0 12px 30px rgba(0,0,0,.25);
  }

  .mobile-cart-btn span {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .menu {
    padding-bottom: 90px;
  }
}

.checkout-overlay,
.success-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,.45);
  z-index: 300;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
}

.checkout-modal,
.success-modal {
  background: white;
  width: min(100%, 560px);
  max-height: 90vh;
  overflow-y: auto;
  border-radius: 24px;
  padding: 24px;
}

.checkout-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.checkout-header button {
  border: 0;
  background: #eee;
  width: 38px;
  height: 38px;
  border-radius: 50%;
}

.checkout-list {
  margin-top: 12px;
  border-top: 1px solid #eee;
}

.checkout-item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 0;
  border-bottom: 1px solid #eee;
}

.checkout-item small {
  display: block;
  color: #666;
  margin-top: 4px;
}

.checkout-total {
  display: flex;
  justify-content: space-between;
  font-size: 20px;
  padding: 18px 0;
}

.checkout-form {
  display: grid;
  gap: 14px;
}

.checkout-form label {
  font-weight: 800;
  font-size: 14px;
}

.checkout-form input,
.checkout-form select,
.checkout-form textarea {
  width: 100%;
  margin-top: 7px;
  border: 1px solid #ddd;
  border-radius: 12px;
  padding: 13px;
  font-size: 15px;
  outline: none;
}

.place-order-btn {
  width: 100%;
  margin-top: 18px;
  height: 50px;
  border: 0;
  border-radius: 999px;
  background: #111;
  color: white;
  font-weight: 900;
  font-size: 16px;
}

.place-order-btn:disabled {
  opacity: .6;
}

.success-modal {
  text-align: center;
}

.success-modal i {
  font-size: 48px;
  color: #111;
}

.success-modal strong {
  display: block;
  font-size: 36px;
  margin: 10px 0;
}

.success-modal button {
  width: 100%;
  height: 46px;
  border: 0;
  border-radius: 999px;
  background: #111;
  color: white;
  font-weight: 800;
}
.pedido-numero {
  color: #666;
  font-weight: 700;
}
</style>
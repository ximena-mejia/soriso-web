<script setup>
import { ref, onMounted } from 'vue'
import { supabase } from '../services/supabase'

const pedidos = ref([])

async function cargarPedidos() {
  const { data, error } = await supabase
    .from('pedidos')
    .select(`
      *,
      pedido_detalles(
        *,
        productos(nombre),
        presentaciones(nombre)
      )
    `)
    .order('created_at', { ascending: false })

  if (!error) {
    pedidos.value = data || []
  } else {
    console.log(error)
  }
}

onMounted(() => {
  cargarPedidos()
})
</script>

<template>
  <div class="admin">
    <header>
      <h1>Panel Soriso</h1>
      <button @click="cargarPedidos">
        Actualizar
      </button>
    </header>

    <div
      class="pedido"
      v-for="pedido in pedidos"
      :key="pedido.id"
    >
      <div class="top">
        <div>
         <h2>#{{ pedido.id }}</h2>

        <div class="codigo">
        Código: {{ pedido.codigo_recoleccion }}
        </div>

        <p>{{ pedido.nombre_cliente }}</p>
        </div>

        <div class="estado">
          {{ pedido.estado }}
        </div>
      </div>

      <p><strong>Recoger:</strong> {{ pedido.hora_recogida }}</p>

      <p><strong>Pago:</strong> {{ pedido.metodo_pago }}</p>

      <p v-if="pedido.notas">
        <strong>Notas:</strong>
        {{ pedido.notas }}
      </p>

      <hr>

      <div
        v-for="detalle in pedido.pedido_detalles"
        :key="detalle.id"
      >
        {{ detalle.cantidad }} x
        {{ detalle.productos?.nombre }}
        -
        {{ detalle.presentaciones?.nombre }}
      </div>

      <h3>
        Total: ${{ pedido.total }}
      </h3>
    </div>
  </div>
</template>

<style>
body{
  margin:0;
  background:#f3f3f3;
  font-family:Inter,sans-serif;
}

.admin{
  max-width:900px;
  margin:auto;
  padding:30px;
}

header{
  display:flex;
  justify-content:space-between;
  align-items:center;
  margin-bottom:25px;
}

header button{
  border:0;
  background:#111;
  color:white;
  padding:10px 18px;
  border-radius:10px;
  cursor:pointer;
}

.pedido{
  background:white;
  padding:20px;
  border-radius:16px;
  margin-bottom:20px;
  box-shadow:0 5px 18px rgba(0,0,0,.08);
}

.top{
  display:flex;
  justify-content:space-between;
}

.estado{
  background:#111;
  color:white;
  padding:8px 14px;
  border-radius:999px;
  height:fit-content;
}

hr{
  margin:15px 0;
  border:none;
  border-top:1px solid #eee;
}

.codigo {
  display: inline-block;
  background: #f2e8dc;
  color: #3a2418;
  padding: 8px 12px;
  border-radius: 10px;
  font-weight: 900;
  letter-spacing: 1px;
  margin: 6px 0;
}
</style>
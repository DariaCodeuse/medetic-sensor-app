const url = "https://psorwwcqvqfrnbucajdy.supabase.co/rest/v1/sensor_readings"
const key = "sb_publishable_jAhPysi8xkDBzL6JzA84gg_9DJ1tASk"

const sensores = {

  floor: [
    { id: "floor_1", nombre: "Suelo 1" },
    { id: "floor_2", nombre: "Suelo 2" }
  ],

  mid: [
    { id: "mid_1", nombre: "Zona media 1" },
    { id: "mid_2", nombre: "Zona media 2" },
    { id: "mid_3", nombre: "Zona media 3" },
    { id: "mid_4", nombre: "Zona media 4" }
  ],

  ceiling: [
    { id: "ceiling_1", nombre: "Techo 1" },
    { id: "ceiling_2", nombre: "Techo 2" }
  ]

}

// Rangos para las barras de progreso visual
const RANGOS = {
  temp: { min: 10, max: 40 },
  hum:  { min: 0,  max: 100 },
  pres: { min: 980, max: 1050 }
}

// ── Tema ───────────────────────────────────────────────────
const themeToggle = document.getElementById("themeToggle")
const themeIcon   = document.getElementById("themeIcon")
const html        = document.documentElement

function setTheme(dark) {
  html.setAttribute("data-theme", dark ? "dark" : "light")
  themeIcon.textContent = dark ? "☀" : "☾"
  localStorage.setItem("theme", dark ? "dark" : "light")
}

themeToggle.addEventListener("click", () => {
  setTheme(html.getAttribute("data-theme") !== "dark")
})

// Aplicar tema guardado al cargar
setTheme(localStorage.getItem("theme") === "dark")

// ── Zona y sensor ──────────────────────────────────────────
function cambiarZona() {

  const zona = document.getElementById("zona").value
  const sensorSelect = document.getElementById("sensor")

  sensorSelect.innerHTML = ""

  sensores[zona].forEach(sensor => {

    const op = document.createElement("option")

    op.value = sensor.id
    op.textContent = sensor.nombre

    sensorSelect.appendChild(op)

  })

  // seleccionar automáticamente el primero
  sensorSelect.selectedIndex = 0

  cargarDatos()
}

// ── Carga de datos ─────────────────────────────────────────
async function cargarDatos() {
  const sensor = document.getElementById("sensor").value
  const fecha  = document.getElementById("fecha").value

  if (!sensor) return

  let query = `?sensor=eq.${sensor}&order=created_at.desc&limit=48`
  if (fecha) {
    query += `&created_at=gte.${fecha}T00:00:00&created_at=lte.${fecha}T23:59:59`
  }

  try {
    const response = await fetch(url + query, {
      headers: {
        "apikey":        key,
        "Authorization": "Bearer " + key
      }
    })
    const data = await response.json()
    if (!Array.isArray(data) || data.length === 0) {
      limpiarVista()
      return
    }
    renderizarUltimaLectura(data[0])
    renderizarTabla(data)
  } catch (e) {
    console.error("Error al cargar datos:", e)
  }
}

// ── Última lectura ─────────────────────────────────────────
function renderizarUltimaLectura(row) {
  const temp = row.temperature
  const hum  = row.humidity
  const pres = row.pressure

  document.getElementById("temp").textContent = temp.toFixed(1)
  document.getElementById("hum").textContent  = hum.toFixed(1)
  document.getElementById("pres").textContent = pres.toFixed(0)
  document.getElementById("ultimaHora").textContent =
    new Date(row.created_at).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })

  // Barras de progreso
  setBar("barTemp", temp, RANGOS.temp)
  setBar("barHum",  hum,  RANGOS.hum)
  setBar("barPres", pres, RANGOS.pres)
}

function setBar(id, value, rango) {
  const pct = Math.min(100, Math.max(0,
    ((value - rango.min) / (rango.max - rango.min)) * 100
  ))
  document.getElementById(id).style.width = pct.toFixed(1) + "%"
}

// ── Tabla ──────────────────────────────────────────────────
function renderizarTabla(data) {
  const tbody = document.getElementById("tablaDatos")
  document.getElementById("readingCount").textContent = data.length + " registros"

  tbody.innerHTML = data.map(d => `
    <tr>
      <td>${new Date(d.created_at).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}</td>
      <td>${d.temperature.toFixed(1)}</td>
      <td>${d.humidity.toFixed(1)}</td>
      <td>${d.pressure.toFixed(0)}</td>
    </tr>
  `).join("")
}

function limpiarVista() {
  ["temp", "hum", "pres"].forEach(id => {
    document.getElementById(id).textContent = "--"
  })
  document.getElementById("ultimaHora").textContent = "--"
  document.getElementById("tablaDatos").innerHTML = ""
  document.getElementById("readingCount").textContent = "Sin registros"
  ;["barTemp", "barHum", "barPres"].forEach(id => {
    document.getElementById(id).style.width = "0%"
  })
}

// ── Init ───────────────────────────────────────────────────
document.getElementById("sensor").addEventListener("change", cargarDatos)

window.onload = () => {
  // Fecha de hoy por defecto
  const hoy = new Date().toISOString().split("T")[0]
  document.getElementById("fecha").value = hoy
  cambiarZona()
}
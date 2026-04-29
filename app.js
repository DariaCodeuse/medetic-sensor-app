const url = "https://psorwwcqvqfrnbucajdy.supabase.co/rest/v1/sensor_readings"
const key = "sb_publishable_jAhPysi8xkDBzL6JzA84gg_9DJ1tASk"

const nombresAmigables = {
  "TECHO_1":  "Techo 1",
  "TECHO_2":  "Techo 2",
  "TECHO_3":  "Techo 3",
  "EXTERIOR": "Exterior",
  "PARED_O":  "Pared Oeste",
  "PARED_S":  "Pared Sur",
  "PARED_N":  "Pared Norte",
  "PARED_E":  "Pared Este"
};

// Diccionario actualizado según tu configuración de Arduino
const sensoresPorZona = {
  "interior": ["TECHO_1", "TECHO_2", "TECHO_3", "PARED_O", "PARED_S", "PARED_N", "PARED_E"],
  "exterior": ["EXTERIOR"]
};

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

setTheme(localStorage.getItem("theme") === "dark")

// ── Zona y sensor ──────────────────────────────────────────
function cambiarZona() {
  const zona = document.getElementById("zona").value;
  const sensorSelect = document.getElementById("sensor");

  sensorSelect.innerHTML = "";

  sensoresPorZona[zona].forEach(id => {
    const op = document.createElement("option");
    
    op.value = id; 
    
    op.textContent = nombresAmigables[id] || id; 
    
    sensorSelect.appendChild(op);
  });

  sensorSelect.selectedIndex = 0;
  cargarDatos();
}

// ── Carga de datos principales ─────────────────────────────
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
        "apikey": key,
        "Authorization": "Bearer " + key
      }
    })
    const data = await response.json()
    
    if (!Array.isArray(data) || data.length === 0) {
      limpiarVista()
    } else {
      renderizarUltimaLectura(data[0])
      renderizarTabla(data)
    }

    // Cada vez que cargamos datos, aprovechamos para actualizar el panel exterior persistente
    actualizarReferenciaExterior()
    
  } catch (e) {
    console.error("Error al cargar datos:", e)
  }
}

// ── Referencia Exterior Persistente ────────────────────────
async function actualizarReferenciaExterior() {
  const query = `?sensor=eq.EXTERIOR&order=created_at.desc&limit=1`;
  
  try {
    const response = await fetch(url + query, {
      headers: {
        "apikey": key,
        "Authorization": "Bearer " + key
      }
    });
    const data = await response.json();
    
    if (data && data.length > 0) {
      // Usamos .toFixed(2) para mostrar los dos decimales que tienes en Supabase
      document.getElementById("ext-temp").textContent = data[0].temperature.toFixed(2);
      document.getElementById("ext-hum").textContent = data[0].humidity.toFixed(2);
    }
  } catch (e) {
    console.warn("No se pudo obtener la lectura exterior");
  }
}

// ── Renderizado ────────────────────────────────────────────
function renderizarUltimaLectura(row) {
  const temp = row.temperature
  const hum  = row.humidity
  const pres = row.pressure

  document.getElementById("temp").textContent = temp.toFixed(1)
  document.getElementById("hum").textContent  = hum.toFixed(1)
  document.getElementById("pres").textContent = pres.toFixed(0)
  document.getElementById("ultimaHora").textContent =
    new Date(row.created_at).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })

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

// ── Inicialización ─────────────────────────────────────────
document.getElementById("sensor").addEventListener("change", cargarDatos)

window.onload = () => {
  // Establecer fecha de hoy localmente
  const hoy = new Date()
  const offset = hoy.getTimezoneOffset()
  const hoyLocal = new Date(hoy.getTime() - (offset * 60 * 1000)).toISOString().split("T")[0]
  
  document.getElementById("fecha").value = hoyLocal
  
  // Poblar selectores e iniciar carga
  cambiarZona()
}

function obtenerIconoClima(humedad) {
  const hora = new Date().getHours();
  const esDeNoche = hora < 6 || hora > 18;

  if (humedad > 85) return "⛈️"; // Tormenta/Lluvia fuerte
  if (humedad > 75) return "🌧️"; // Lluvia moderada
  if (humedad > 60) return "☁️"; // Nublado
  
  // Despejado
  return esDeNoche ? "🌙" : "☀️";
}

// ── Icono de clima  ─────────────────────────────────────────

async function actualizarReferenciaExterior() {
  const query = `?sensor=eq.EXTERIOR&order=created_at.desc&limit=1`;
  
  try {
    const response = await fetch(url + query, {
      headers: {
        "apikey": key,
        "Authorization": "Bearer " + key
      }
    });
    const data = await response.json();
    
    if (data && data.length > 0) {
      const lectura = data[0];
      const temp = lectura.temperature;
      const hum = lectura.humidity;

      document.getElementById("ext-temp").textContent = temp.toFixed(2);
      document.getElementById("ext-hum").textContent = hum.toFixed(2);
      
      // Actualizar el icono dinámico
      document.getElementById("ext-icon").textContent = obtenerIconoClima(hum);
    }
  } catch (e) {
    console.warn("No se pudo obtener la lectura exterior");
  }
}
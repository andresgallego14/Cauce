const FUENTES_CON_MEDIDOR = [
  "riego",
  "cruda",
  "fertirriego",
  "escorrentia",
  "agua_potable_60",
  "agua_potable_370",
];
const BOCATOMAS_POR_HORAS = ["Bocatoma grande", "Bocatoma Sumergible"];

const formulario = document.getElementById("formulario-registro");
const mensaje = document.getElementById("mensaje-registro");
const campoFuente = document.getElementById("campo-fuente");
const campoValor = document.getElementById("campo-valor");
const campoFecha = document.getElementById("campo-fecha");
const campoUsuario = document.getElementById("campo-usuario");
const campoNotas = document.getElementById("campo-notas");
const campoHora = document.getElementById("campo-hora");
const etiquetaValor = document.getElementById("etiqueta-valor");
const ayudaValor = document.getElementById("ayuda-valor");
const etiquetaHora = document.getElementById("etiqueta-hora");
const ayudaHora = document.getElementById("ayuda-hora");
const cajaConsumo = document.getElementById("caja-consumo");
const bloqueValor = document.getElementById("bloque-valor");
const bloqueHora = document.getElementById("bloque-hora");
const bloqueFecha = document.getElementById("bloque-fecha");
const bloqueNotas = document.getElementById("bloque-notas");
const botonEnviar = document.getElementById("boton-enviar");

let lecturaAnterior = null;
let bombeoPrendido = null;

function dosDigitos(numero) {
  return String(numero).padStart(2, "0");
}

function fechaDeHoy() {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${dosDigitos(hoy.getMonth() + 1)}-${dosDigitos(hoy.getDate())}`;
}

function horaDeAhora() {
  const ahora = new Date();
  return `${fechaDeHoy()}T${dosDigitos(ahora.getHours())}:${dosDigitos(ahora.getMinutes())}`;
}

function llenarFuentes() {
  for (const fuente of FUENTES) {
    campoFuente.add(new Option(etiquetaFuente(fuente), fuente));
  }
  for (const bocatoma of BOCATOMAS_POR_HORAS) {
    campoFuente.add(new Option(bocatoma, bocatoma));
  }
}

async function llenarUsuarios() {
  try {
    const usuarios = await API.usuarios();
    campoUsuario.add(new Option("Elige quién registra", ""));
    for (const usuario of usuarios) {
      campoUsuario.add(new Option(usuario, usuario));
    }
  } catch (error) {
    mostrarError(mensaje, error.message);
  }
}

function tieneMedidor(fuente) {
  return FUENTES_CON_MEDIDOR.includes(fuente);
}

function esBombeo(fuente) {
  return BOCATOMAS_POR_HORAS.includes(fuente);
}

function mostrarSoloSi(bloque, campo, visible) {
  bloque.hidden = !visible;
  campo.disabled = !visible;
}

function actualizarUnidad() {
  const fuente = campoFuente.value;
  if (tieneMedidor(fuente)) {
    etiquetaValor.textContent = "Lectura del medidor (m³)";
    ayudaValor.textContent = "Escribe el número que marca el medidor. Cauce calcula el consumo.";
  } else if (fuente === "lluvia") {
    etiquetaValor.textContent = "Valor (mm)";
    ayudaValor.textContent = "Milímetros del pluviómetro. Los primeros milímetros de cada lluvia no llegan al reservorio.";
  } else {
    etiquetaValor.textContent = "Valor (m³)";
    ayudaValor.textContent = "";
  }
}

async function mostrarLluviaUtil() {
  const texto = campoValor.value;
  if (texto === "") {
    cajaConsumo.textContent = "Escribe los mm del pluviómetro para ver cuánto llega al reservorio.";
    return;
  }
  try {
    const lluvia = await API.lluviaEnM3(Number(texto));
    if (campoValor.value !== texto) return;
    cajaConsumo.textContent =
      `${lluvia.mm_medidos} mm medidos − ${lluvia.perdida_mm} mm de pérdida = ` +
      `${lluvia.mm_utiles} mm útiles → ≈ ${formatearM3(lluvia.m3)} al reservorio`;
  } catch (error) {
    mostrarError(mensaje, error.message);
  }
}


const MS_POR_DIA = 24 * 60 * 60 * 1000;

function diasDesdeLaLecturaAnterior() {
  const dias = Math.round(
    (Date.parse(campoFecha.value) - Date.parse(lecturaAnterior.fecha)) / MS_POR_DIA,
  );
  return Math.max(1, dias);
}


function mostrarConsumo() {
  const fuente = campoFuente.value;
  cajaConsumo.hidden = !tieneMedidor(fuente) && fuente !== "lluvia";
  cajaConsumo.classList.remove("alerta-consumo");
  if (cajaConsumo.hidden) return;
  if (fuente === "lluvia") {
    mostrarLluviaUtil();
    return;
  }

  if (lecturaAnterior === null) {
    cajaConsumo.textContent = "Primera lectura de este medidor: quedará como base, con consumo 0.";
    return;
  }
  const anterior = `Lectura anterior: ${lecturaAnterior.lectura} (${formatearFecha(lecturaAnterior.fecha)})`;
  if (campoValor.value === "") {
    cajaConsumo.textContent = anterior;
    return;
  }
  const consumo = Number(campoValor.value) - lecturaAnterior.lectura;
  const dias = diasDesdeLaLecturaAnterior();
  const tope = lecturaAnterior.caudal_maximo_m3_h * 24 * dias;
  let texto = `${anterior} → Consumo calculado: ${formatearM3(consumo)}`;
  if (consumo > tope) {
    const cuantosDias = dias === 1 ? "1 día" : `${dias} días`;
    texto +=
      `. ⚠️ Es imposible para este medidor: como máximo ${formatearM3(tope)} en ${cuantosDias}.` +
      " Revisa el número y el punto decimal.";
  }
  cajaConsumo.textContent = texto;
  cajaConsumo.classList.toggle("alerta-consumo", consumo < 0 || consumo > tope);
}
async function cargarLecturaAnterior() {
  lecturaAnterior = null;
  if (tieneMedidor(campoFuente.value)) {
    try {
      lecturaAnterior = await API.lecturaAnterior(campoFuente.value);
    } catch (error) {
      mostrarError(mensaje, error.message);
    }
  }
  mostrarConsumo();
}

async function cargarBombeoPrendido() {
  bombeoPrendido = null;
  try {
    const bombeos = await API.bombeosEnCurso();
    bombeoPrendido = bombeos.find((bombeo) => bombeo.bocatoma === campoFuente.value) ?? null;
  } catch (error) {
    mostrarError(mensaje, error.message);
  }
}

function prepararFormularioDeBombeo() {
  campoHora.value = horaDeAhora();
  campoHora.max = horaDeAhora();
  if (bombeoPrendido === null) {
    etiquetaHora.textContent = "Hora en que se prendió";
    ayudaHora.textContent = "Cuando la apaguen, vuelve aquí y registra la hora en que se apagó.";
    botonEnviar.textContent = "Prender";
    return;
  }
  etiquetaHora.textContent = "Hora en que se apagó";
  ayudaHora.textContent = `Prendida desde ${formatearFechaYHora(bombeoPrendido.inicio)} por ${bombeoPrendido.usuario}.`;
  botonEnviar.textContent = "Apagar y guardar";
}

async function cambiarFuente() {
  const bombeo = esBombeo(campoFuente.value);
  mostrarSoloSi(bloqueValor, campoValor, !bombeo);
  mostrarSoloSi(bloqueFecha, campoFecha, !bombeo);
  mostrarSoloSi(bloqueNotas, campoNotas, !bombeo);
  mostrarSoloSi(bloqueHora, campoHora, bombeo);
  if (bombeo) {
    await cargarBombeoPrendido();
    prepararFormularioDeBombeo();
    return;
  }
  botonEnviar.textContent = "Guardar registro";
  actualizarUnidad();
  await cargarLecturaAnterior();
}

function leerFormulario() {
  return {
    fecha: campoFecha.value,
    fuente: campoFuente.value,
    valor: Number(campoValor.value),
    usuario: campoUsuario.value.trim(),
    notas: campoNotas.value.trim() || null,
  };
}

async function enviarDatos(datos) {
  if (!tieneMedidor(datos.fuente)) {
    await API.crearRegistro(datos);
    return datos.valor;
  }
  const respuesta = await API.crearLectura({
    fecha: datos.fecha,
    fuente: datos.fuente,
    lectura: datos.valor,
    usuario: datos.usuario,
    notas: datos.notas,
  });
  return respuesta.consumo_m3;
}

async function enviarRegistro() {
  const datos = leerFormulario();
  const consumo = await enviarDatos(datos);
  campoValor.value = "";
  campoNotas.value = "";
  return `Registro guardado: ${etiquetaFuente(datos.fuente)} ${formatearValor(datos.fuente, consumo)}`;
}

async function enviarBombeo() {
  const bocatoma = campoFuente.value;
  const usuario = campoUsuario.value;
  if (bombeoPrendido === null) {
    await API.iniciarBombeo({ bocatoma, inicio: campoHora.value, usuario });
    return `${bocatoma} prendida. Cuando la apaguen, registra aquí la hora en que se apagó.`;
  }
  const respuesta = await API.terminarBombeo({ bocatoma, fin: campoHora.value, usuario });
  return `${bocatoma} apagada: entraron ${formatearM3(respuesta.m3)} al reservorio.`;
}

async function guardarRegistro(evento) {
  evento.preventDefault();
  botonEnviar.disabled = true;
  try {
    const resumen = esBombeo(campoFuente.value) ? await enviarBombeo() : await enviarRegistro();
    mensaje.replaceChildren(crearElemento("div", "aviso-ok", resumen));
    await cambiarFuente();
    mostrarBombeosEnCurso();
  } catch (error) {
    mostrarError(mensaje, error.message);
  } finally {
    botonEnviar.disabled = false;
  }
}

function elegirFuenteDeLaDireccion() {
  const fuente = new URLSearchParams(window.location.search).get("fuente");
  if (fuente === null) return;
  campoFuente.value = fuente;
  if (campoFuente.value === "") campoFuente.selectedIndex = 0;
}

campoFuente.addEventListener("change", cambiarFuente);
campoValor.addEventListener("input", mostrarConsumo);
formulario.addEventListener("submit", guardarRegistro);

llenarFuentes();
elegirFuenteDeLaDireccion();
llenarUsuarios();
campoFecha.value = fechaDeHoy();
cambiarFuente();
campoFecha.addEventListener("change", mostrarConsumo);
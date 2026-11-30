import os
from datetime import date
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()
# aqui van los datos de la finca
# ubicacion para el pronostico del clima
LATITUD = 6.08
LONGITUD = -75.33
ZONA_HORARIA = "America/Bogota"
DIAS_PRONOSTICO = 3
# Reservorio
CAPACIDAD_RESERVORIO_M3 = 215.0
SUPERFICIE_RESERVORIO_M2 = 198.95
REDUCCION_POLISOMBRA = 0.75

ORIGENES_PERMITIDOS = ["http://localhost:5500", "http://127.0.0.1:5500"]

# Base de datos: se cambia con CAUCE_BASE_DE_DATOS en el archivo .env
URL_BASE_DE_DATOS = os.getenv("CAUCE_BASE_DE_DATOS", "sqlite:///cauce.db")

# Punto de partida del balance: el dia en que se midio el nivel del reservorio
# y cuantos m3 tenia. Se definen en el archivo .env; si faltan, no hay balance.
_FECHA_INICIO = os.getenv("CAUCE_FECHA_INICIO_BALANCE")
_NIVEL_INICIAL = os.getenv("CAUCE_NIVEL_INICIAL_M3")
FECHA_INICIO_BALANCE: date | None = (
    date.fromisoformat(_FECHA_INICIO) if _FECHA_INICIO else None
)
NIVEL_INICIAL_M3: float | None = float(_NIVEL_INICIAL) if _NIVEL_INICIAL else None

# Desde cuando muestra datos el Informe. Va aparte del balance para que, al
# reiniciar el nivel del reservorio, no se pierda la historia de los graficos.
# Si falta, el Informe empieza en la fecha de inicio del balance.
_FECHA_INICIO_INFORME = os.getenv("CAUCE_FECHA_INICIO_INFORME")
FECHA_INICIO_INFORME: date | None = (
    date.fromisoformat(_FECHA_INICIO_INFORME) if _FECHA_INICIO_INFORME else None
)


# Personas que registran datos: nombres separados por comas en CAUCE_USUARIOS.
# Viven en el archivo .env para que no queden en el repositorio publico.
def lista_desde_texto(texto: str | None) -> list[str]:
    if not texto:
        return []
    return [nombre.strip() for nombre in texto.split(",") if nombre.strip()]


USUARIOS: list[str] = lista_desde_texto(os.getenv("CAUCE_USUARIOS"))


# Caudal maximo de cada medidor (Q3 de su placa), en m3/h.
# Sirve para rechazar lecturas imposibles.
CAUDAL_MAXIMO_MEDIDOR_M3_H = {
    "fertirriego": 4.0,
    "riego": 100.0,
    "cruda": 25.0,
    "escorrentia": 63.0,
    # Agua potable: 60 es el medidor verde y 370 el azul. Se leen cada lunes.
    "agua_potable_60": 2.5,
    "agua_potable_370": 2.5,
}

# Nivel critico del reservorio: por debajo de este porcentaje de la capacidad.
PORCENTAJE_NIVEL_CRITICO = 0.5


# Llave de acceso: si se define CAUCE_LLAVE_ACCESO en el .env, solo entra quien abra
# la app con esa llave (el boton del portal). Sin ella, la app queda abierta.
LLAVE_ACCESO: str | None = os.getenv("CAUCE_LLAVE_ACCESO") or None
CLAVE_ADMIN = os.getenv("CAUCE_CLAVE_ADMIN") or None


# Documentacion automatica de la API (/docs): apagada salvo que el .env diga "si".
MOSTRAR_DOCUMENTACION = os.getenv("CAUCE_MOSTRAR_DOCUMENTACION") == "si"


CARPETA_RESPALDOS = Path(
    os.getenv("CAUCE_CARPETA_RESPALDOS") or Path.home() / "Documents" / "CauceRespaldos"
)
RESPALDOS_A_CONSERVAR = 30

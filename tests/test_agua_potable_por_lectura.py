from datetime import date

import pytest

from dominio.enums import Fuente
from servicios.lecturas import registrar_lectura

LUNES = date(2026, 11, 30)
OTRO_LUNES = date(2026, 12, 7)


@pytest.mark.parametrize("fuente", [Fuente.AGUA_POTABLE_60, Fuente.AGUA_POTABLE_370])
def test_el_agua_potable_se_registra_por_lectura(db, fuente):
    base = registrar_lectura(db, LUNES, fuente, 73.433, "Estefania", None)
    consumo = registrar_lectura(db, OTRO_LUNES, fuente, 74.693, "Estefania", None)

    assert base == 0.0
    assert consumo == pytest.approx(1.26)


def test_una_lectura_escrita_sin_punto_se_rechaza(db):
    registrar_lectura(db, LUNES, Fuente.AGUA_POTABLE_370, 72.1719, "Estefania", None)

    with pytest.raises(Exception):
        registrar_lectura(
            db, OTRO_LUNES, Fuente.AGUA_POTABLE_370, 734337, "Estefania", None
        )


def test_el_historial_muestra_la_lectura_que_se_anoto(cliente, db):
    registrar_lectura(db, LUNES, Fuente.AGUA_POTABLE_370, 73.433, "Estefania", None)

    registro = cliente.get("/registros").json()[0]

    assert registro["lectura_acumulada"] == 73.433


def test_la_lectura_anterior_trae_el_caudal_maximo_del_medidor(cliente, db):
    registrar_lectura(db, LUNES, Fuente.AGUA_POTABLE_370, 73.433, "Estefania", None)

    respuesta = cliente.get("/lectura-anterior", params={"fuente": "agua_potable_370"})

    assert respuesta.json() == {
        "fecha": "2026-11-30",
        "lectura": 73.433,
        "caudal_maximo_m3_h": 2.5,
    }

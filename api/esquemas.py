from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, NaiveDatetime

from dominio.enums import Bocatoma, Fuente, TipoMovimiento

LARGO_MAX_USUARIO = 50
LARGO_MAX_NOTAS = 500
LARGO_MAX_NOMBRE_BLOQUE = 100
LARGO_MAX_CLAVE = 200


class RegistroEntrada(BaseModel):
    fecha: date
    fuente: Fuente
    valor: float = Field(ge=0)
    lectura_acumulada: Optional[float] = Field(default=None, ge=0)
    bocatoma: Optional[Bocatoma] = None
    usuario: str = Field(min_length=1, max_length=LARGO_MAX_USUARIO)
    notas: Optional[str] = Field(default=None, max_length=LARGO_MAX_NOTAS)


class LecturaEntrada(BaseModel):
    fecha: date
    fuente: Fuente
    lectura: float = Field(ge=0)
    usuario: str = Field(min_length=1, max_length=LARGO_MAX_USUARIO)
    notas: Optional[str] = Field(default=None, max_length=LARGO_MAX_NOTAS)


class RegistroSalida(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    fecha: date
    fuente: Fuente
    tipo: TipoMovimiento
    valor: float
    usuario: str
    notas: Optional[str] = None
    bocatoma: Bocatoma | None = None
    lectura_acumulada: float | None = None


class BloqueEntrada(BaseModel):
    nombre: str = Field(min_length=1, max_length=LARGO_MAX_NOMBRE_BLOQUE)
    area_m2: float = Field(gt=0)


class InicioDeBombeoEntrada(BaseModel):
    bocatoma: Bocatoma
    inicio: NaiveDatetime
    usuario: str = Field(min_length=1, max_length=LARGO_MAX_USUARIO)


class FinDeBombeoEntrada(BaseModel):
    bocatoma: Bocatoma
    fin: NaiveDatetime
    usuario: str = Field(min_length=1, max_length=LARGO_MAX_USUARIO)


class BombeoEnCursoSalida(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    bocatoma: Bocatoma
    inicio: datetime
    usuario: str


class AnulacionEntrada(BaseModel):
    motivo: str = Field(min_length=1, max_length=LARGO_MAX_NOTAS)
    usuario: str = Field(min_length=1, max_length=LARGO_MAX_USUARIO)
    clave: str = Field(min_length=1, max_length=LARGO_MAX_CLAVE)


class EdicionDeBloqueEntrada(BloqueEntrada):
    clave: str = Field(min_length=1, max_length=LARGO_MAX_CLAVE)


class ClaveEntrada(BaseModel):
    clave: str = Field(min_length=1, max_length=LARGO_MAX_CLAVE)


class PlanEntrada(BaseModel):
    nombre: str = Field(max_length=80)
    meta: str = Field(max_length=200)
    modo: str = Field(max_length=10)
    horas: dict[Bocatoma, float] = Field(default_factory=dict)
    dias: int | None = None
    permite_sumergible: bool = False
    usuario: str = Field(min_length=1, max_length=80)


class EdicionDePlanEntrada(PlanEntrada):
    clave: str = Field(min_length=1, max_length=LARGO_MAX_CLAVE)

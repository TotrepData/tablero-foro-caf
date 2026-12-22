"""Creación del tablero HTML a partir de los datos y de la plantilla."""

import json
from pathlib import Path

import pandas as pd

from .datos import PESTANAS_TABLERO, RAIZ

CARPETA_PLANTILLA = RAIZ / "plantilla"
RUTA_SALIDA = RAIZ / "salida" / "Tablero_Foro_CAF.html"


def _valor_json(valor):
    """Adapta un valor de pandas al formato JSON."""
    if pd.isna(valor):
        return None
    if isinstance(valor, str):
        return valor
    return int(valor) if float(valor).is_integer() else float(valor)


def _a_json(objeto):
    """Escribe JSON seguro para incluirlo dentro de una página HTML."""
    return json.dumps(objeto, ensure_ascii=False).replace("<", "\\u003c")


def crear_html(datos, ruta=RUTA_SALIDA):
    """Une plantilla, estilos, código y datos en un solo archivo HTML."""
    registros = {
        pestana: [
            {columna: _valor_json(valor) for columna, valor in fila.items()}
            for fila in datos[pestana].to_dict("records")
        ]
        for pestana in PESTANAS_TABLERO
    }

    def leer(nombre):
        return (CARPETA_PLANTILLA / nombre).read_text(encoding="utf-8")

    pagina = leer("pagina.html")
    partes = {
        "__ESTILOS__": leer("estilos.css"),
        "__TEXTOS__": _a_json(json.loads(leer("textos.json"))),
        "__CODIGO__": leer("tablero.js"),
        "__DATOS__": _a_json(registros),
    }
    for marca, contenido in partes.items():
        if pagina.count(marca) != 1:
            raise ValueError(f"La plantilla debe tener una sola marca {marca}.")
        pagina = pagina.replace(marca, contenido)

    ruta = Path(ruta)
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(pagina, encoding="utf-8")
    return ruta

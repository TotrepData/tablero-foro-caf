"""Gráficos del Foro con el mismo estilo del tablero HTML."""

import json

import matplotlib.pyplot as plt
import pandas as pd
from matplotlib import font_manager

from .datos import RAIZ

TINTA, GRIS_TEXTO, LINEA = "#14233a", "#56647a", "#d5dbe3"
AZUL, AZUL_CLARO, GRIS = "#0b5cab", "#7fb0dd", "#c3cbd6"
NARANJA, NARANJA_CLARO = "#c8660a", "#eeb27a"

# Nombres descriptivos que comparten los gráficos y el tablero HTML
ETIQUETAS = json.loads((RAIZ / "plantilla" / "textos.json").read_text(encoding="utf-8"))["etiquetas"]

_disponibles = {fuente.name for fuente in font_manager.fontManager.ttflist}
_letra = next((f for f in ("Avenir Next", "Segoe UI", "Inter", "Arial") if f in _disponibles), "DejaVu Sans")
plt.rcParams.update({
    "font.family": _letra, "font.size": 10.5, "text.color": TINTA, "ytick.color": TINTA,
    "hatch.linewidth": 1.2, "figure.dpi": 110,
})


def numero(valor, decimales=1):
    """Escribe un número con punto para los miles y coma para los decimales."""
    if pd.isna(valor):
        return "Sin dato"
    for limite, nombre in ((1e9, " mil millones"), (1e6, " millones")):
        if abs(valor) >= limite:
            return numero(valor / limite) + nombre
    texto = f"{valor:,.{decimales}f}".replace(",", " ").replace(".", ",").replace(" ", ".")
    return texto.rstrip("0").rstrip(",") if "," in texto else texto


def es_prueba(tabla):
    """Indica si una tabla contiene datos inventados para la maqueta."""
    return "tipo_dato" in tabla.columns and bool((tabla["tipo_dato"] == "dummy").any())


def _relleno(color, prueba):
    """Los datos de prueba llevan rayas. Los datos reales llevan color sólido."""
    if prueba:
        return {"facecolor": "white", "edgecolor": color, "hatch": "////", "linewidth": 1}
    return {"facecolor": color, "edgecolor": color, "linewidth": 0}


def _preparar(titulo, filas, fuente, prueba):
    alto = 0.36 * filas + 1.5
    figura, eje = plt.subplots(figsize=(9, alto), layout="constrained")
    eje.set_title(titulo, loc="left", fontsize=13, fontweight="bold", pad=12)
    for lado in ("top", "right", "bottom", "left"):
        eje.spines[lado].set_visible(False)
    eje.tick_params(length=0)
    eje.set_xticks([])
    nota = f"Fuente  {fuente}." + (" Las barras rayadas son datos de prueba." if prueba else "")
    figura.supxlabel(nota, x=0.01, ha="left", fontsize=9, color=GRIS_TEXTO)
    return figura, eje


def barras(serie, titulo, fuente, prueba=False, maximo=None, formato=numero, color=AZUL):
    """Dibuja barras horizontales. El índice de la serie contiene los nombres."""
    serie = serie.dropna()
    if serie.empty:
        print(f"{titulo}\nEste dato está pendiente.")
        return
    _, eje = _preparar(titulo, len(serie), fuente, prueba)
    limite = maximo or serie.max()
    posiciones = range(len(serie))
    eje.barh(posiciones, serie.values, height=0.5, **_relleno(color, prueba))
    for posicion, valor in zip(posiciones, serie.values):
        eje.text(valor + limite * 0.012, posicion, formato(valor), va="center")
    eje.set_yticks(posiciones, [ETIQUETAS.get(nombre, str(nombre)) for nombre in serie.index])
    eje.set_xlim(0, limite * 1.18)
    eje.invert_yaxis()
    plt.show()


def barras_apiladas(tabla, titulo, fuente, colores, pruebas, etiquetas):
    """Dibuja una barra por fila que suma 100%. Cada columna es un segmento."""
    if tabla.empty:
        print(f"{titulo}\nEste dato está pendiente.")
        return
    porcentajes = tabla.div(tabla.sum(axis=1), axis=0) * 100
    figura, eje = _preparar(titulo, len(tabla) + 1, fuente, any(pruebas))
    for fila, (_, valores) in enumerate(porcentajes.iterrows()):
        inicio = 0
        for color, valor in zip(colores, valores):
            eje.barh(fila, max(valor - 0.4, 0), left=inicio, height=0.5, **_relleno(color, pruebas[fila]))
            inicio += valor
        eje.text(101.5, fila, etiquetas[fila], va="center")
    eje.set_yticks(range(len(tabla)), [ETIQUETAS.get(nombre, str(nombre)) for nombre in tabla.index])
    eje.set_xlim(0, 135)
    eje.invert_yaxis()
    muestras = [plt.Rectangle((0, 0), 1, 1, color=color) for color in colores]
    eje.legend(muestras, tabla.columns, loc="upper left", bbox_to_anchor=(0, 0), ncols=len(colores),
               frameon=False, fontsize=9, handlelength=1, handleheight=1, columnspacing=1.4)
    plt.show()

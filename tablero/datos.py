"""Lectura, conversión y revisión de los datos del Foro."""

import csv
import re
from pathlib import Path

import pandas as pd

RAIZ = Path(__file__).resolve().parent.parent
CARPETA_DATOS = RAIZ / "datos"

# Pestañas que usa el tablero. Cada una corresponde a un archivo CSV.
PESTANAS_TABLERO = [
    "indicadores", "mediciones", "convocatoria", "actividades", "medios", "digital",
    "encuesta_2026", "satisfaccion", "relacionamiento", "oportunidades", "impacto",
    "rueda_negocios",
]
# Pestañas de apoyo para la revisión de los datos.
PESTANAS_APOYO = ["leeme", "pendientes", "catalogos", "fuentes"]

COLUMNAS_NECESARIAS = {
    "indicadores": ["id_indicador", "nombre_corto", "categoria", "responsable", "formula"],
    "mediciones": ["id_indicador", "edicion", "medida", "es_principal", "valor", "unidad",
                   "tipo_dato", "estado", "valor_corregido"],
    "convocatoria": ["edicion", "dimension", "valor", "registros", "aprobados", "asistentes"],
    "rueda_negocios": ["edicion", "rueda", "rol", "dimension", "item", "medida", "cantidad", "tipo_dato"],
}
NUMERO = re.compile(r"-?\d+(\.\d+)?")


def _convertir(texto):
    """Convierte un texto en número cuando corresponde. Un campo vacío queda como None."""
    if texto is None or texto == "":
        return None
    if NUMERO.fullmatch(texto):
        numero = float(texto)
        return int(numero) if numero.is_integer() else numero
    return texto


def leer_csv(carpeta=CARPETA_DATOS):
    """Lee los CSV del tablero y devuelve un diccionario con una tabla por pestaña."""
    datos = {}
    for pestana in PESTANAS_TABLERO:
        ruta = Path(carpeta) / f"{pestana}.csv"
        if not ruta.exists():
            raise FileNotFoundError(f"Falta el archivo {ruta.name} en la carpeta {carpeta}.")
        with open(ruta, encoding="utf-8-sig", newline="") as archivo:
            # Excel en español suele guardar los CSV con punto y coma.
            encabezado = archivo.readline()
            separador = ";" if encabezado.count(";") > encabezado.count(",") else ","
            archivo.seek(0)
            filas = [
                {columna: _convertir(valor) for columna, valor in fila.items()}
                for fila in csv.DictReader(archivo, delimiter=separador)
            ]
        tabla = pd.DataFrame(filas)
        faltan = [c for c in COLUMNAS_NECESARIAS.get(pestana, []) if c not in tabla.columns]
        if faltan:
            raise ValueError(f"En {ruta.name} faltan las columnas {', '.join(faltan)}.")
        datos[pestana] = tabla
    return datos


def convertir_excel(ruta_excel, carpeta=CARPETA_DATOS):
    """Convierte cada pestaña del Excel en un archivo CSV."""
    pestanas = pd.read_excel(ruta_excel, sheet_name=None, header=None, dtype=object)
    faltan = [p for p in PESTANAS_TABLERO if p not in pestanas]
    if faltan:
        raise ValueError(f"El Excel no tiene las pestañas {', '.join(faltan)}.")
    Path(carpeta).mkdir(parents=True, exist_ok=True)
    creados = []
    for pestana in PESTANAS_TABLERO + PESTANAS_APOYO:
        if pestana not in pestanas:
            continue
        ruta = Path(carpeta) / f"{pestana}.csv"
        pestanas[pestana].dropna(how="all").to_csv(
            ruta, index=False, header=False, encoding="utf-8-sig", lineterminator="\n")
        creados.append(ruta.name)
    return creados


def agregar_valor_vigente(mediciones):
    """Agrega la columna vigente, que usa el valor corregido cuando existe."""
    tabla = mediciones.copy()
    tabla["vigente"] = tabla["valor_corregido"].where(tabla["valor_corregido"].notna(), tabla["valor"])
    return tabla


def resumen_por_edicion(datos):
    """Cuenta los indicadores de cada edición según el estado de su dato principal."""
    nombres = {"utilizable": "Dato utilizable", "revisar": "Dato por confirmar",
               "dummy": "Dato de prueba", "sin_dato": "Sin dato"}
    principales = datos["mediciones"].query("es_principal == 'sí'")
    tabla = pd.crosstab(principales["edicion"], principales["estado"])
    tabla = tabla.reindex(columns=list(nombres), fill_value=0).rename(columns=nombres)
    tabla.index.name, tabla.columns.name = "Edición", None
    return tabla


def revisar(datos):
    """Compara los totales entre tablas y devuelve la lista de diferencias."""
    avisos = []
    mediciones = agregar_valor_vigente(datos["mediciones"])
    principales = mediciones[mediciones["es_principal"] == "sí"]

    for edicion, tabla in datos["convocatoria"].groupby("edicion"):
        total = tabla.loc[tabla["dimension"] == "total", "registros"]
        if total.empty:
            continue
        for dimension, grupo in tabla[tabla["dimension"] != "total"].groupby("dimension"):
            if grupo["registros"].sum() != total.iloc[0]:
                avisos.append(f"En {edicion}, los registros por {dimension} suman "
                              f"{grupo['registros'].sum():.0f} y el total es {total.iloc[0]:.0f}.")

    for edicion, grupo in datos["oportunidades"].groupby("edicion"):
        filtro = (principales["id_indicador"] == "I32") & (principales["edicion"] == edicion)
        valor = principales.loc[filtro, "vigente"].dropna()
        if len(valor) and valor.iloc[0] != len(grupo):
            avisos.append(f"En {edicion}, mediciones indica {valor.iloc[0]} oportunidades "
                          f"y la tabla de oportunidades tiene {len(grupo)}.")

    rueda = datos["rueda_negocios"]
    inscritas = rueda[(rueda["medida"] == "Empresas inscritas") & (rueda["rol"] == "Todos")]
    for (edicion, nombre), tabla in inscritas.groupby(["edicion", "rueda"]):
        total = tabla.loc[tabla["dimension"] == "total", "cantidad"].sum()
        for dimension in ("pais", "sector", "estado"):
            suma = tabla.loc[tabla["dimension"] == dimension, "cantidad"].sum()
            if dimension in set(tabla["dimension"]) and suma != total:
                avisos.append(f"En la rueda de {nombre} de {edicion}, las empresas por {dimension} "
                              f"suman {suma:.0f} y el total es {total:.0f}.")

    repetidos = principales[principales.duplicated(["id_indicador", "edicion"])]
    for _, fila in repetidos.iterrows():
        avisos.append(f"El indicador {fila['id_indicador']} de {fila['edicion']} tiene más de un dato principal.")

    for _, fila in mediciones[mediciones["vigente"].notna()].iterrows():
        if isinstance(fila["vigente"], str):
            avisos.append(f"El indicador {fila['id_indicador']} de {fila['edicion']} "
                          f"contiene un texto en la columna de valor.")
        if fila["tipo_dato"] == "sin_dato":
            avisos.append(f"El indicador {fila['id_indicador']} de {fila['edicion']} "
                          f"tiene un valor y conserva la marca sin_dato.")
    return avisos

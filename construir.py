"""Crea el tablero HTML desde la terminal.

Uso
    python construir.py
    python construir.py --excel ruta/al/archivo.xlsx
"""

import argparse

from tablero.datos import convertir_excel, leer_csv, revisar
from tablero.pagina import crear_html

if __name__ == "__main__":
    opciones = argparse.ArgumentParser(description="Crea el tablero HTML del Foro.")
    opciones.add_argument("--excel", help="Excel revisado que reemplaza los CSV de la carpeta datos")
    argumentos = opciones.parse_args()

    if argumentos.excel:
        creados = convertir_excel(argumentos.excel)
        print(f"Se actualizaron {len(creados)} archivos CSV.")

    datos = leer_csv()
    avisos = revisar(datos)
    if avisos:
        print("La revisión encontró estas diferencias.")
        for aviso in avisos:
            print(f"  {aviso}")
    else:
        print("Los totales revisados coinciden.")

    print(f"El tablero se guardó en {crear_html(datos)}")

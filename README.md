# Tablero de resultados del Foro Económico Internacional América Latina y el Caribe

Este repositorio convierte los datos del Foro en un tablero HTML. Incluye un notebook que explica cada paso y dibuja los gráficos.

Los datos de 2025 y 2026 provienen de documentos de CAF. Los datos de 2027 son inventados y sirven para mostrar el diseño. En los gráficos aparecen con rayas. Las inscripciones a la rueda de negocios de 2027 son reales y tienen corte al 17 de diciembre de 2026.

El tablero se puede ver en https://totrepdata.github.io/tablero-foro-caf/

## Contenido

| Ruta | Contenido |
|---|---|
| `datos/` | Archivos CSV con los datos, uno por tema |
| `notebooks/tablero_foro.ipynb` | Lectura, revisión, gráficos y creación del tablero |
| `tablero/datos.py` | Lectura de los CSV, conversión del Excel y revisión de totales |
| `tablero/graficos.py` | Funciones y colores de los gráficos del notebook |
| `tablero/pagina.py` | Unión de la plantilla y los datos en un solo HTML |
| `plantilla/pagina.html` | Estructura y textos fijos del tablero |
| `plantilla/estilos.css` | Colores, letras y distribución |
| `plantilla/tablero.js` | Gráficos, fichas y títulos del tablero |
| `plantilla/textos.json` | Nombres descriptivos de archivos y categorías |
| `construir.py` | Creación del tablero desde la terminal |
| `salida/Tablero_Foro_CAF.html` | Tablero terminado |
| `index.html` | Entrada del sitio web, que abre el tablero terminado |

## Instalación en Mac

El proyecto requiere Python 3.10 o superior. Abra la aplicación Terminal, entre a la carpeta del proyecto y ejecute estas líneas una sola vez.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Uso del notebook

```bash
source .venv/bin/activate
jupyter lab notebooks/tablero_foro.ipynb
```

En el menú de Jupyter, seleccione **Run** y luego **Run All Cells**. La variable `EDICION` de la primera celda define el año que muestran los gráficos.

## Creación del tablero desde la terminal

```bash
python construir.py
```

El resultado queda en `salida/Tablero_Foro_CAF.html` y se abre con doble clic.

## Actualización de los datos

1. Las áreas corrigen el archivo Excel.
2. La línea siguiente convierte el Excel en CSV y crea el tablero de nuevo.

```bash
python construir.py --excel "/ruta/al/Foro_CAF_base_de_datos.xlsx"
```

Conviene hacer las correcciones en el Excel. Al guardar un CSV, Excel puede cambiar el formato de los números y las fechas.

Los nombres de las pestañas, las columnas y los códigos de los indicadores deben conservarse, porque el código los usa para leer los datos.

## Vista interna

La página pública oculta la carga de Excel, la revisión automática y las áreas responsables. Para verlas, agregue `#interno` al final de la dirección del tablero, por ejemplo `Tablero_Foro_CAF.html#interno`. Esta vista solo simplifica la página. No protege los datos, porque cualquier persona que conozca la dirección puede abrirla.

## Nueva edición del Foro

Agregue al Excel las filas de la nueva edición con el año en la columna `edicion`. El tablero crea el botón de ese año de forma automática.

## Cambios de diseño y de texto

| Cambio | Archivo |
|---|---|
| Colores y letras del tablero | `plantilla/estilos.css` |
| Títulos y notas de cada gráfico | `plantilla/tablero.js` |
| Nombre, fórmula y fuente de un indicador | Pestaña `indicadores` del Excel |
| Colores de los gráficos del notebook | `tablero/graficos.py` |

Después de cada cambio, ejecute `python construir.py`.

## Protección de datos

La base de la rueda de negocios contiene nombres y correos de personas. El repositorio incluye solo totales por país, sector y etapa.

La pestaña `instituciones` del Excel puede contener nombres propios. El código la omite al crear los CSV y el archivo `.gitignore` excluye los Excel del repositorio. Este repositorio es público, por lo que no se deben agregar archivos con nombres, correos u otros datos personales.

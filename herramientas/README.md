# Herramientas de Trufamanía

## Pie de página

La fuente se mantiene primero en [Pruebas](https://github.com/anrofe54/pruebas-trufamania/blob/main/fragmentos/pie-pagina.json). Para trasladar un cambio ya probado, copia solamente `fragmentos/pie-pagina.json` a este repositorio y ejecuta estos comandos desde su raíz. No copies las páginas enteras: el programa escribe únicamente el texto de cada pie en su idioma y deja intacto el resto del HTML, incluida la configuración de indexación propia de cada sitio.

Primero, simula:

```bash
python herramientas/aplicar_pie_pagina.py
```

Si los cambios son los esperados, aplica y revisa:

```bash
python herramientas/aplicar_pie_pagina.py --apply && git diff --check
git diff
```

El programa no publica nada y no modifica el aviso legal ni las páginas sin pie. El resultado queda escrito en el HTML y se ve sin JavaScript.

## Buscador interno

`generar_indice_busqueda.py` mantiene la lupa y no interviene en el pie. Véase el [README general](../README.md).

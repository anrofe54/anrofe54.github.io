# Herramientas de Trufamania

## Pie de página

Los textos y los enlaces del pie común bilingüe se mantienen en `fragmentos/pie-pagina.json`. El estilo está en `assets/site.css`. El programa actualiza el pie y el último enlace del menú principal, deja intacto el selector único de la cabecera y no añade enlaces de idioma al pie ni modifica la indexación.

Desde la raíz, primero simula sin escribir:

```bash
python herramientas/aplicar_pie_pagina.py
```

Después, aplica y revisa:

```bash
python herramientas/aplicar_pie_pagina.py --apply
git diff --check
git diff
```

El programa no publica nada. No toca el archivo de verificación de Google ni el aviso destinado al correo.

## Buscador interno

`generar_indice_busqueda.py` mantiene la lupa y no interviene en el pie. Véase el [README general](../README.md).

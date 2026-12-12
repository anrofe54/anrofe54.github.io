# Trufamania

Web divulgativa sobre trufas y hongos hipogeos, con contenidos en español e inglés.

## Buscador interno

La lupa busca fichas en español e inglés con el índice local
`Scripts/indice-busqueda.json`. No usa un formulario de Google.

Para regenerar el índice desde la raíz del repositorio:

```sh
python3 herramientas/generar_indice_busqueda.py
```

En este repositorio, el generador omite las páginas marcadas con `noindex`.
Actualmente son `404.html` y `edisclaimer.htm`. No añadas `noindex` a las
fichas o artículos de la web oficial: la etiqueta pide a buscadores externos
como Google que no los indexen y también los excluiría de la lupa.

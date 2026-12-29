---
description: "Un editor de código modal y moderno para la terminal, escrito en Zig. Selecciones al estilo de Kakoune, varios cursores y ninguna dependencia además de mimalloc."
alt: "Un horno de barro construido en hiladas, como líneas de código, con una selección en cada una, todas desde la misma columna."
---

Hornero se llama como el pájaro que hace su nido de barro, una hilada por vez. Es un solo binario y está en una etapa temprana: todavía no hay resaltado de sintaxis ni configuración.

## Primero seleccionar, después actuar

Primero va la selección y después el verbo, así que siempre ves qué va a cambiar un comando antes de ejecutarlo. Cada movimiento y cada verbo se aplica a todas las selecciones a la vez.

## Los archivos no se pierden

Guardar es atómico, todo cambio se puede deshacer y una falla nunca corta un archivo. Lo que contiene un archivo se trata como no confiable: los bytes de control se muestran y nunca se mandan a la terminal, así que abrir un archivo no puede reprogramarla.

## Velocidad con las comprobaciones puestas

Se distribuye con las comprobaciones de límites y de desborde activadas. Contar saltos de línea va a 16,4 GiB/s con SIMD, contra 2,1 sin él. En la comparación del propio proyecto, el primer cuadro tarda 0,99 ms, contra 1,78 ms de Kakoune y 13,4 ms de Neovim, cada uno sin configuración.

## Primero las pruebas

Cada comportamiento empieza como una prueba que falla, y cada pull request trae al menos tres líneas de pruebas por cada línea de código. La integración continua las cuenta.

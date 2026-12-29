---
description: "Un emulador de terminal rápido y acelerado por hardware, escrito en Rust, con su propio renderizador en Vulkan, analizador de secuencias de escape, motor de fuentes y decodificadores de imágenes."
alt: "Una pluma de guacamayo hecha de barras cortas, como líneas de texto de una terminal, en acero, azul, amarillo y rojo, con un cursor ámbar al lado."
---

Arara es la terminal de apex.sur. Corre en Linux, macOS, Windows y FreeBSD, en teléfonos con Linux, y en iPhone y iPad como app instalada a mano.

## Piezas propias, de punta a punta

El analizador, el motor de fuentes, los decodificadores de imágenes y los renderizadores están escritos para ella. En Linux y FreeBSD los cuadros enteros se dibujan en la GPU con sus propios bindings de Vulkan, en macOS con su propio renderizador en Metal, y uno por software los reemplaza donde ninguno funciona.

## Velocidad

Procesa salida real a entre 67 y 280 MB/s de punta a punta en la CPU de una notebook de bajo consumo. En 13 de 17 cargas queda a menos de un 10 % de lo que entrega la pseudoterminal del propio kernel. Casi todo eso sale de un tokenizador SIMD, una grilla con celdas de 16 bytes y redibujos al ritmo de la pantalla.

## Qué entiende

Arara implementa las secuencias de control de xterm, salvo una lista corta que deja afuera a propósito, y encima los protocolos modernos: gráficos Sixel y de kitty, el protocolo de teclado de kitty, salida sincronizada e integración con zsh, fish y bash.

## Aspecto

Está dibujada en Harpia, el mismo lenguaje de diseño de este sitio, con 36 temas y una página para armar el tuyo. En Linux, la shell de cada pestaña corre con un tope de memoria, así que un programa descontrolado no arrastra a los demás.

---
description: "Un sandbox de vóxeles escrito desde cero en C11 y Vulkan, con una física que intenta comportarse como el mundo real, un cuerpo humano simulado en vez de una barra de vida y un renderizador pensado para equipos modestos."
alt: "Un bloque de un mundo de vóxeles cortado al medio: cubos de acero arriba, capas de roca abajo, un río y un corazón rojo que brilla adentro."
---

Hemalith es un mundo infinito de vóxeles con una regla: las cosas se comportan como afuera. Un bloque mide un metro, las unidades son las del SI y la simulación corre a 60 pasos fijos por segundo.

## Física

Cada bloque tiene densidad, fricción, dureza y capacidad térmica, y necesita un camino de carga hasta el suelo. Si sacás un apoyo, todo lo que sostenía cae como cuerpos rígidos que giran, rebotan, se rompen y se asientan donde caen. El agua conserva su volumen: cae, se extiende y se nivela, y nunca se duplica. La fricción limita la caminata, así que el hielo resbala por la misma razón que en invierno.

## Un cuerpo en vez de una barra de vida

El jugador es una persona adulta de 75 kg simulada en tiempo real: circulación, respiración, temperatura, agua y energía. Las lesiones salen de la física, como una mala caída o un bloque que se desploma, y todas se pueden tratar. La pantalla muestra el pulso, la presión y el oxígeno, con un ECG en vivo.

## Hecho para computadoras lentas

El renderizador no necesita nada más que Vulkan 1.0 y usa funciones más nuevas donde el driver las tiene. Un vértice ocupa 4 bytes, lo que la cámara no ve nunca se dibuja, y todas las texturas y los sonidos se generan al arrancar, así que no hay ningún archivo de recursos.

## Jugar en compañía

Hasta 8 personas comparten un mundo. Una lo abre y las demás escriben una dirección; no hay un servidor aparte. Cada paquete va cifrado y el chat es de extremo a extremo.

Unas 2.400 comprobaciones cubren el motor, la física, el calor, la salud y la interfaz, sin ventana ni GPU.

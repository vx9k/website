---
description: "Un sistema operativo de microkernel en C++23. No se parece a Unix ni es compatible con POSIX."
alt: "Un kernel en seis segmentos de acero, rodeado de esferas, cada una unida a él por su propia línea."
---

surOS es un sistema operativo que empieza de nuevo en vez de seguir a Unix. El diseño está aceptado. El kernel todavía no está escrito.

## La idea

Un programa en ejecución es una **Sphere**. Solo puede usar aquello para lo que tiene un **Warrant**. Habla con un servicio por un **Tether**, una línea privada en la que enviar nunca espera, y le pide cosas al kernel con una **Invocation**. Los drivers también son Spheres, así que corren fuera del kernel, que no tiene heap ni locks.

## Mensajes

Un cliente deja un pedido y sigue con lo suyo. El kernel lo copia y reserva lugar para la respuesta antes de aceptarlo, así que cada mensaje aceptado termina exactamente una vez: respondido, rechazado, retirado o roto.

## Primero el diseño

Cada decisión está escrita con su evidencia, desde qué procesadores usar hasta cómo se quita un acceso y cómo se contienen las fallas. Modelos en Spin comprueban los protocolos del kernel antes de que haya código, y programas de ejemplo muestran cómo se lee la API.

Está pensado para x86-64, RISC-V y ARM de 64 bits.

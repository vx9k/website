---
description: "Un compositor de Wayland en C11 estricto, construido sobre la rama de desarrollo de wlroots."
alt: "Ventanas de acero que se enroscan hacia adentro, cada una la mitad de la anterior, con una que flota sobre las demás."
---

Tero muestra las ventanas de las apps una al lado de la otra en cada monitor. Cada ventana nueva ocupa la mitad del lado más largo, y cualquiera puede flotar sobre las demás.

## Estado

Está en una etapa temprana. Ya se puede iniciar sesión, copiar y arrastrar cosas entre apps, y acomodar todo desde un teclado de 60 % o con el mouse. Faltan la pantalla de bloqueo, las barras y la configuración. La primera versión va a ser la 0.1.0.

## Tres programas chicos

`tero-session` es dueño del socket de Wayland y hace poco, para tener poco con qué fallar. Ejecuta `tero`, el compositor, y lo vuelve a arrancar cuando falla: enseguida la primera vez, después de un segundo la siguiente, y luego en un modo seguro que dibuja por software. Un tercer programa, `tero-x11`, atiende a las apps de X11, y `tero` funciona sin él.

## Capas

Todo lo que decide, como la disposición de las ventanas y cuándo reiniciar, es lógica pura que no sabe nada de Wayland ni de la pantalla. El código que habla con el sistema está encima, y las dependencias solo apuntan hacia abajo.

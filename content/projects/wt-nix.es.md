---
description: "War Thunder para NixOS: un flake que envuelve el launcher oficial de Gaijin para Linux, sin redistribuirlo."
alt: "Un estuche de acero cortado en capas alrededor de la forma hueca y anaranjada de un avión."
---

wt-nix corre War Thunder en NixOS sin contener nada de él. El flake solo construye un entorno con las bibliotecas que el juego necesita y un script chico. La primera vez, el script descarga el launcher oficial desde los servidores de Gaijin, y a partir de ahí el launcher instala y actualiza el juego como en cualquier otra distribución.

## Cómo se usa

Con `nix run github:vx9k/wt-nix` alcanza para probarlo. Un módulo de NixOS agrega la entrada del menú y la configuración gráfica, y puede abrir el firewall para descargar más rápido.

## Siempre el launcher actual

Nada del launcher está fijado. Cada arranque le pregunta a Gaijin cuál es la versión actual y reemplaza la instalada si cambió, sin tocar los datos del juego. Sin conexión, arranca la que ya tenés.

## Descargas comprobadas

Gaijin no publica sumas de verificación, así que wt-nix agrega las suyas: solo HTTPS, una lista de servidores permitidos, el hash de cada launcher publicado hasta ahora y una revisión del archivo antes de extraer nada. Una tarea diaria busca versiones nuevas y falla de forma visible si cambia una conocida. Las pruebas le tiran archivos y direcciones hostiles al script, sin conexión.

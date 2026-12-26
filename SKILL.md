---
name: efectos-con-fisica
description: Cinco efectos interactivos con física para páginas web, sin dependencias y de código propio - letras que caen (gravity drop), péndulo (pendulum swing), piezas que se lanzan y chocan (fling), cuerda elástica o resortera (elastic string) y raspar para descubrir (scratch to reveal). Úsala cuando pidan que un título caiga, algo se meza, se arrastre y se lance, rebote, se estire o se raspe, o cuando una página necesite un momento para jugar.
---

# Efectos con física

Código en `recursos/efectos.js` (módulo ES, sin dependencias). Cópialo al proyecto e importa solo lo que uses. En un sitio que se abre sin servidor, compílalo con esbuild en formato `iife`.

## Escoger

Cada efecto debe contar algo que el contenido ya dice. Si al quitarlo no se pierde nada, no lo pongas.

| Efecto | Función | Sirve para |
|---|---|---|
| Letras que caen | `gravedad(titulo, opciones)` | Un título con peso. Uno por página |
| Péndulo | `pendulo(boton, { pieza })` | Algo colgado: letrero, etiqueta, lámpara |
| Lanzar | `lanzar(caja, piezas, { ganador })` | Muchas opciones y una escogida |
| Cuerda elástica | `cuerda(svg, { cuerda, carga, izquierda, derecha, y, fondo, alCaer })` | Tensión, salto y llegada. Suele ser el momento principal |
| Raspar | `raspar(caja, { pintarCapa })` | Un antes y un después, una sorpresa |

`alVerse(elemento, funcion)` ejecuta algo una sola vez, cuando el elemento se ve.

## Reglas

1. **Sin JavaScript todo se lee.** La imagen que se raspa ya está en la página; la capa la pone el código.
2. **Todo gesto tiene un botón al lado** que hace lo mismo: `batir()`, `lanzar()`, `terminar()`, `empujar()`. El péndulo ya es un `<button>`.
3. **Menos movimiento** (`prefers-reduced-motion`): los efectos lo respetan. Nada cae ni se mece y los botones llevan al resultado.
4. **El dedo debe poder bajar por la página.** Usa `touch-action: pan-y` en `lanzar`, `pendulo` y `raspar`. Usa `none` solo en la `carga` de la cuerda, que es pequeña.
5. **Nada queda girando.** Cada bucle se apaga al quedar todo quieto. No agregues animaciones infinitas.
6. No raspes para mostrar precios, condiciones ni datos necesarios.
7. `gravedad` usa la clase `solo-lector` (texto solo para lectores de pantalla): defínela en el proyecto.

## Comprobar antes de entregar

Con el ratón y con el dedo, en 390 y 1366 de ancho: agarrar, soltar, soltar por fuera, repetir. Con el teclado: Tab y Enter en cada botón. Con movimiento reducido. Que no haya errores en la consola ni desplazamiento horizontal.

## Origen

Código escrito desde cero para Huevo Creativo. Los nombres en inglés describen ideas comunes de interacción. No copies código de catálogos de efectos, ni gratis ni de pago.

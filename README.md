# Efectos con física

Cinco efectos para jugar en una página web. Sin dependencias, gratis y con licencia MIT.
Hechos en Cartagena de Indias, Colombia, por [Huevo Creativo](https://huevocreativo.com).

*[English below](#physics-effects)*

| Efecto | Qué hace |
|---|---|
| `gravedad` | Las letras de un título caen, rebotan y se dejan halar |
| `pendulo` | Algo colgado se mece cuando lo empujas |
| `lanzar` | Piezas que agarras, tiras y chocan entre ellas |
| `cuerda` | Una resortera: halas, sueltas y vuela |
| `raspar` | Una capa que se quita con el dedo |

## Verlo

Abre una terminal en esta carpeta, ejecuta `python -m http.server` y entra a `http://localhost:8000/ejemplo/`.

## Usarlo

```js
import { gravedad } from './recursos/efectos.js';

gravedad(document.querySelector('h1'));
```

El ejemplo de cada uno está en `ejemplo/index.html`.

## Como skill de Claude Code

Copia esta carpeta en `~/.claude/skills/efectos-con-fisica` y pide, por ejemplo: «que el título caiga».

## Lo que cuida

- Respeta a quien pide menos movimiento en su equipo.
- Cada gesto se puede acompañar de un botón, para usarlo con teclado.
- Los bucles se apagan cuando todo queda quieto.

El nombre y el logo de Huevo Creativo no hacen parte de la licencia.

---

# Physics effects

Five playful effects for the web. No dependencies, free, MIT licensed.
Made in Cartagena de Indias, Colombia, by [Huevo Creativo](https://huevocreativo.com).

| Effect | What it does |
|---|---|
| `gravedad` (gravity) | Heading letters fall, bounce and can be pulled |
| `pendulo` (pendulum) | A hanging object swings when pushed |
| `lanzar` (fling) | Pieces you grab, throw and crash into each other |
| `cuerda` (elastic string) | A slingshot: pull, release, fly |
| `raspar` (scratch) | A layer you scratch off |

**See it:** run `python -m http.server` in this folder and open `http://localhost:8000/ejemplo/`.

**Claude Code skill:** copy this folder to `~/.claude/skills/efectos-con-fisica`.

It respects `prefers-reduced-motion`, lets every gesture have a button, and stops its loops at rest.
The Huevo Creativo name and logo are not covered by the license.

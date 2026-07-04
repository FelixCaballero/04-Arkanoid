# SPEC 01 — MVP jugable de Arkanoid

> **Estado:** aprobado
> **Depende de:** Ninguno (primer spec del proyecto)
> **Fecha:** 2026-07-04
> **Objetivo:** Implementar un MVP jugable de Arkanoid (paddle, bola, un nivel de bloques, 3 vidas, puntaje y high score Top 5) en HTML/CSS/JS vanilla sin dependencias.

## Alcance

**Incluye:**

- Pantalla de inicio: muestra el high score Top 5 y espera una tecla para arrancar/reiniciar la partida.
- Paddle controlado con flechas izquierda/derecha y A/D.
- Bola con física de rebote: paredes, paddle (ángulo de salida depende del punto de impacto) y bloques.
- Un único nivel con layout fijo: 25 columnas x 7 filas de bloques (una fila por color: gray, red, yellow, cyan, magenta, hotpink, green), bloques de 32x16px, canvas de 800x600px.
- Ángulo inicial de la bola aleatorio en cada partida/reinicio.
- 3 vidas. Todos los bloques valen el mismo puntaje al romperse.
- Animación de explosión (`EXPLOSION_FRAMES`) al romper un bloque.
- Sonidos: `ball-bounce.mp3` en rebotes (pared/paddle/bloque), `break-sound.mp3` al romper un bloque.
- HUD visible durante el juego: puntaje actual, vidas restantes y high score.
- High score Top 5 persistido entre sesiones (localStorage).
- Al perder las 3 vidas o al romper todos los bloques, el juego se reinicia automáticamente al estado inicial (sin pantalla de game over/victoria separada).
- Reestructuración de archivos: aplanar `assets/assets/` → `assets/` (ignorando `__MACOSX/` y `.DS_Store`), `index.html` en la raíz del proyecto.

**Fuera de alcance (para futuros specs):**

- Múltiples niveles.
- Power-ups.
- Pausa del juego.
- Pantallas dedicadas de Game Over / Victoria.
- Puntaje diferenciado por color de bloque.
- Controles con mouse.
- Sonidos de game over/victoria.
- Aumento de dificultad/velocidad de la bola con el tiempo.

## Modelo de datos

```js
// Estado global del juego
const state = {
  screen: 'start',       // 'start' | 'playing'
  score: 0,
  lives: 3,
  paddle: { x: 320, y: 570, width: 162, height: 14 },
  ball: { x: 400, y: 556, vx: 3, vy: -3, size: 16 },
  blocks: [ /* { x, y, color, alive: true } */ ],
  explosions: [ /* { x, y, color, startTime } */ ],
  highScores: [ /* { score, date: 'YYYY-MM-DD' } */ ], // top 5, orden descendente
};
```

Convenciones:

- Coordenadas con origen arriba-izquierda, en píxeles sobre un canvas de 800x600.
- Velocidades en píxeles/frame.
- `blocks` se genera al iniciar o reiniciar el nivel: grid de 25 columnas x 7 filas, un color por fila (gray, red, yellow, cyan, magenta, hotpink, green), cada bloque de 32x16px.
- `explosions` acumula una entrada cuando un bloque pasa a `alive: false`; cada entrada se elimina cuando transcurren `EXPLOSION_DURATION` ms desde su `startTime`.
- `highScores` se persiste en `localStorage` bajo la clave `arkanoid:highscores:v1`, como `JSON.stringify` de un array de máximo 5 entradas ordenado descendente por `score`.

## Plan de implementación

1. Reestructurar archivos: mover el contenido de `assets/assets/` a `assets/` (ignorando `__MACOSX/` y `.DS_Store`), crear `index.html` en la raíz con un `<canvas>` de 800x600 que carga `spritesheet.js` y `loadSpritesheet`. Prueba manual: abrir `index.html` en el navegador, ver un canvas vacío sin errores en consola.
2. Dibujar el paddle y la bola en sus posiciones iniciales con `drawSprite`. Prueba manual: recargar y ver ambos sprites en pantalla.
3. Implementar el loop de juego (`requestAnimationFrame`) y el movimiento del paddle con flechas y A/D, respetando los límites del canvas. Prueba manual: mover el paddle y verificar que se detiene en los bordes.
4. Implementar el movimiento de la bola con ángulo inicial aleatorio y su rebote contra las paredes izquierda, derecha y superior. Prueba manual: la bola rebota indefinidamente en esas tres paredes.
5. Implementar la colisión bola-paddle con ángulo de salida dependiente del punto de impacto, reproduciendo `ball-bounce.mp3`. Prueba manual: la bola cambia de ángulo según dónde golpea el paddle y se escucha el sonido.
6. Implementar la pérdida de vida cuando la bola cae debajo del paddle: resta una vida y reposiciona bola/paddle con nuevo ángulo aleatorio. Prueba manual: dejar caer la bola y verificar que baja una vida y la bola reaparece.
7. Generar y dibujar el grid de bloques (25 columnas x 7 filas, un color por fila). Prueba manual: recargar y ver las 7 filas de bloques coloreados.
8. Implementar la colisión bola-bloque: el bloque se marca `alive: false`, suma puntaje, reproduce `break-sound.mp3` y agrega una entrada a `explosions`. Prueba manual: romper un bloque y verificar que desaparece, sube el puntaje y suena el efecto.
9. Dibujar la animación de explosión con `EXPLOSION_FRAMES`/`drawFrame`, eliminando la entrada de `explosions` al cumplirse `EXPLOSION_DURATION`. Prueba manual: al romper un bloque se ve la animación antes de desaparecer del todo.
10. Implementar el HUD (puntaje, vidas, high score) sobre el canvas. Prueba manual: los valores del HUD se actualizan en tiempo real mientras se juega.
11. Implementar la pantalla de inicio: muestra el Top 5 de high scores y espera una tecla para iniciar/reiniciar. Prueba manual: al cargar la página se ve la pantalla de inicio; al presionar una tecla arranca el juego.
12. Implementar el reinicio automático al perder las 3 vidas o romper todos los bloques: guardar el score en `highScores` (si entra en el Top 5, persistiendo en `localStorage`) y volver a la pantalla de inicio con el estado reseteado. Prueba manual: perder todas las vidas o romper todos los bloques, y verificar que vuelve a la pantalla de inicio con el high score actualizado si corresponde.

## Criterios de aceptación

- [ ] El juego carga sin errores en la consola al abrir `index.html` en el navegador.
- [ ] Al cargar la página se muestra la pantalla de inicio con el Top 5 de high scores (vacío o con datos previos).
- [ ] Al presionar cualquier tecla en la pantalla de inicio, arranca la partida.
- [ ] El paddle se mueve con las flechas izquierda/derecha y con A/D, sin salir de los límites del canvas.
- [ ] La bola arranca en un ángulo aleatorio distinto en cada partida/reinicio.
- [ ] La bola rebota correctamente contra las paredes izquierda, derecha y superior.
- [ ] La bola rebota contra el paddle con un ángulo de salida que varía según el punto de impacto.
- [ ] Al golpear una pared o el paddle, se reproduce `ball-bounce.mp3`.
- [ ] El nivel inicial muestra 25 columnas x 7 filas de bloques, un color por fila.
- [ ] Al golpear un bloque, este desaparece, suma puntaje y se reproduce `break-sound.mp3`.
- [ ] Al romper un bloque se ve la animación de explosión correspondiente a su color antes de desaparecer del todo.
- [ ] El HUD muestra en todo momento el puntaje actual, las vidas restantes y el high score.
- [ ] Si la bola cae debajo del paddle, se resta una vida y la bola/paddle se reposicionan con un nuevo ángulo aleatorio.
- [ ] Al perder las 3 vidas, el juego guarda el puntaje en el Top 5 (si corresponde) y vuelve a la pantalla de inicio con el estado reseteado.
- [ ] Al romper todos los bloques, el juego guarda el puntaje en el Top 5 (si corresponde) y vuelve a la pantalla de inicio con el estado reseteado.
- [ ] El Top 5 de high scores persiste después de recargar la página (localStorage).
- [ ] No existe ninguna forma de pausar el juego.

## Decisiones

- **Sí:** control por teclado (flechas + A/D). Es más simple de implementar que mouse y alcanza para el MVP.
- **No:** control por mouse. Se puede sumar en otro spec si hace falta.
- **Sí:** un solo nivel con layout fijo (25x7 bloques, un color por fila). Múltiples niveles quedan para un spec futuro.
- **Sí:** 3 vidas fijas para el MVP.
- **Sí:** mismo puntaje para todos los colores de bloque. Simplifica el balance del juego; puntaje diferenciado puede sumarse después.
- **No:** power-ups. Fuera de alcance del MVP.
- **Sí:** high score persistido en `localStorage`, Top 5. Cubre la necesidad sin requerir backend.
- **No:** sincronización en la nube del high score. Overengineering para un MVP local.
- **Sí:** pantalla de inicio simple que muestra el Top 5 y espera una tecla. Sirve también como pantalla de reinicio.
- **No:** pantallas dedicadas de Game Over / Victoria. Al perder todas las vidas o romper todos los bloques, el juego guarda el score y vuelve directo a la pantalla de inicio.
- **No:** función de pausa. No es necesaria para el MVP.
- **Sí:** el ángulo de rebote en el paddle depende del punto de impacto. Se siente mejor y es el estándar del género (vs. reflejo simple).
- **Sí:** ángulo inicial de la bola aleatorio en cada partida/reinicio, para variar el gameplay.
- **Sí:** canvas de 800x600px, medida elegida por el usuario.
- **Sí:** aplanar `assets/assets/` → `assets/` (ignorando `__MACOSX/` y `.DS_Store`) y ubicar `index.html` en la raíz. Necesario para que la ruta relativa `assets/spritesheet-breakout.png` en `loadSpritesheet()` funcione sin modificar `spritesheet.js`.
- **Sí:** clave de `localStorage` versionada (`arkanoid:highscores:v1`). Permite migrar el formato del high score en el futuro sin romper compatibilidad con datos guardados.

## Riesgos

| Riesgo                                                              | Mitigación                                                                                                   |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `localStorage` deshabilitado o lleno (modo privado/restricciones)   | El juego sigue funcionando sin persistir el high score; se degrada a un Top 5 en memoria para esa sesión.     |
| Carga asíncrona del spritesheet antes de iniciar el loop de dibujo  | El loop de juego no arranca hasta que se ejecuta el callback de `loadSpritesheet`.                             |
| La bola atraviesa el paddle o un bloque a alta velocidad (tunneling) | Mantener la velocidad de la bola acotada a un valor razonable respecto al tamaño de paddle/bloques (32-16px). |
| Restricciones de autoplay de audio en el navegador                  | Los sonidos solo se disparan después de la interacción inicial del usuario (tecla para empezar), lo cual ya habilita audio en la mayoría de navegadores. |

## Lo que **no** está en este spec

- Múltiples niveles.
- Power-ups.
- Pausa del juego.
- Pantallas dedicadas de Game Over / Victoria.
- Puntaje diferenciado por color de bloque.
- Controles con mouse.
- Sonidos de game over/victoria.
- Aumento de dificultad/velocidad de la bola con el tiempo.
- Sincronización en la nube del high score.

Cada uno de estos, si se implementa, va en su propio spec.

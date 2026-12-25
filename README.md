# 🎣 Marea

Juego de pesca en primera persona en el navegador. Despiertas en tu choza, en una isla fija, pescas desde el muelle, consigues la barca para salir a mar abierto, cruzas bajo el Gran Arco hacia **El Abismo** y culminas tu viaje en **La Cueva del Rey**. Hay **60 especies capturables**: 24 en la Orilla, 24 en Mar Abierto, 11 en El Abismo y el legendario **Rey de la Marea**.

Proyecto 04 de la serie Three.js, desarrollado por Adam. Pensado para una gráfica dedicada de gama de entrada (Radeon R5 430).

## Cómo ejecutarlo

Desde la raíz `proyectos-three-js`:

```powershell
npm run dev
```

Abrir http://localhost:5173/proyectos/marea/ y pulsar `Ctrl + F5` si ves una versión antigua.

## El recorrido

1. Registra las 24 especies de La Orilla.
2. Duerme de noche (20:30 a 05:00): el farero te deja la barca.
3. Rema por el canal entre las rocas hasta los destellos de Mar Abierto, pulsa `E` y registra sus 24 especies.
4. Vuelve a dormir de noche tras completar Mar Abierto: desbloqueas El Abismo.
5. Usa `Tab` en la barca para fijar rumbo al Abismo, cruza bajo el Gran Arco y registra las 11 especies abisales hasta completar 59/59.
6. Al llegar a 59/59 se abre La Cueva del Rey al norte del Abismo. Entra en barca, usa un señuelo y captura al Rey de la Marea (60/60).
7. Abre el Cuaderno (`C`) para ver la última lámina registrada y, al cerrarlo, se reproduce la outro cinematográfica (~30 s) recorriendo toda la isla con los créditos y tus estadísticas.
8. Al terminar, el menú pasa a **Post-Game**: puedes seguir explorando y pescando en Orilla, Mar Abierto y El Abismo (con la cueva ya sellada para siempre) o volver a ver los créditos cuando quieras.

## Controles

| Acción | Control |
|---|---|
| Caminar y correr | `W` `A` `S` `D` o flechas, `Shift` |
| Interactuar | `E` |
| Remar y girar | `W` `S`, `A` `D` |
| Cambiar destino (barca) | `Tab` |
| Lámpara (6 modos) | `L` |
| Aparejo | `1` Fondo, `2` Bolla, `3` Señuelo |
| Lanzar, clavar y recobrar | Clic o `Espacio` |
| Recoger el señuelo | Clic derecho o `Q` |
| Tienda (pescando) | `T` |
| Cuaderno, guía y menú | `C`, `G`, `M` |
| Saltar la outro | `Esc`, `Espacio`, `Enter` o botón **Saltar** |

## Pesca

- **Fondo:** una veleta flota baja. No claves en los temblores; espera el hundimiento.
- **Bolla:** clava cuando el corcho se hunda.
- **Señuelo:** vista cenital. Mueve el señuelo cerca de las sombras, sacude con clic (Stop & Go) y clava cuando ataquen.

Cada especie pide aparejo, cebo y, a veces, una hora. Si nada puede picar, el juego avisa y no cobra el cebo.

De noche, encender la lámpara (`L`) acelera las picadas (+12% Orilla, +22% Mar Abierto, +28% El Abismo) y en La Cueva del Rey enciende un candil dorado sobre la poza incluso de día.

En la lucha, recobrar sube la tensión y soltar cede terreno. Lanzar más lejos da piezas más grandes.

En La Cueva del Rey solo sirve el señuelo (cualquier cebo de señuelo a cualquier hora) y te espera una única silueta dorada gigante: el Rey de la Marea.

## Equipo

| Nv | Alcance de caña | Carrete (freno / recobrado) | Sedal (aguante) | Zona |
|---|---|---|---|---|
| 1 | 15 m | 1,00 / 1,00 | 0,85 | Orilla |
| 2 | 24 m | 1,25 / 1,20 | 1,20 | Orilla |
| 3 | 27 m | 1,55 / 1,45 | 1,60 | Orilla |
| 4 | 29 m | 1,90 / 1,75 | 2,10 | Mar Abierto |
| 5 | 32 m | 2,25 / 2,05 | 2,55 | Mar Abierto |
| 6 | 34 m | 2,65 / 2,40 | 3,10 | Mar Abierto |
| 7 | 36 m | 3,10 / 2,80 | 3,70 | El Abismo |
| 8 | 38 m | 3,60 / 3,25 | 4,40 | El Abismo |

El tope es de 18 m en la Orilla, 34 m en Mar Abierto y 38 m en El Abismo y La Cueva del Rey. Los niveles 4–6 se venden con la barca y los 7–8 tras abrir El Abismo.

## Horas

| Momento | Horario |
|---|---|
| Alba | 05:00 a 08:00 |
| Día | 08:00 a 17:00 |
| Atardecer | 17:00 a 20:30 |
| Noche | 20:30 a 05:00 |
| Madrugada | 23:00 a 03:30 |

## Especies

### Orilla (24)

- **Bolla:** anchoa, sargo, lubina, caballa, sardina, boga, mújol, chopa, doncella.
- **Fondo:** salmonete, platija, faneca, corvina, pez escorpión, pez araña, raya de clavos, herrera.
- **Señuelo:** aguja, pejerrey, ballesta, palometa, anjova, espetón, dentón.

### Mar Abierto (24)

- **Bolla:** jurel, dorada, pámpano, breca, besugo, chicharro, pargo, samá.
- **Fondo:** congrio, calamar, bacalao, pez remo, gallineta, alfonsino, morena, gatuzo.
- **Señuelo:** melva, lampuga, pez volador, bonito, pez sierra, barracuda, serviola, pez vela.

### El Abismo (11)

- **Fondo:** abadejo, granadero, mero, rape, quimera, pez dragón, pez luna.
- **Señuelo:** atún, pez sable, marlín, tiburón azul.

### La Cueva del Rey (1)

- **Señuelo:** Rey de la Marea (60/60 — legendario, cualquier hora, cualquier señuelo).

## Gráficos

| Calidad | pixelRatio máx. | Divisiones del mar | Sombras |
|---|---|---|---|
| Baja | 1 | 72 | No |
| Media | 1,25 | 96 | 1024 |
| Alta | 1,5 | 128 | 2048 |

Sombras del sol y la luna, mar con espuma, niebla y color según la profundidad, el Abismo y la cueva del tragaluz dorado, grano en superficies, vegetación con viento y nubes con volumen. La resolución se adapta y puede bajar al 60 %.

## Guardado y audio

Autoguardado en `marea-save-v1`, con exportación e importación en `.json`. Si la partida no se puede leer, se aparta una copia en `marea-save-v1-danada`.

Sonido, música y efectos se ajustan en el menú. La música está en `audio/`, en formato `.ogg`.

## Estructura

- `main.js` conecta las piezas; `src/config.js` reúne los datos.
- `src/fishing/`: pesca y vista cenital de señuelo.
- `src/game/`: modos, bucle, progreso y guardado.
- `src/ui/`: paneles y cuaderno.
- `src/outro.js` y `styles/outro.css`: outro cinematográfica de ~30 s con créditos y estadísticas.
- `src/menu.js`: pantalla de inicio, pausa y modo Post-Game.
- `src/island/`: isla.
- `src/scene/`: cielo, mundo, luces, ruta y La Cueva del Rey, nubes, barca y `detail.js` (sombras, grano y viento).
- `src/water.js`, `daynight.js`, `lamp.js`, `life.js`, `wildlife.js` y `fish.js`: mar, ciclo del día, iluminación (6 modos), fauna y capturas.
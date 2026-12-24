# 🎣 Marea

Juego de pesca en primera persona en el navegador. Despiertas en tu choza, en una isla fija, pescas desde el muelle, consigues la barca y sales a mar abierto. Hay **48 especies**: 24 en la Orilla y 24 en Mar Abierto. El Abismo y el Rey de la Marea están pendientes.

Proyecto 04 de la serie Three.js. Pensado para una gráfica dedicada de gama de entrada (Radeon R5 430).

## Cómo ejecutarlo

Desde la raíz `proyectos-three-js`:

```powershell
npm run dev
```

Abrir `http://localhost:5173/proyectos/marea/` y pulsar `Ctrl + F5` si ves una versión antigua.

## El recorrido

1. Registra las 24 especies de la Orilla.
2. Duerme de noche (20:30 a 05:00): el farero te deja la barca.
3. Rema por el canal entre las rocas hasta los destellos de la ensenada y pulsa `E`.
4. Registra las 48.

## Controles

| Acción | Control |
|---|---|
| Caminar y correr | `W A S D` o flechas, `Shift` |
| Interactuar | `E` |
| Remar y girar | `W S`, `A D` |
| Aparejo | `1` Fondo, `2` Bolla, `3` Señuelo |
| Lanzar, clavar y recobrar | Clic o `Espacio` |
| Recoger el señuelo | Clic derecho o `Q` |
| Tienda (pescando) | `T` |
| Cuaderno, guía y menú | `C`, `G`, `M` |

## Pesca

- **Fondo:** una veleta flota baja. No claves en los temblores; espera el hundimiento.
- **Bolla:** clava cuando el corcho se hunda.
- **Señuelo:** vista cenital. Mueve el señuelo cerca de las sombras, sacude con clic y clava cuando ataquen.

Cada especie pide aparejo, cebo y, a veces, una hora. Si nada puede picar, el juego avisa y no cobra el cebo. En la lucha, recobrar sube la tensión y soltar cede terreno. Lanzar más lejos da piezas más grandes.

## Equipo

| Nv | Alcance de caña | Carrete (freno / recobrado) | Sedal (aguante) |
|---|---|---|---|
| 1 | 15 m | 1,00 / 1,00 | 0,85 |
| 2 | 24 m | 1,25 / 1,20 | 1,20 |
| 3 | 27 m | 1,55 / 1,45 | 1,60 |
| 4 | 29 m | 1,90 / 1,75 | 2,10 |
| 5 | 32 m | 2,25 / 2,05 | 2,55 |
| 6 | 34 m | 2,65 / 2,40 | 3,10 |

El tope es de 18 m en la Orilla y 34 m en Mar Abierto. Los niveles 4 a 6 se venden con la barca.

## Horas

Alba 05:00 a 08:00, día 08:00 a 17:00, atardecer 17:00 a 20:30, noche 20:30 a 05:00 y madrugada 23:00 a 03:30.

## Especies

**Orilla**
- Bolla: anchoa, sargo, lubina, caballa, sardina, boga, mújol, chopa, doncella.
- Fondo: salmonete, platija, faneca, corvina, pez escorpión, pez araña, raya de clavos, herrera.
- Señuelo: aguja, pejerrey, ballesta, palometa, anjova, espetón, dentón.

**Mar Abierto**
- Bolla: jurel, dorada, pámpano, breca, besugo, chicharro, pargo, samá.
- Fondo: congrio, calamar, bacalao, emperador, gallineta, alfonsino, morena, gatuzo.
- Señuelo: melva, lampuga, pez volador, bonito, pez sierra, barracuda, serviola, pez vela.

## Gráficos

| Calidad | pixelRatio máx. | Divisiones del mar | Sombras |
|---|---|---|---|
| Baja | 1 | 108 | No |
| Media | 1,25 | 144 | 1024 |
| Alta | 1,5 | 192 | 2048 |

Sombras del sol y la luna, mar con espuma y color según la profundidad, grano en superficies, vegetación con viento, nubes con volumen. La resolución se adapta y puede bajar al 60 %.

## Guardado y audio

Autoguardado en `marea-save-v1`, con exportación e importación en `.json`. Si la partida no se puede leer, se aparta una copia en `marea-save-v1-danada`. Sonido, música y efectos se ajustan en el menú. La música está en `audio/`, en formato `.ogg`.

## Estructura

- `main.js` conecta las piezas; `src/config.js` reúne los datos.
- `src/fishing/` pesca; `src/game/` modos, bucle y guardado; `src/ui/` paneles.
- `src/island/` isla; `src/scene/` cielo, mundo, luces, nubes, barca y `detail.js` (sombras, grano y viento).
- `src/water.js`, `daynight.js`, `life.js`, `wildlife.js` y `fish.js`: mar, ciclo del día, fauna y capturas.
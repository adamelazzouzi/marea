# 🎣 Marea

Juego de pesca en primera persona que corre en el navegador. **Despiertas en tu choza, en una isla que es siempre la misma para todo el mundo.** Caminas por la playa y el sendero hasta el muelle, te sientas en la silla con `E` —una cinemática te pone la caña en la mano— y pescas: lanzas, esperas la picada, peleas el pez y lo vendes. Con `E` te levantas y vuelves a la isla. Con el dinero mejoras la caña y el sedal, compras cebos y alcanzas zonas más profundas.

**No es infinito.** Hay **48 especies** disponibles: 24 en la Orilla, desde la silla del muelle, y 24 en Mar Abierto, desde la barca. **El Abismo y el Rey de la Marea llegan en la próxima actualización.**

Proyecto 04 de la serie Three.js: la isla, la choza, la barca y tres formas de pescar. Pensado para gráfica integrada.

## Cómo ejecutarlo

Desde la raíz del repositorio:

```powershell
cd C:\Users\gogoo\Desktop\proyectos-three-js
npm run dev
```

Abrir `http://localhost:5173/proyectos/marea/` y pulsar `Ctrl + F5` si ves una versión antigua.

## El recorrido

1. **La Orilla.** Pesca desde la silla hasta registrar sus 24 especies.
2. **La barca.** Vuelve a la choza y duerme de noche: el farero te la deja amarrada al muelle.
3. **Mar Abierto.** Sube con `E`, rema por el canal de boyas (roja a babor, verde a estribor) hasta el círculo azul y pulsa `E` para pescar.
4. **Todo completado.** Al registrar las 48 termina lo disponible por ahora.

La cama solo sirve de noche (20:30 – 05:00) y te despierta a las 05:30. Para volver a tierra, acércate al muelle con la barca y pulsa `E`.

## Controles

| Acción | Control |
|---|---|
| Caminar · correr | `W A S D` o flechas · `Shift` |
| Mirar | Ratón (clic para capturarlo, `Esc` para soltarlo) |
| Sentarte, dormir, subir o bajar de la barca, pescar | `E` |
| Remar · girar | `W S` · `A D` |
| Elegir aparejo | `1` Fondo · `2` Bolla · `3` Señuelo |
| Cargar y lanzar | Mantener clic o Espacio, y soltar |
| Clavar | Clic o Espacio durante la picada |
| Recobrar en la lucha | Mantener clic o Espacio |
| Recoger el sedal vacío | Clic durante la espera |
| Tienda | `T` (mientras pescas) |
| Cuaderno · Guía de pesca | `C` · `G` |
| Menú | `M` o ☰ |

## Los tres aparejos

| Aparejo | Cómo se pesca |
|---|---|
| 🪨 **Fondo** | Lanza y deja que el plomo baje el cebo hasta el lecho. En el agua verás una veleta oscura que flota muy baja: es tu único aviso. Aguanta los temblores. Si clavas en un toque falso, espantas al pez. Espera el hundimiento y entonces clava. |
| 🔴 **Bolla** | Lanza y vigila el corcho rojo y blanco flotando sobre la ola. Es el aparejo de toda la vida. Clava en cuanto el corcho se hunda con decisión. Si dudas, el pez lo suelta. |
| 🥄 **Señuelo** | Lanza y la cámara sube a una vista casi cenital de la zona. El puntero mueve la cucharilla por el agua; las sombras de los peces deambulan. Nada cerca de una sombra, sacude con clic, y cuando se lance a por él la cámara vuelve: clava rápido. |

Cada especie pide su aparejo y cada cebo solo vale para algunos. La lucha cambia: con fondo los tirones son más largos y duros, y con señuelo el pez salta y dispara la tensión.

## La lucha

Dos barras, **Tensión** y **Progreso**. Mantener recobra pero sube la tensión; soltar la baja, pero el pez gana terreno. Si la tensión llega al máximo se rompe el sedal. Cuando el equipo es inferior al que pide el pez, puede picar igual, pero pelea más duro.

## Zonas

| Zona | Desde | Techo de lanzamiento |
|---|---|---|
| 🏖 La Orilla | La silla del muelle | 18 m |
| 🌊 Mar Abierto | La barca, en el círculo | 34 m |
| 🕳 El Abismo | Próximamente | — |

## Equipo

Seis niveles por pieza. Los niveles 4–6 se venden cuando tienes la barca.

| Nv | 🎣 Caña | 🌀 Carrete (freno · recobrado) | 🧵 Sedal (aguante) |
|---|---|---|---|
| 1 | Caña de bambú, 17 m | Carrete de madera, ×1.00 · ×1.00 | Sedal viejo, 0.85 |
| 2 | Caña de fibra, 32 m · 100 🪙 | Carrete de latón, ×1.25 · ×1.20 · 90 🪙 | Sedal trenzado, 1.20 · 80 🪙 |
| 3 | Caña de carbono, 46 m · 340 🪙 | Carrete sellado, ×1.55 · ×1.45 · 300 🪙 | Sedal reforzado, 1.60 · 260 🪙 |
| 4 | Caña de grafito, 61 m · 700 🪙 | Carrete de bronce, ×1.90 · ×1.75 · 650 🪙 | Sedal de nailon, 2.10 · 600 🪙 |
| 5 | Caña compuesta, 68 m · 1400 🪙 | Carrete blindado, ×2.25 · ×2.05 · 1350 🪙 | Sedal de acero, 2.55 · 1250 🪙 |
| 6 | Caña del farero, 75 m · 2600 🪙 | Carrete del farero, ×2.65 · ×2.40 · 2600 🪙 | Sedal del abismo, 3.10 · 2400 🪙 |

## Cebos

| Cebo | Precio por lanzamiento | Aparejos | Caña mínima |
|---|---|---|---|
| 🍞 Pan | gratis | Bolla | Nv1 |
| 🪱 Lombriz | 3 🪙 | Bolla, Fondo | Nv1 |
| 🐚 Mejillón | 4 🪙 | Fondo | Nv1 |
| 🦀 Cangrejo | 7 🪙 | Fondo | Nv2 |
| 🦐 Gamba | 10 🪙 | Bolla, Fondo | Nv2 |
| 🐟 Trozo de sardina | 8 🪙 | Fondo | Nv2 |
| 🥄 Cucharilla | 9 🪙 | Señuelo | Nv2 |
| 🪝 Pez vinilo | 14 🪙 | Señuelo | Nv3 |
| 🐦 Popper | 16 🪙 | Señuelo | Nv3 |
| 💡 Señuelo luminoso | 20 🪙 | Señuelo, Fondo | Nv3 |

## Las ventanas del día

| Ventana | Horas |
|---|---|
| 🌅 Alba | 05:00 – 08:00 |
| ☀️ Día | 08:00 – 17:00 |
| 🌇 Atardecer | 17:00 – 20:30 |
| 🌙 Noche | 20:30 – 05:00 |
| 🌌 Madrugada | 23:00 – 03:30 |

La ventana, el cebo y el aparejo deciden qué puede picar. Si ninguna especie encaja con bolla o fondo, el juego saca igualmente una de la zona.

## Las especies

### 🏖 La Orilla (24)

| Pez | Ventana | Aparejo | Cebos | Tamaño | Rareza |
|---|---|---|---|---|---|
| Anchoa | 🌗 Siempre | Bolla | 🍞 🪱 | 8–16 cm | Común |
| Sargo | 🌗 Siempre | Bolla | 🍞 🪱 | 15–32 cm | Común |
| Lubina | 🌗 Siempre | Bolla | 🍞 🪱 🦐 | 25–55 cm | Común |
| Caballa | ☀️ Día | Bolla | 🍞 🪱 | 20–42 cm | Común |
| Salmonete | 🌅 Alba | Fondo | 🪱 🐚 | 12–25 cm | Común |
| Sardina | 🌗 Siempre | Bolla | 🍞 | 10–20 cm | Común |
| Boga | ☀️ Día | Bolla | 🍞 🪱 | 18–35 cm | Común |
| Platija | 🌗 Siempre | Fondo | 🪱 🦀 | 25–45 cm | Poco común |
| Faneca | 🌇 Atardecer | Fondo | 🪱 🐚 | 15–28 cm | Poco común |
| Pez Aguja | 🌇 Atardecer | Señuelo | 🥄 | 40–75 cm | Poco común |
| Corvina | 🌙 Noche | Fondo | 🐟 🦀 | 35–70 cm | Poco común |
| Pez Escorpión | 🌙 Noche | Fondo | 🪱 🦀 | 15–30 cm | Raro |
| Pez Araña | 🌌 Madrugada | Fondo | 🐟 🪱 | 20–38 cm | Raro |
| Raya de Clavos | 🌅 Alba | Fondo | 🐟 🦀 | 45–90 cm | Raro |
| Mújol | ☀️ Día | Bolla | 🍞 🪱 | 20–45 cm | Común |
| Chopa | 🌇 Atardecer | Bolla | 🍞 | 18–35 cm | Común |
| Doncella | ☀️ Día | Bolla | 🪱 🦐 | 12–22 cm | Raro |
| Herrera | 🌗 Siempre | Fondo | 🪱 🐚 | 15–30 cm | Común |
| Pejerrey | 🌅 Alba | Señuelo | 🥄 | 20–38 cm | Común |
| Pez Ballesta | 🌇 Atardecer | Señuelo | 🥄 | 25–50 cm | Poco común |
| Palometa | 🌇 Atardecer | Señuelo | 🥄 | 30–60 cm | Poco común |
| Anjova | 🌅 Alba | Señuelo | 🥄 | 40–75 cm | Poco común |
| Espetón | 🌇 Atardecer | Señuelo | 🥄 🪝 | 50–95 cm | Raro |
| Dentón | 🌙 Noche | Señuelo | 🪝 | 35–70 cm | Raro |

### 🌊 Mar Abierto (24)

| Pez | Ventana | Aparejo | Cebos | Tamaño | Rareza |
|---|---|---|---|---|---|
| Melva | 🌗 Siempre | Señuelo | 🥄 🪝 | 30–55 cm | Común |
| Lampuga | 🌗 Siempre | Señuelo | 🥄 🐦 | 50–95 cm | Común |
| Jurel | 🌙 Noche | Bolla | 🦐 🪱 | 25–48 cm | Poco común |
| Pez Volador | 🌅 Alba | Señuelo | 🐦 🥄 | 18–32 cm | Poco común |
| Dorada | ☀️ Día | Bolla | 🦐 🐚 | 30–58 cm | Poco común |
| Bonito | 🌅 Alba | Señuelo | 🐦 🪝 | 45–80 cm | Poco común |
| Congrio | 🌙 Noche | Fondo | 🐟 🦐 | 50–95 cm | Poco común |
| Calamar | 🌙 Noche | Fondo | 💡 🐟 | 25–50 cm | Poco común |
| Bacalao | 🌌 Madrugada | Fondo | 🐟 💡 | 50–100 cm | Poco común |
| Pez Sierra | 🌇 Atardecer | Señuelo | 🪝 🥄 | 60–110 cm | Raro |
| Barracuda | ☀️ Día | Señuelo | 🪝 🐦 | 70–130 cm | Raro |
| Serviola | 🌌 Madrugada | Señuelo | 🪝 💡 | 90–150 cm | Raro |
| Emperador | 🌙 Noche | Fondo | 💡 🐟 | 120–220 cm | Raro |
| Pez Vela | ☀️ Día | Señuelo | 🐦 💡 | 140–240 cm | Muy raro |
| Pámpano | ☀️ Día | Bolla | 🦐 | 40–80 cm | Poco común |
| Breca | 🌙 Noche | Bolla | 🦐 🪱 | 20–40 cm | Común |
| Besugo | 🌙 Noche | Bolla | 🦐 🪱 | 25–50 cm | Poco común |
| Chicharro | 🌙 Noche | Bolla | 🦐 | 30–60 cm | Común |
| Pargo | 🌙 Noche | Bolla | 🦐 | 40–90 cm | Raro |
| Samá | 🌇 Atardecer | Bolla | 🦐 | 35–75 cm | Raro |
| Gallineta | 🌇 Atardecer | Fondo | 🦐 🐟 | 20–40 cm | Común |
| Alfonsino | 🌙 Noche | Fondo | 🐟 | 30–60 cm | Poco común |
| Morena | 🌙 Noche | Fondo | 🐟 | 60–120 cm | Raro |
| Gatuzo | 🌌 Madrugada | Fondo | 🐟 💡 | 40–80 cm | Poco común |

## El cuaderno y la guía

`C` abre el cuaderno de campo: progreso, buscador, filtros por zona, estado, hora y aparejo, orden y ficha de cada pez. `G` abre la guía del farero, que explica los aparejos, el equipo y los cebos.

La primera captura de cada especie paga ×2, y lo que aún no has registrado pesa ×2,2 en la tirada.

## El tiempo y la luna

Un día completo dura 5 minutos en Normal y 2,5 en Rápido. Se empieza a las 18:00. De la hora sale todo: cielo, niebla, mar, luces, nubes, faroles (también los de la choza y el sendero), estrellas y el haz del faro, que suena su campana cuando barre la cala. La luna tiene trayectoria propia y es un disco con mares, cráteres, fase y halo. De noche aparece el plancton bioluminiscente.

## Audio

Tres niveles: silencio global, 🎵 música y 🔊 efectos/ambiente (mar, gaviotas, **pasos según el suelo**, campana, chapuzones, lucha, interfaz). Se ajustan en 🎚️ y en el menú, y se guardan en `marea-sound`. Efectos sintetizados con WebAudio; música en `audio/`, en bucle, con fundidos y pausa real.

## Gráficos y rendimiento

| Calidad | pixelRatio máximo | Divisiones del mar | Gotas |
|---|---|---|---|
| Baja | ×1 | 72 | 32 |
| Media | ×1,25 | 96 | 48 |
| Alta | ×1,5 | 128 | 64 |

La resolución interna se adapta al rendimiento y puede bajar hasta el 60 %. El HUD muestra los FPS y, cuando ha bajado, el porcentaje. Sin mapas de sombras ni postprocesado.

## Guardado

- **Autoguardado** periódico y en los momentos clave, en `marea-save-v1`.
- Guarda monedas, equipo, cuaderno, hitos, barca y dónde estás.
- Se puede **exportar e importar** en `.json`, con validación. El guardado depende del puerto.

## Música

Las dos pistas se copian de Ciudad (no se incluyen en el repositorio):

```powershell
copy proyectos\ciudad\audio\musica-menu.mp3 proyectos\marea\audio\musica-menu.mp3
copy proyectos\ciudad\audio\musica-juego.mp3 proyectos\marea\audio\musica-juego.mp3
```

Si faltan, el juego funciona igual.

## Estructura

```
proyectos/marea/
├── index.html          Página, HUD y capas de modo (cine, fundido, avisos)
├── main.js             Crea las piezas y las conecta
├── README.md
├── docs/               Contexto del proyecto
├── audio/              Las dos músicas (.mp3)
├── styles/
│   ├── base.css        Estilos base
│   ├── hud.css         HUD
│   ├── modals.css      Paneles y ventanas
│   ├── journal.css     Cuaderno de campo
│   ├── guide.css       Guía de pesca
│   └── responsive.css  Ajustes según la pantalla
└── src/
    ├── config.js       Calidad, olas, mundo, ventanas, zonas, equipo, especies
    ├── boat.js         La barca: navegar y fondear
    ├── geometry.js     Piezas con color por vértice, listas para fusionar
    ├── island.js       Monta la isla
    ├── island/
    │   ├── terrain.js      Forma del terreno
    │   ├── hut.js          La choza
    │   ├── props.js        Objetos de la isla
    │   └── vegetation.js   Vegetación con semilla fija
    ├── scene.js        Renderer y montaje de la escena
    ├── scene/
    │   ├── sky.js          Cielo
    │   ├── world.js        Muelle, faro, rocas y montañas
    │   ├── lights.js       Luces y halos
    │   └── ambient.js      Nubes y barca
    ├── fishing.js      Máquina de estados de pesca
    ├── fishing/
    │   ├── tackle.js       Caña, corcho, sedal, anillo y trayectoria
    │   ├── aim.js          Apuntar y cargar
    │   ├── bite.js         Caída al agua, espera y picada
    │   ├── fight.js        Enganche y lucha
    │   ├── lureview.js     Vista cenital del señuelo
    │   ├── catch.js        El pez salta hacia la cámara
    │   └── input.js        Ratón y Espacio al pescar
    ├── game/
    │   ├── state.js        Estado de la partida y la sesión
    │   ├── loop.js         Bucle principal
    │   ├── modes.js        Sentarse, levantarse y dormir
    │   ├── input.js        Teclado, clic y guardado al salir
    │   ├── panels.js       Menú, final, calidad y audio
    │   ├── progress.js     Monedas, capturas y HUD
    │   └── saving.js       Guardar, importar y partida nueva
    ├── ui.js           Interfaz: une las piezas de ui/
    ├── ui/
    │   ├── collection.js   Cuaderno de especies
    │   ├── fishingHud.js   Potencia, zona, lucha y tarjeta
    │   ├── sailingHud.js   HUD de navegación
    │   ├── guide.js        Guía de pesca
    │   ├── audioPanel.js   Panel de audio y botón de sonido
    │   └── format.js       Utilidades de formato
    ├── player.js       Primera persona: pointer lock, movimiento, pasos
    ├── cinema.js       Cinemáticas y fundido de dormir
    ├── water.js        Mar por shader
    ├── daynight.js     Ciclo de día y noche
    ├── life.js         Boyas, gaviotas, sombras de peces
    ├── wildlife.js     Peces que saltan y plancton
    ├── particles.js    Salpicaduras y anillos
    ├── fish.js         Modelos, filtros y tiradas
    ├── shop.js         Tienda del farero
    ├── menu.js         Inicio y pausa
    ├── ending.js       Pantalla de final
    ├── splash.js       Pantalla de carga
    ├── save.js         Guardar, validar, exportar, importar
    ├── audio.js        Efectos y ambiente sintetizados
    └── music.js        Las dos músicas
```

## Ideas técnicas que demuestra

- **Los datos mandan, los gráficos obedecen.** La partida son números, una tabla de especies, la hora y una pose.
- **Un mapa, una función.** La misma altura analítica dibuja el terreno y resuelve las colisiones: los pies pisan exactamente lo que se ve, sin mallas de colisión aparte.
- **Colisiones híbridas.** Círculos para lo redondo (árboles, postes), cajas para lo recto (paredes, muebles), resueltas eje a eje para deslizar por las paredes. Las cajas siempre con `x0 < x1`.
- **Pointer lock con dos regímenes.** Andando el ratón se captura (Esc lo suelta y avisa); sentado se apunta con la posición del cursor, como siempre. El menú solo con M, y nunca durante una cinemática.
- **Cinemáticas como trabajos de cámara.** Interpolación con suavizado y slerp de cuaterniones entre dos poses; el reloj y la entrada se congelan mientras duran.
- **HUD por modo.** Un `data-mode` en el body decide qué paneles existen; nada de mostrar/ocultar a mano desde diez sitios.
- **Una función, dos mundos.** El GLSL de las olas se genera desde la tabla de la CPU, y ahora la fase se calcula en coordenadas de mundo en ambos lados.
- **Filtros duros frente a pesos, balística, máquina de estados anidada, sesgo de colección, audio de tres niveles, validación con reparación de coherencia:** todo lo del bucle original sigue intacto.
# 🎣 Marea

Juego de pesca en primera persona en el navegador (**versión final**). Despiertas en tu choza, en una isla fija, pescas desde el muelle, ayudas a Tomás el farero a armar tu barca para salir a mar abierto, cruzas bajo el Gran Arco hacia **El Abismo** y culminas tu viaje en **La Cueva del Rey**. Hay **36 especies capturables**: 12 en la Orilla, 12 en Mar Abierto, 11 en El Abismo y el legendario **Rey de la Marea**.

Desarrollado por Adam, pensado para jugar en solitario o con amigos (guardado local y exportación `.json`), y calibrado para gráficas modestas (Radeon R5 430 o similar).

## Cómo ejecutarlo

```bash
npm run dev
```

## El recorrido

1. Registra las **12 especies** de **La Orilla**.
2. Visita el **mirador** o duerme en la **choza** para hacer avanzar la historia.
3. **Tomás el farero** atraca en el muelle: habla con él, tala **5 árboles**, pica **4 piedras** y vuelve para construir tu barca.
4. Rema por el canal entre las rocas hasta **Mar Abierto**, pulsa `E` y registra sus **12 especies**.
5. Vuelve al **muelle del farero** (usa `Tab` para fijar rumbo) y habla con Tomás para que te instale un **motor** capaz de atravesar fácilmente la corriente bidireccional del Abismo.
6. Cruza bajo el Gran Arco hacia **El Abismo** y registra las **11 especies** abisales (35/35). Si te acercas al límite del mapa verás merodear un **gran tiburón blanco** bajo las olas; si te sales demasiado, te atacará.
7. Vuelve con Tomás para recibir el **tótem dorado**. Con el motor puedes entrar ya en **La Cueva del Rey** al norte del Abismo; una vez dentro, pulsa `E` para lanzar el tótem al agua, despertarla de dorado y capturar al **Rey de la Marea** (36/36) con señuelo.
8. Regresa con Tomás al muelle del farero para ver la **outro cinematográfica completa** (~30 s, no se puede saltar) recorriendo la isla y brindando junto a la hoguera al atardecer.
9. Al terminar la outro, se borra el autoguardado y el juego vuelve a la pantalla de inicio con **Empezar de nuevo**, que abre el menú limpio de **Nueva partida** e **Importar partida**.

## Controles

| Acción | Control |
|---|---|
| Caminar y correr | `W` `A` `S` `D` o flechas, `Shift` |
| Interactuar / lanzar tótem | `E` |
| Remar / navegar y girar | `W` `S`, `A` `D` |
| Cambiar destino (barca) | `Tab` |
| Lámpara (6 modos) | `L` |
| Aparejo | `1` Fondo, `2` Bolla, `3` Señuelo |
| Lanzar, clavar y recobrar | Clic o `Espacio` |
| Recoger el señuelo | Clic derecho o `Q` |
| Tienda (pescando) | `T` |
| Cuaderno, saltar tutorial y menú | `C`, `K`, `M` |

## Especies (36)

### Orilla (12)
- **Bolla:** anchoa, sargo, lubina, caballa.
- **Fondo:** salmonete, platija, faneca, corvina, pez escorpión, raya de clavos.
- **Señuelo:** pez aguja, dentón.

### Mar Abierto (12)
- **Bolla:** jurel, dorada.
- **Fondo:** congrio, calamar, bacalao, pez remo.
- **Señuelo:** melva, lampuga, pez volador, bonito, barracuda, pez vela.

### El Abismo (11)
- **Fondo:** abadejo, granadero, mero, rape, quimera, pez dragón, pez luna.
- **Señuelo:** atún, pez sable, marlín, tiburón azul.

### La Cueva del Rey (1)
- **Señuelo:** Rey de la Marea (36/36 — legendario, cualquier hora, cualquier señuelo).

## Guardado y audio

Autoguardado local en `marea-save-v1`, con exportación e importación en `.json`. Si el archivo no se puede leer, se guarda copia en `marea-save-v1-danada`. Al finalizar la outro completa, la partida guardada se limpia para empezar de cero (exporta tu `.json` antes si quieres conservar un recuerdo).

El menú e intro reproducen música desde `audio/` (`.ogg`); durante la partida suena el ambiente costero procedural en tiempo real (oleaje, gaviotas, grillos, lluvia lejana y hoguera).
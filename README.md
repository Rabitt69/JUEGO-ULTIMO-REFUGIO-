# ÚLTIMO REFUGIO · MODO SUPERVIVENCIA

## Inicio
1. Descomprime el ZIP.
2. En Windows ejecuta `INICIAR.bat`; en Linux/macOS ejecuta `iniciar.sh`.
3. En el menú selecciona uno de los tres mapas.
4. Elige la dificultad.
5. Pulsa **INICIAR PARTIDA**.

## Mapas disponibles
- **Bosque:** conserva el escenario original del proyecto.
- **Fábrica abandonada:** `assets/models/environments/abandoned_factory_hall_scan.glb`.
- **Estación de metro:** `assets/models/environments/abandoned_metro_station_backrooms_subway.glb`.

Cada mapa es una partida independiente. No hay historia ni transición automática entre mapas. Cada partida contiene ocho oleadas; la última incluye al infectado alfa.

## Modelos de infectados
- Infectado normal: `assets/models/zombie_normal.glb`.
- Corredor: utiliza la animación `run` del nuevo modelo y tiene una velocidad de desplazamiento aumentada.
- Mutante: `assets/models/parasite_zombie.glb`, con carrera, reposo y ataque; conserva el tamaño configurado del mutante anterior (aprox. 30 cm más alto que el jugador).
- Los modelos anteriores de estilo Minecraft y el antiguo GLB del mutante fueron retirados. La hitbox de los tres modelos nuevos se ajustó para quedar más ceñida al cuerpo. En esta versión no están activos los coleccionables ni el selector de variantes.

## Controles
- `WASD`: moverse.
- Ratón: mirar.
- Clic izquierdo: disparar/atacar.
- `R`: recargar.
- `Shift`: correr.
- `Espacio`: saltar.
- `C`: agacharse.
- `E`: iniciar la siguiente oleada.
- `1–5`: cambiar arma.
- `B`: abrir/cerrar tienda.
- `M`: silenciar audio.
- `F3`: mostrar rendimiento.

## Estructura técnica
- `js/config/maps.js`: definición de mapas, spawn y límites.
- `js/world/zones/selectableMaps.js`: precarga, transformación y suelo de los mapas GLB.
- `js/world/zones/forest.js`: escenario original del bosque.
- `js/world/buildZone.js`: carga del mapa seleccionado.
- `js/systems/collectibles.js`: aparición y recogida de coleccionables.
- `js/world/collisionGrid.js` + `js/config/collisionData.js`: colisión de fábrica y metro (jugador y zombis). Los zombis rodean paredes y maquinaria con un campo de flujo hacia el jugador.
- `tools/generar_colision.py`: regenera `collisionData.js` a partir de los GLB si se mueven o sustituyen los mapas (necesita Python 3 con numpy y scipy).
- `js/systems/striderEasterEgg.js`: presencia ambiental exclusiva del bosque.
- `js/systems/waves.js`: oleadas independientes por mapa.

- El mapa 2 (Fábrica abandonada) fue actualizado con una versión GLB de mayor calidad visual.


## V4
- Jefe: fases 100–70%, 70–30%, 30–0%; grupos de 12, 20 y 30 infectados.
- Los modelos de infectados y mutante fueron sustituidos por GLB animados.
- Mercader: GLB sin esqueleto; se conserva la pose original y el saludo de inclinación.
- Verificación de sintaxis, sin prueba visual en navegador.

## Cambios V6
- Exterior de los mapas interiores (fábrica y metro): sin cielo, fondo y niebla de un color liso oscuro (`backdrop` en `js/config/maps.js`) y un suelo oscuro de seguridad bajo el mapa para que no se vea el vacío por huecos del escaneo.
- Los disparos y golpes ya no atraviesan paredes (`js/systems/combat.js`, usa `lineClear` de la colisión).
- Mercader: tarjetas con iconos, etiquetas, estadísticas del arsenal y colores por tema (`css/shop.css`, `js/ui/shop.js`).
- Menú: selector de interfaz (4 temas, tamaño del HUD, viñeta) guardado en el navegador (`js/ui/theme.js`).
- Correcciones: mercader sin objetos nuevos por fotograma, textura/etiqueta liberadas al cambiar de mapa, referencia al mercader anterior limpiada.

## Cambios V12d
- Jefe final: ahora es el Tank de Left 4 Dead (`assets/models/tank_boss.glb`, CC BY 4.0; créditos en el menú). Sustituye al modelo anterior, cuyo archivo se ha eliminado. Se configura en `js/config/models.js` (`boss`): `height` cambia su tamaño, `hitScale` el volumen de impacto y `clips.attack.from/to` el tramo del puñetazo.
- Jefe: al cambiar de fase (y al morir) cae con la animación de tropiezo del Tank, se queda tumbado durante el descanso de 10 s y se levanta al empezar la fase siguiente (clip `tank_stumble`, parámetros `downHold`, `downRiseFrom` y `downRiseAt` en `js/config/models.js`; lógica en `js/models/characters/zombieGLBAnim.js`).
- Escopeta SAPS-12: daño por disparo 18 → 78 (antes ~32 de impacto directo) y alcance limitado a 12 m (antes el impacto directo no tenía límite); el daño en área baja de 10 a 6 m. Ajustes en `js/config/weapons.js` (`damage`, `range`, `splash`); el límite se aplica en `js/systems/combat.js`. El catálogo de la tienda muestra el alcance.
- Tienda: el francotirador (.50 CAL) cuesta 600 créditos en vez de 350 (`unlockCost` en `js/systems/shop.js`). El precio de su munición y de sus mejoras no cambia.
- Sin prueba visual en navegador: si el Tank aparece de otro tamaño o mal apoyado en el suelo, ajusta `height` y `sourceBox` en `js/config/models.js`.



Corrección del Parasite Zombie: se aplica un giro local de 180° (`rotationY: Math.PI`) para que su frente coincida con la dirección de movimiento del juego (+Z). La orientación de movimiento de la IA no se modifica.

Corrección del zombi Parasite invisible: `centerXZ` en `js/models/characters/zombieGLB.js` restaba el centro en coordenadas locales; con `rotationY: Math.PI` el modelo se desplazaba ~110 m y no se veía. Ahora se resta el centro en el espacio del padre.

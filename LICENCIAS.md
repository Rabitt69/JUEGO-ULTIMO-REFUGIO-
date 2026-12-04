# Licencias y créditos de los recursos (RNF-06)

Resumen de `js/config/credits.js` (que es lo que se muestra en el juego: menú → CRÉDITOS Y LICENCIAS).
**Completa autor, origen y licencia de cada modelo con los datos de la página de la que lo descargaste.**

## Propio (sin derechos de terceros)
- Código del juego, mundo 3D y zombis de respaldo (generados por código).
- Todos los sonidos (sintetizados con Web Audio).
- Modelos de respaldo sencillos generados por código.

## Librerías
- Three.js r160 — MIT — https://threejs.org

## Modelos 3D (.glb) subidos por el equipo — licencia POR CONFIRMAR
| Recurso | Archivo | Autor / origen | Licencia | Observaciones |
|---|---|---|---|---|
| Infectado normal | `models/zombie_normal.glb` | POR CONFIRMAR | POR CONFIRMAR | Modelo con caminar, carrera, reposo y ataque |
| Mutante Parasite Zombie | `models/parasite_zombie.glb` | blam · https://sketchfab.com/3d-models/parasite-zombie-6fb74113857d4d47af9766eab4ab64a4 | CC BY 4.0 (atribución obligatoria) | Modelo «Parasite Zombie»; se usan clips Mixamo integrados. |
| Corredor rápido | `models/zombie_fast.glb` | POR CONFIRMAR | POR CONFIRMAR | Modelo con carrera, reposo y ataque |
| Escupidor | `models/zombie_hazmat.glb` | POR CONFIRMAR | POR CONFIRMAR | |
| Bruto | `models/zombie_scream.glb` | POR CONFIRMAR | POR CONFIRMAR | |
| Tank (jefe final) | `models/tank_boss.glb` | NO DONT EAT ME CASEOH (Ferris wheel) · https://sketchfab.com/3d-models/left-4-dead-tank-rig-8c3b5b7c669e47aaa7adfa1d597b350f | CC BY 4.0 (atribución obligatoria) | «Left 4 Dead Tank Rig», adaptado (sin LODs, 4 animaciones, texturas 1024 px). Personaje de Valve: la licencia es la del autor del modelo, no la de Valve. Para uso comercial, sustituir o poner `enabled: false` en el jefe (`js/config/models.js`). |
| Pistola FPS | `models/weapons/fps_character_animation_pack_pistol.glb` | POR CONFIRMAR | POR CONFIRMAR | Paquete FPS con manos y animaciones |
| AK-47 FPS | `models/weapons/fps_character_animation_pack_ak-47.glb` | POR CONFIRMAR | POR CONFIRMAR | Paquete FPS con manos y animaciones |
| SAPS-12 FPS | `models/weapons/fps_character_animation_pack_saps-12.glb` | POR CONFIRMAR | POR CONFIRMAR | Paquete FPS con manos y animaciones |
| .50 CAL FPS | `models/weapons/fps_50cal.glb` | POR CONFIRMAR | POR CONFIRMAR | Modelo FPS con brazos y animación incluida |

Nota: para reducir la descarga, las texturas de los cuatro GLB FPS se redimensionaron de 1024 a 512 px; se conservaron la geometría y los clips de animación. Antes de distribuir o publicar el juego, confirma autor, origen y licencia de cada recurso y completa los créditos correspondientes.


## Modelos sustituidos
- Los modelos de estilo Minecraft `models/collectibles/zombie_collectible.glb` y `models/collectibles/mutant_zombie.glb` fueron retirados del proyecto.
- El antiguo `models/zombie_mutant.glb` fue sustituido por `models/parasite_zombie.glb` (blam, CC BY 4.0).

- `models/easter-eggs/strider_easter_egg.glb`: modelo GLB proporcionado por el usuario para el easter egg ambiental.

- `models/weapons/knife_animated.glb`: modelo de cuchillo animado proporcionado por el usuario para el arma cuerpo a cuerpo del videojuego.


- `models/environments/abandoned_factory_hall_scan.glb`: mapa de fábrica abandonada proporcionado por el usuario.
- `models/environments/abandoned_metro_station_backrooms_subway.glb`: mapa de estación de metro proporcionado por el usuario.

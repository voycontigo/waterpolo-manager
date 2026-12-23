# Waterpolo Manager (H2O POLO MANAGER)

Juego de gestión de waterpolo para Android con partidos en 3D. Eres el entrenador: tácticas, cambios, tiempos muertos y una carrera con liga, copa, mercado, cantera y directiva.

## Estructura
- `app/src/main/assets/` – el juego (HTML + JavaScript + Three.js r149)
  - `sim.js` motor del partido (reglas, IA, exclusiones, penaltis, superioridad 6×5)
  - `gfx.js` gráficos 3D y escenarios (pabellón, piscina exterior, playa, nocturna)
  - `sfx.js` sonido sintetizado (Web Audio)
  - `game.js` partido en 3D, cámara, panel táctico, repeticiones, resumen
  - `meta.js` clubes, competiciones, carrera y guardado
  - `ui.js` menús y pantallas de gestión
- `android/` – envoltorio Android (WebView a pantalla completa) y recursos
- `tests/` – pruebas sin interfaz con Node (`node tests/test_ui.js`, etc.; ejecutar desde la carpeta de assets)
- `tools/build.sh` – compilación de la APK con aapt, dalvik-exchange, zipalign y apksigner

## Probar en el navegador
Abre `app/src/main/assets/index.html`.

## Nota
Uso personal: contiene nombres de clubes reales. Antes de publicarlo habría que cambiarlos por ficticios.

## Créditos

- Modelo de jugador: *Universal Base Characters* de Quaternius (licencia CC0), adaptado con `tools/build_player3.py` (adelgazado a complexión de nadador, sin ropa interior pintada, con gorro y bañador propios).

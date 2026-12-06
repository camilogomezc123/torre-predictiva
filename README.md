# Torre de Gestión UCI CDO

Simulador educativo de trayectorias clínicas, ocupación, traslados, costos y seguimiento PosUCI. Los casos de demostración usan códigos, no nombres. Las capacidades, los costos unitarios, el presupuesto y los desenlaces simulados no deben usarse para tomar decisiones clínicas ni como datos institucionales.

## Abrir en Visual Studio Code

1. Clona este repositorio y abre la carpeta con **Archivo → Abrir carpeta**.
2. Instala o habilita **Node.js 22 o superior**. No hay dependencias que instalar.
3. Selecciona **Ejecutar y depurar → Torre UCI (Chrome)** o **Torre UCI (Edge)** y pulsa **F5**. Puedes poner puntos de interrupción en `src/app.js`.
4. Si prefieres usar la terminal, ejecuta `npm start` y abre **http://127.0.0.1:4173**. Para revisar cambios, ejecuta `npm test`.

| Archivo | Qué editar |
| --- | --- |
| `index.html` | Pestañas, formularios y estructura de la interfaz |
| `src/styles.css` | Apariencia y adaptación a pantallas |
| `src/app.js` | Casos sintéticos, hospital 3D, flujos y cálculos |
| `tests/transfer.test.cjs` | Regresión del traslado S01 y liberación de cama |
| `.vscode/` | Configuración de ejecución y depuración |

Para probar el recorrido, abre la vista del hospital, pulsa **Jugar el traslado**, reserva una habitación y confirma la recepción. La cama de UCI se libera solo al confirmar.

No subas exportaciones de SIIS, historias clínicas, archivos financieros internos ni credenciales. Este proyecto no está conectado con servicios institucionales.

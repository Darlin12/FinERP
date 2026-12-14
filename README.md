# FinERP

Vista preliminar de un ERP financiero: inicio de sesión, resumen, movimientos, presupuestos y reportes. Las cifras son ficticias.

## Probar en tu computadora

Necesitas Node.js 22 o posterior. Clona o descarga el repositorio, entra a la carpeta y ejecuta:

```sh
npm start
```

Abre <http://127.0.0.1:5137>. No necesitas ejecutar `npm install` ni instalar .NET. Si el puerto está ocupado, en macOS/Linux puedes arrancar con `PORT=5138 npm start`.

- Correo de demostración: `demo@finerp.example`
- Contraseña de demostración: `FinERP-Demo24`

Prueba un acceso válido, uno incorrecto, la navegación entre módulos y el cierre de sesión. Para correr las pruebas automatizadas: `npm test`.

La aplicación usa HTML, CSS y JavaScript en el navegador y Node.js en el servidor. Las sesiones se guardan en memoria y se borran al reiniciar. El servidor solo escucha en la propia computadora. La cuenta es de demostración; no despliegues este proyecto como sistema financiero real.

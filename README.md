# FinERP — prototipo de la Unidad 1, tema 5

Vista preliminar de un ERP financiero. Incluye autenticación local con ASP.NET Core Identity, entidad de usuario persistida en SQLite, cookie de sesión y tres módulos con datos ficticios.

## Ejecutar en Visual Studio Community (Windows)
1. Instala la carga de trabajo **Desarrollo de ASP.NET y web** con el SDK de .NET 8.
2. Abre `FinERP.csproj`. Restaura los paquetes NuGet y ejecuta el proyecto.
3. Abre la URL local que se indique. La base de datos de prueba se crea al iniciar.

## Ejecutar desde terminal (macOS, Windows o Linux)
Con el SDK de .NET 8 instalado, desde la carpeta del proyecto:

```sh
dotnet run --urls http://127.0.0.1:5137
```

Abre http://127.0.0.1:5137.

- Correo de demostración: `demo@finerp.example`
- Contraseña de demostración: `FinERP-Demo24`

Prueba también una contraseña incorrecta, la navegación entre módulos y el cierre de sesión. Las validaciones y el mapeo de datos de la interfaz se pueden verificar con `npm test` (Node, sin instalar paquetes npm). La API comprueba sesión y antifalsificación de solicitudes. Hay un bloqueo temporal tras cinco contraseñas incorrectas para la misma cuenta. No se incluye una base de datos de producción ni se conecta a servicios financieros. No publiques este prototipo con la cuenta de demostración habilitada.

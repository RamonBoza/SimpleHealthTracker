# Fotos mediante enlaces externos

En **Reto 2027 → Fotos de evolución → Añadir foto por enlace**, introduce la fecha y una URL HTTPS. Guardar confirma la escritura en la base de datos. Se pueden registrar varias fotos por fecha, editar fecha/enlace o eliminar una entrada. Los enlaces se ordenan de más reciente a más antiguo y son privados por cuenta.

## Qué se muestra

- Un enlace directo compatible terminado en JPG, JPEG, PNG, WebP, GIF o AVIF muestra la imagen, si el proveedor permite cargarla desde otra web. Se admite una cadena de consulta en el enlace.
- Los archivos individuales de Google Drive se muestran mediante su visor incrustado oficial. Google Photos, carpetas de Drive e Imgur conservan **Abrir original**. No se descargan páginas en el servidor, no se extraen URLs ocultas ni se conectan álbumes automáticamente.
- Si una vista previa falla por permisos, caducidad o restricciones del proveedor, se ofrece acceso al original. Una URL privada no obtiene permisos nuevos por guardarla en la aplicación.
- No hay subida de archivos ni integración OAuth con Google en esta entrega. Los proveedores mantienen sus propias condiciones y permisos.

## Datos y funcionamiento

`photo_links` guarda únicamente ID, usuario propietario, fecha y URL; no guarda archivos, miniaturas ni copias. La API solo valida y persiste el enlace. El navegador solicita las imágenes directamente al proveedor con carga diferida y sin cabecera de referencia. No se usa un proxy, optimizador de imágenes ni caché de Vercel para ellas.

La aplicación valida HTTPS y rechaza credenciales incluidas en la URL, direcciones IP y nombres locales evidentes. No realiza peticiones del servidor a las URLs introducidas. Se renderizan imágenes raster directas y el visor oficial para archivos individuales de Drive; el resto son enlaces de texto. Abrir el original usa una pestaña independiente con `noopener noreferrer`.

Los enlaces están separados de los registros del Diario para evitar que el autoguardado diario los sobrescriba. El esquema se crea de manera idempotente en SQLite/PostgreSQL con la inicialización existente; no hay variables de entorno ni almacenamiento de archivos nuevos que configurar.

## Acceso y eliminación

Cada lectura, edición y borrado comprueba la cuenta de la sesión. Administración puede consultar las URLs mediante el flujo existente de consulta con motivo y auditoría; no se cargan imágenes automáticamente en esa consulta. Al borrar una cuenta se eliminan sus enlaces mediante clave foránea con borrado en cascada.

Eliminar un enlace no elimina ni revoca la foto original. El propietario debe gestionar el archivo y sus permisos en su alojamiento. Un enlace público puede abrirse fuera de nuestra aplicación. Al visualizar una imagen, el proveedor recibe la petición del navegador; no se promete anonimato ni ausencia de responsabilidades por almacenar solo enlaces.

Las fotos no se incorporan automáticamente a los resúmenes compartibles del reto.

## Comprobaciones

Pruebas de validación y tipos de enlace, esquema idempotente, borrado en cascada y flujo de navegador/API: fallo de guardado y reintento, persistencia, edición, borrado, aislamiento de cuentas, enlace original, imagen rota, solicitudes directas sin referencia, móvil y consulta administrativa auditada. Los ensayos utilizan enlaces y respuestas de imagen simulados, sin fotografías personales.

## Visor de Google Drive

Los enlaces individuales existentes se reconocen al cargar la galería; no hay que guardarlos otra vez. Se admiten `/file/d/ID/view`, `/file/d/ID/preview`, variantes con `/file/u/0/d/ID/`, `/open?id=ID` y `/uc?id=ID`. Se construye una URL canónica `https://drive.google.com/file/d/ID/preview` y se conserva `resourcekey` cuando existe. No se reutiliza HTML proporcionado por el usuario ni se incrustan dominios arbitrarios.

El navegador carga el visor directamente desde Google Drive, con carga diferida, sin referencia y dentro de un iframe limitado mediante sandbox. Se conserva el enlace original. Google puede solicitar acceso o autenticación según los permisos y las restricciones del navegador; la aplicación no concede acceso a archivos privados y no puede inspeccionar errores dentro del visor de otro dominio. Las carpetas siguen siendo enlaces; hay que añadir cada archivo individual.

Las imágenes no se copian a Vercel y la base de datos no cambia. Patrón de incrustación documentado por Google: https://workspaceupdates.googleblog.com/2023/10/upcoming-changes-to-third-party-cookies-in-google-drive.html

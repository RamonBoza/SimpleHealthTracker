# Roadmap y estado — 9 de octubre de 2026

Estamos en la revisión y estabilización del MVP implementado. Las fases posteriores son propuestas de agrupación, sin fechas ni prioridad definitiva acordadas.

## 1. Definición — completada

Objetivo y alcance acordados: registro personal sencillo desde móvil y ordenador, datos opcionales, consulta visual y sustitución del tracking diario del Excel. Las decisiones se conservan en [MVP.md](MVP.md).

## 2. Implementación del MVP — funcionalidad principal completada

- Diario con comidas, valoración de dieta, fuerza, actividades adicionales, pasos, oficina, sueño, cuatro indicadores y notas.
- Autoguardado y edición de días pasados.
- Calendario y gráficas con rangos configurables y visibilidad por indicador.
- Evolución de los siete datos numéricos del diario: cuatro indicadores corporales, pasos, horas dormidas y calidad del sueño. Visibilidad configurable; las gráficas nuevas se activan también para cuentas existentes.
- Cuentas separadas, administración, bans, auditoría y borrado de cuentas.
- PostgreSQL y configuración de Next.js para Vercel.
- Instalación móvil como PWA incorporada al MVP el 10 de octubre, con iconos y modo independiente. Requiere conexión; prueba de instalación en móvil pendiente. Instrucciones en [PWA.md](PWA.md).
- Recuperación por correo implementada pero opcional; deshabilitada sin SMTP por decisión del usuario.

Compilación y pruebas locales pasan. El usuario ha mostrado la aplicación desplegada; no se ha verificado desde esta sesión el recorrido completo contra la base de producción.

## 3. Revisión UX y estabilización — fase actual

Ampliación del 7 de noviembre: administrador reservado buffon configurado con `BUFFON_ADMIN_PASSWORD`, restablecimiento administrativo de contraseñas con motivo/auditoría y cambio personal verificando la contraseña anterior. Las sesiones y enlaces previos se revocan; buffon se gestiona exclusivamente mediante su variable de entorno.

Ya incorporado: diseño Stitch, contexto completo de dieta, una comida por tipo y día, sueño en horas/minutos, cinco comidas opcionales clicables, iconos por comida y actividad, preselecciones de actividad física, resumen mensual y barra de periodos de evolución.

Pendiente para cerrar el MVP:

- Revisar y aceptar las pantallas con uso real; diario, calendario y evolución siguen en revisión, junto con opciones y administración.
- Verificar en producción registro, acceso, guardado, recarga, uso desde otro dispositivo y separación de cuentas.
- Verificar operaciones administrativas y borrado en la base real utilizando cuentas de prueba.
- Confirmar configuración operativa de base de datos, administrador, contacto de privacidad y copias de seguridad.
- Comprobar que el uso diario y la revisión de un mes resultan cómodos para el usuario.

Validación del usuario el 9 de octubre: diario completado (datos opcionales, autoguardado y edición día a día de fechas pasadas y futuras); comidas con descripción/tipo/valoración; calendario con colores y consulta diaria; fuerza con nombre libre/sugerencias; otras actividades múltiples. Estos bloques quedan aceptados funcionalmente, sin impedir futuras mejoras de UX. La ampliación a todas las gráficas numéricas se incorpora al MVP; su revisión por el usuario queda pendiente.

SMTP no bloquea este cierre; activar recuperación será una decisión posterior.

## 4. Comodidad y reutilización — propuesta posterior

Entregado el 24 de octubre: mapa anual vertical de alimentación, con selector Mes/Año y acceso al detalle diario. Mapas anuales para otras métricas siguen pendientes.

Revisión posterior: el acceso anual se separa en «Tu año» y se compacta; Calendario queda reservado a la vista mensual.

Decisión posterior: «Tu año» es solo lectura, sin selección ni detalle de días; su finalidad es representar visualmente cada año y su evolución.

Ampliación: mapas de alimentación y pasos, con resúmenes superiores y objetivo diario de pasos configurable. Otros mapas anuales siguen pendientes.

Comidas predefinidas con descripción/color, reutilización avanzada, edición de varios días, pantalla inicial configurable, exportación y acceso vinculado con Google. Importación de histórico solo si aporta valor sin comprometer el modelo.

## 5. Hábitos y seguimiento ampliado — propuesta posterior

Hábitos y objetivos, rutinas frecuentes, meditación y otras actividades a concretar, niko-niko, indicadores personalizados, umbrales y avisos visuales. Gamificación después de definir qué objetivos incentivar.

## 6. Métricas e integraciones — propuesta posterior

Entregado el 21 de diciembre: separación visual de mediciones de nutricionista y registro diario, mediante una casilla opcional en el peso. Los pesos diarios se conservan íntegros; solo los marcados se muestran en la gráfica de consulta.

Ajuste posterior: Evolución presenta «Métricas de la nutricionista» y «Otras métricas» como dos secciones simultáneas; se sustituye la selección por pestañas.

Entregado el 19 de noviembre: distancia en metros y duración opcionales para caminar/andar y natación. Ritmo automático en min/km y min/100 m; en Evolución, totales semanales (lunes–domingo) y mensuales con fecha de referencia. Se conservan los nombres y el histórico anteriores. El detalle de fuerza e integraciones sigue pendiente.

Detalle opcional de natación (distancia, tiempo, ritmo) y de fuerza (ejercicios, series, repeticiones, cargas), e integraciones con relojes/básculas. Evitar convertir el registro básico en un formulario obligatorio extenso.

## 7. Análisis avanzado — propuesta posterior

Comparación de tendencias, relaciones entre hábitos y mediciones, avisos y posibles proyecciones. Requiere datos suficientes y definir cómo presentar resultados sin atribuir causas que los registros no demuestran.

## Siguiente paso

Terminar la revisión UX de las pantallas y validar el recorrido real del MVP antes de priorizar nuevas funciones. Las fases 4–7 no son compromisos de implementación ni una secuencia cerrada.

## Ampliación: Reto 2027

Se incorpora una sección independiente con objetivos semanales configurables por usuario para natación, alimentación, pasos, actividades del Diario (incluida calistenia) y sueño; también puede configurarse distancia caminada. Incluye resumen compartible PNG/texto y navegación por semanas de 2027. Fotos, rachas y cumplimiento global quedan pendientes. Reglas y alcance en [RETO_2027.md](RETO_2027.md).

Ampliación de Reto 2027: cada objetivo muestra su evolución diaria en un mapa anual horizontal tipo GitHub, adaptado a móvil y con distinción entre ausencia, cero y días futuros.

Simplificación posterior: se retira «Tu año» y se consolidan los mapas en Reto 2027. Se entregan metas personales de peso, masa grasa, masa muscular, grasa visceral y calidad del sueño, con límite inferior/superior y último registro del Diario. Se conserva el historial y la separación de las gráficas de nutricionista.

## Fotos de evolución mediante enlaces

Añadido en Reto 2027: fecha y URL HTTPS, galería privada, edición y eliminación. Vista previa directa compatible y acceso al original para Photos/Drive/Imgur o ante errores. No se almacenan archivos ni se usa un proxy de imágenes de Vercel. La subida de archivos y la conexión automática con álbumes siguen fuera. Reglas y uso en [FOTOS_ENLACES.md](FOTOS_ENLACES.md).

Ampliación de fotos: enlaces de archivos individuales de Drive muestran su visor dentro de la tarjeta, incluidos los enlaces ya guardados. Se conservan permisos y claves de recurso; las carpetas y Google Photos siguen como enlaces al original. No se almacenan archivos en Vercel.

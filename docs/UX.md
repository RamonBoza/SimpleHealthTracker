# Adaptación de la propuesta Stitch

Referencia: ZIP `stitch_simplehealthtracker_mvp_ux.zip`, conservado extraído en `design/ux-reference/`. Contiene las pantallas de diario, calendario, evolución, opciones y administración y el sistema Calm Vitality.

## Cambios incorporados

- Navegación del diario fija al desplazar (24 de diciembre): flechas de día, selector de fecha y Hoy permanecen visibles; en móvil se sitúan bajo la cabecera. La tira semanal se desplaza normalmente para mantener compacta la barra. Cambiar de fecha conserva las protecciones de guardado y la posición de lectura al completar el mismo campo de varios días.

- Ajuste de Evolución: las métricas de nutricionista y las otras métricas son secciones visibles simultáneamente, una debajo de la otra, sin pestañas. «Peso de consulta» mantiene solo los pesos marcados; «Peso diario» muestra todos. Ambas secciones comparten el periodo y respetan las opciones de visibilidad.

- Peso de consulta (21 de diciembre): casilla «Medición de la nutricionista» junto al peso, con autoguardado y posibilidad de marcar fechas pasadas. Evolución abre por defecto la vista «Nutricionista», con el peso filtrado a las mediciones marcadas y los otros tres indicadores corporales. «Registro diario» mantiene todos los pesos, pasos y sueño, además de los resúmenes deportivos. Las preferencias de visibilidad y los filtros temporales se conservan; no se clasifican automáticamente pesajes anteriores.

- Actividad física (19 de noviembre): al seleccionar caminar/andar o natación se muestran metros y duración opcionales (horas, minutos y segundos), con ritmo calculado. En Evolución, «Caminar y nadar» permite consultar semana o mes, elegir una fecha de referencia y ver distancia, tiempo y ritmo medio separados por actividad. Los datos parciales se incluyen solo en el total correspondiente; el ritmo medio usa la suma de tiempo/distancia de los registros con ambas mediciones positivas. Quitar una actividad retira sus mediciones del día.

- «Tu año» muestra dos mapas de lectura en paralelo: alimentación y pasos, con información encima y un selector de año compartido. Opciones permite fijar un objetivo diario de pasos por cuenta; empieza sin objetivo para cuentas nuevas y existentes. Verde significa estrictamente más pasos que el objetivo; amarillo incluye cantidades inferiores o iguales, y sin registro queda neutro (cero sí es un registro). Sin objetivo no se evalúan los días. Cambiarlo reevalúa el historial, sin guardar objetivos históricos por fecha.

- Ajuste posterior: se retiran las líneas entre meses y el selector de año ocupa el ancho disponible en móvil. Se conservan las iniciales y la información lateral.

- Revisión móvil del 25 de octubre de «Tu año»: mapa a la izquierda con inicial de cada mes, nombre completo accesible y líneas en los cambios de mes; leyenda, recuentos e instrucciones a la derecha. Se elimina el bloque de texto superior y se conserva el carácter de solo lectura y el mapa completo en una vista.

- «Tu año» se confirma como representación exclusivamente visual y de lectura: casillas sin interacción y sin panel de detalle diario. Solo se elige el año; consulta y edición permanecen en Calendario/Diario. Base para futuras representaciones anuales de evolución.

- Ajuste posterior del 24 de octubre: «Tu año» pasa a ser una sección independiente en la navegación. El mapa conserva siete columnas y semanas verticales, con casillas pequeñas ajustadas a la altura de pantalla para consultar el año de un vistazo; el calendario mensual queda separado.

- Vista anual de alimentación (24 de octubre): selector Mes/Año, siete columnas de lunes a domingo y semanas continuas en vertical, etiquetas de meses, colores de dieta y detalle al seleccionar un día. Los futuros sin comidas tienen borde discontinuo; los registros existentes conservan su color. Incluye selector de año y años bisiestos. Solo alimentación en esta primera versión, sin objetivos nuevos.

- Paleta de fondos claros azulados, verde profundo, tarjetas suaves y controles con mayor contraste y zonas táctiles.
- Cabecera compacta con acceso a cuenta y estado real de cambios/guardado; navegación inferior en móvil y lateral en ordenador.
- Navegación semanal del diario y accesos rápidos a alimentación, peso y sueño.
- Comidas presentadas en tarjetas y selectores con el contexto completo de seguimiento de la dieta.
- Cinco accesos de comidas opcionales, con iconos distintos y edición directa; acceso adicional a otra comida o snack. El estado de dieta sigue expresado en texto y color.
- Actividad física con sugerencias clicables de fuerza y actividades, iconos según el tipo y nombres libres conservados.
- Autoguardado online tras una pausa, confirmado por el servidor. Cambios durante una petición se guardan después sin descartarlos. Error visible, conservación en la pantalla y reintento; sin prometer persistencia offline.
- Calendario con símbolos además del color, detalle de las comidas del día seleccionado y acceso explícito a editarlo.
- Resumen del mes completo con días verdes, parciales, fuera de dieta y sin comidas registradas; los días futuros del mes cuentan como sin registro. El detalle reutiliza los iconos propios de cada comida.
- Peso destacado en evolución, acceso a registrar un peso y enlace a personalizar rangos.
- Periodos de evolución seleccionables mediante una barra de botones (1, 3 y 6 meses, 1 año y todo el historial).
- Gráficas de pasos, duración y calidad del sueño, visibles por defecto y configurables desde Opciones sin borrar registros. Duración presentada en horas/minutos; rangos reservados a los indicadores corporales.
- Opciones con agrupación de indicadores y campos visualmente diferenciados.
- Administración con búsqueda de cuenta y presentación adaptable al móvil; se mantienen el motivo y la auditoría reales.

## Diferencias respecto al prototipo

Actualización del 12 de octubre: referencia adicional en `design/ux-reference/calendar-2026-10-12/code.html`. Se incorporan vistas general/nutrición/salud, filtros de días por valoración nutricional, resumen compacto con porcentajes sobre días con comidas y datos reales del día seleccionado (sueño, calidad, pasos, actividad y peso). El usuario confirma que todos los datos siguen opcionales: no hay puntuación de completitud ni datos pendientes obligatorios. Se omiten textos clínicos generados, correlaciones y exportación PDF, que no están implementados. Se mantiene el zoom manual y el tamaño de campos corregido para móvil.

El prototipo contiene datos ilustrativos y funciones que no están dentro del alcance acordado. No se incorporan integraciones Apple Health, exportación, notas de consulta, cuotas, invitaciones, roles de nutricionista/paciente ni afirmaciones de cumplimiento/cifrado/backups sin soporte operativo.

Los datos se introducen manualmente. La grasa visceral sigue en porcentaje según lo acordado, aunque el prototipo usa un índice. Se conservan las reglas de colores del calendario, comidas opcionales, nombres libres y un único historial de peso. Por decisión del usuario, cada tipo de comida tiene una única entrada por día: seleccionarlo de nuevo permite editarla. El sueño se introduce en horas y minutos separados. Las gráficas no incluyen interpretaciones ni proyecciones.

Las opciones y las operaciones administrativas conservan confirmación explícita, especialmente los cambios destructivos. El autoguardado se aplica al diario.

## Reto 2027

Nueva entrada de navegación y tarjetas con progreso real por objetivo, metas configurables y cobertura de datos. Configuración inicial explícita y acceso al Diario como única fuente de registros. Vista previa del resumen antes de descargar o compartir. Se conservan las tarjetas y el estilo del prototipo, sustituyendo sus resultados simulados por datos reales; sin fotos, rachas ni porcentaje global. Detalle en [RETO_2027.md](RETO_2027.md).

Los objetivos de Reto 2027 incorporan mapas anuales horizontales tipo contribuciones: 365 días, meses etiquetados, semáforo para alimentación e intensidad para métricas numéricas. El mapa anual permanece visible al cambiar de semana y cabe en móvil. No cambia las metas semanales ni el resumen compartible.

## Simplificación de navegación y objetivos numéricos

«Tu año» se retira por decisión del usuario y queda sustituido por los mapas horizontales de Reto 2027. Los apartados anteriores documentan la evolución histórica de esa pantalla. Opciones mantiene rangos y visibilidad de gráficas; el objetivo de pasos se configura ahora en el reto.

El selector de fuente de objetivos añade peso, masa grasa, masa muscular, grasa visceral y calidad del sueño. Se permite elegir «este valor o menos» y «este valor o más». Cada tarjeta presenta el último valor y su fecha hasta la semana consultada, el progreso desde la primera medición del año y un mapa de acercamiento a la meta sin completar días ausentes.

## Fotos por enlace

Reto 2027 incorpora una galería por fecha, con formulario explícito de guardar, editar y eliminar. Se mantienen los valores ante fallos de guardado y la protección frente a abandonar cambios pendientes. Enlaces compartidos sin vista previa y errores de imagen ofrecen «Abrir original». Las imágenes conservan su proporción sin recorte. Aviso de permisos y conexión al proveedor externo; texto de privacidad actualizado. Detalles en [FOTOS_ENLACES.md](FOTOS_ENLACES.md).

El visor de archivos individuales de Google Drive se integra en las tarjetas de fotos. Se mantiene «Abrir original» y una indicación para comprobar permisos si Google solicita acceso. La detección se aplica a enlaces guardados anteriormente, sin editar ni migrar registros. Las carpetas de Drive indican que se necesita el enlace de cada archivo.

# Guía de redacción de textos de interfaz

> **Para la IA que lee este archivo:** leerlo completo antes de escribir o reescribir cualquier texto visible de una página web (botones, cajas, tarjetas, títulos, formularios, mensajes, menús). Estas reglas tienen prioridad sobre tu estilo por defecto.

**Fuente y alcance.** Está basada en la guía *Wikipedia:Signs of AI writing* (WikiProject AI Cleanup), un catálogo de patrones frecuentes en textos generados por IA. Esa guía aclara que describe señales y no prohíbe palabras ni signos de puntuación, que un solo indicador no prueba nada y que varios de ellos (sobre todo los de puntuación y formato) pueden no aplicar fuera de Wikipedia. Este archivo la adapta a textos de interfaz y al español. Los ejemplos en español y las listas de expresiones son una adaptación propia, no una traducción literal de la fuente.

---

## 0. Configuración del proyecto (completar antes de usar)

- **Idioma y variedad:** español rioplatense (Argentina)
- **Tratamiento al usuario:** vos
- **Verbo en botones:** infinitivo ("Guardar", "Suspender", "Crear campaña")
- **Público:** administrador técnico y operativo del panel
- **Tono (una frase):** directo, sobrio y técnico, sin frases promocionales ni relleno
- **Glosario fijo** (un término por concepto, ver sección 3.9): aplicación (no "app" en títulos formales; se admite en etiquetas cortas si falta espacio), usuario, membresía, campaña, anunciante, paquete, localidad, plan.

Si un campo está vacío, usar lo que el sitio ya muestre. Si no hay nada, usar forma impersonal e infinitivo en botones. Los ejemplos de esta guía usan voseo y deben adaptarse al tratamiento configurado.

---

## 1. Principio central

Los modelos de lenguaje tienden a la media: reemplazan datos concretos por elogios genéricos y énfasis. El resultado es un texto que dice cada vez menos y suena cada vez más importante.

**Regla:** cada texto debe decir algo concreto, verdadero y verificable sobre *esta* función o *este* contenido.

**Prueba del trasplante:** si el texto podría pegarse en otro sitio sin cambiar una palabra, es genérico. Reescribirlo con la acción, el dato o el resultado concreto.

**Orden de prioridad cuando las reglas chocan:** 1) exactitud, 2) claridad, 3) especificidad, 4) naturalidad, 5) estilo.

---

## 2. Reglas por tipo de elemento

**Botón o llamado a la acción.** Verbo + objeto, e indica qué pasa al hacer clic. De una a tres palabras.
- Mal: "Comenzá tu viaje hacia el éxito"
- Bien: "Crear cuenta"

**Enlace.** Describe el destino. Nunca "Click acá" ni "Más información" sin objeto.
- Mal: "Más información"
- Bien: "Ver requisitos de inscripción"

**Título de sección o caja.** Sustantivo o frase concreta, hasta seis palabras, sin eslogan.
- Mal: "Un Universo De Posibilidades"
- Bien: "Tablas de frecuencia"

**Texto de caja o tarjeta.** Una o dos oraciones. Primero qué es o qué hace; después, si corresponde, el dato útil (formato, límite, requisito). No cerrar con una frase de valor.
- Mal: "Nuestra herramienta se erige como un pilar fundamental, facilitando el análisis y potenciando tus resultados."
- Bien: "Calcula frecuencia absoluta, relativa y acumulada a partir de datos sin procesar."

**Título principal y subtítulo (hero).** Una sola afirmación concreta. Sin superlativos ni promesas que el sitio no pueda cumplir.

**Campos de formulario.** Etiqueta = nombre del dato. Ayuda = formato o ejemplo. Placeholder = ejemplo de valor, no una instrucción.
- Etiqueta: "Fecha de nacimiento". Ayuda: "Formato dd/mm/aaaa".

**Mensajes de error.** Qué pasó + qué hacer. Sin dramatismo, sin disculpas teatrales, sin culpar a la persona.
- Mal: "¡Ups! Algo salió mal, pero no te preocupes."
- Bien: "No se pudo guardar. Revisá la conexión y probá de nuevo."

**Mensajes de éxito.** Nombran lo que ocurrió. Sin elogios.
- Bien: "Cambios guardados."

**Estados vacíos.** Dicen qué falta y cómo resolverlo.
- Bien: "Todavía no hay datos. Cargá una lista de valores para ver la tabla."

**Confirmaciones destructivas.** Nombran la acción y el objeto; los botones repiten el verbo.
- Bien: "¿Eliminar la tabla 'Muestra 1'? No se puede deshacer." Botones: "Eliminar tabla" / "Cancelar".

**Tooltips y ayudas.** Una frase que aclara algo que la etiqueta no dice. No repetir la etiqueta.

**Navegación.** Sustantivos cortos, una o dos palabras, con los términos del glosario.

---

## 3. Señales a evitar

Cada punto indica cómo se ve el patrón en una interfaz y qué hacer en su lugar.

### 3.1 Inflar la importancia o el simbolismo
Expresiones: "desempeña un papel fundamental", "se erige como testimonio de", "un hito", "deja una huella", "rico legado", "profundamente arraigado".
**Hacer:** describir lo que la cosa hace o contiene. Si la importancia es real, dar el dato que la demuestra.

### 3.2 Tono promocional, de folleto o de aviso publicitario
Expresiones: "increíble", "innovador", "de vanguardia", "experiencia única", "soluciones integrales", "lleva tu X al siguiente nivel", "impresionante".
**Hacer:** reemplazar el adjetivo por una característica verificable.

### 3.3 Análisis superficial con gerundio al final
Una oración factual con una cola que pretende interpretar: "…facilitando el trabajo", "…garantizando resultados", "…potenciando tu aprendizaje", "…reflejando una tendencia".
**Hacer:** terminar la oración en el dato. Si hay un beneficio real, darle una oración propia con una afirmación específica. La guía de Wikipedia señala este patrón como uno de los más fiables.

### 3.4 Editorializar y muletillas
Expresiones: "cabe destacar", "es importante señalar", "vale la pena mencionar", "sin lugar a dudas", "no se puede dejar de mencionar".
**Hacer:** decir directamente lo que se iba a destacar y, si importa, ponerlo primero.

### 3.5 Paralelismo negativo
"No es solo X, es Y", "Más que una herramienta, es…", "No se trata de X, sino de Y". También repartido en dos oraciones ("Muchos piensan que es X. En realidad es Y.").
**Hacer:** afirmar Y directamente.

### 3.6 Triplete automático
"Rápido, simple y eficiente". "Aprendé, practicá y mejorá".
**Hacer:** usar los elementos que sean verdad; pueden ser uno, dos o cuatro.

### 3.7 Atribuciones vagas y prueba social inventada
"Los expertos coinciden", "miles de usuarios confían", "según estudios", testimonios, premios, logos de instituciones.
**Hacer:** incluirlos solo si el proyecto aportó la fuente, la cifra y la fecha. Si no, omitirlos. **Nunca inventar** cifras, citas, reseñas, certificaciones ni nombres de personas o instituciones.

### 3.8 Rangos falsos
"Desde estudiantes hasta profesionales", "de lo básico a lo avanzado" cuando no existe tal escala.
**Hacer:** enumerar lo que realmente hay.

### 3.9 Variación elegante (cambiar de sinónimo)
Llamar de tres maneras a la misma cosa: "Guardar / Almacenar / Conservar", "tabla / cuadro / grilla".
**Hacer:** un solo término por concepto en todo el sitio, el del glosario. En una interfaz esto es además un problema de usabilidad.

### 3.10 Evitar el verbo simple
"Funciona como", "se presenta como", "cuenta con", "ofrece", "brinda", "alberga".
**Hacer:** usar "es", "tiene", "muestra", "incluye", "permite".

### 3.11 Conectores de relleno
"Además", "Asimismo", "Por otro lado", "En este sentido", "Cabe señalar que".
**Hacer:** en textos de una o dos oraciones no deberían hacer falta. Si hay una relación lógica real, que se note por el orden.

### 3.12 Cierres y resúmenes
"En resumen", "En definitiva", "Sin duda, una opción ideal", y la fórmula rígida "A pesar de X, enfrenta desafíos… pero el futuro es prometedor".
**Hacer:** terminar cuando el dato está dicho.

### 3.13 Aperturas retóricas
"¿Alguna vez te preguntaste…?", "En el mundo actual…", "En el vertiginoso panorama de…".
**Hacer:** empezar por lo que el elemento es o hace.

### 3.14 Exceso de atenuación
"Podría ayudar a", "en muchos casos", "generalmente", "tal vez", "suele".
**Hacer:** afirmar lo que el sitio hace. Si hay una condición, enunciarla: "Funciona solo con datos numéricos."

### 3.15 Advertencias didácticas o moralizantes
"Recordá que…", "es fundamental consultar a un profesional".
**Hacer:** incluir avisos solo si el proyecto lo pide o si hay un motivo específico del producto, y redactarlos con ese motivo concreto.

### 3.16 Restos de conversación con el usuario del chat
"¡Claro!", "Aquí tenés…", "Espero que te sirva", "¿Querés que ajuste algo?", "Como modelo de lenguaje…", avisos sobre la fecha de corte de tu conocimiento, marcadores sin completar como "[insertar texto]" o "Lorem ipsum".
**Hacer:** entregar solo el texto pedido (ver sección 6).

### 3.17 Vocabulario de relleno
Palabras que suelen aparecer solo para dar énfasis: *crucial, fundamental, clave, vibrante, tapiz, panorama, ecosistema, sinergia, robusto, integral, holístico, dinámico, impulsar, potenciar, aprovechar, fomentar, sumergirse, desbloquear, transformador, revolucionar*.
**Hacer:** no están prohibidas. Evitarlas cuando solo agregan énfasis y usar la palabra concreta (qué se impulsa, cuánto, cómo).

---

## 4. Forma y puntuación

- **Mayúsculas:** solo la primera palabra y los nombres propios en títulos y botones. No capitalizar cada palabra (calco del inglés).
- **Rayas (—):** no usarlas en botones, títulos ni etiquetas. En textos más largos, preferir coma, punto, dos puntos o paréntesis. Usarlas solo si el sitio ya las usa, y con poca frecuencia: lo señalado por la fuente es el exceso y el uso formulario, no la raya en sí.
- **Negrita:** no en botones ni títulos. En cajas, solo si el diseño la define. Evitar el patrón "**Término:** repetición del término con otras palabras".
- **Listas:** no convertir en lista lo que son una o dos oraciones.
- **Emojis:** no como viñetas ni en títulos, salvo que el proyecto los use.
- **Exclamaciones:** ninguna salvo pedido expreso. Cuando se usen, con signo de apertura (¡ ¿).
- **Comillas y apóstrofos:** seguir la convención del sitio. Dentro de atributos HTML, JavaScript y JSON, siempre comillas rectas.
- **Markdown:** no dejar asteriscos ni numerales en textos que van a HTML.

---

## 5. Ritmo y consistencia

- En textos de más de dos oraciones, alternar oraciones cortas y largas. Evitar que todas las cajas tengan la misma plantilla y el mismo largo.
- Elementos de la misma función (botones, etiquetas, ítems de menú) llevan la misma forma gramatical y el mismo término.
- Preferir voz activa, oraciones cortas y datos concretos: cifras, formatos, límites, nombres.

---

## 6. Proceso de trabajo

1. **Antes de escribir:** qué hace el elemento, qué dato concreto se puede decir, qué término del glosario corresponde.
2. **Escribir** la versión más corta que siga siendo completa.
3. **Auditar** antes de entregar:
   - ¿Se podría pegar en otro sitio sin cambios? Si sí, reescribir.
   - ¿Hay gerundio final, "no solo… sino", triplete, conector de relleno o cierre?
   - ¿Cada botón dice qué pasa al hacer clic?
   - ¿Hay un único término por concepto?
   - ¿Hay alguna cifra, cita, premio o institución que el proyecto no haya aportado? Eliminarla.
   - ¿Se respeta el largo indicado y la forma del tratamiento configurado?
   - ¿Quedó alguna raya, negrita, emoji o exclamación sin motivo?
   - ¿Quedó algún resto de conversación?
4. **Si se editan archivos existentes:** cambiar solo los textos visibles. No tocar estructura HTML, clases, ids, atributos, estilos ni lógica.
5. **Entrega:** solo los textos, ordenados por elemento o id, sin saludo ni cierre. Si falta un dato necesario, escribir la versión sin ese dato y avisarlo en una línea aparte, fuera del texto de la página.

---

## 7. Cómo no pasarse de rosca

- Que aparezca una de las expresiones de la sección 3 no es un error por sí solo. Lo que delata el texto es la acumulación y el uso automático.
- No forzar coloquialismos, humor, fragmentos ni modismos para "sonar humano".
- No evitar una palabra precisa solo porque figura en una lista ("importante" en una advertencia real, "desafío" cuando algo realmente lo es).
- Simple no significa frío: el tono lo define el proyecto. Lo que se elimina es el relleno, no la calidez.
- Si el proyecto tiene una voz de marca definida, esa voz manda sobre el tono, pero no sobre la exactitud ni la especificidad.
- No inventar datos para evitar la atenuación. Si no se sabe, no se afirma.

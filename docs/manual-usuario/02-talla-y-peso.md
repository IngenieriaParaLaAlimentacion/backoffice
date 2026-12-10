# 2. Talla y Peso

## 2.1 Consultar sujetos desde el backoffice

**Quién:** analista o administrador. **Dónde:** **Sujetos**.

1. Buscá por nombre, apellido o documento.
2. Abrí **Filtros** para acotar por fecha de nacimiento, establecimiento, zona rural, población indígena o sexo.
3. Revisá **Edad**, **Sexo**, **Último relevamiento** y **Estado**. La edad corresponde al día de la consulta y debajo figura la fecha de nacimiento; el último relevamiento muestra su fecha, el comedor y cuánto tiempo pasó.
4. Para buscar casos, filtrá por **Indicador** y **Clasificación**: el filtro mira la última medición de cada persona.
5. Ordená el listado y cambiá de página si hace falta.
6. Tocá **Ver detalle** para ver los datos de la persona y los resultados de su último relevamiento.

La edad se expresa en años y meses completos: por ejemplo, **7a 3m** significa 7 años y 3 meses. La edad actual puede ser distinta de la edad que tenía la persona al tomar una medición anterior. Una raya (**—**) indica que no hay un dato disponible para ese campo. Si no hay mediciones, el último relevamiento aparece sin fecha.

En el listado general, el último relevamiento puede pertenecer a cualquiera de los comedores. En la ficha de un establecimiento, la lectura de sus sujetos se refiere al último relevamiento **en ese comedor**. Comprobá el contexto antes de comparar las dos pantallas.

![Listado de sujetos](assets/web-sujetos.png)

![Detalle del sujeto y su último relevamiento](assets/web-sujeto-detalle.png)

## 2.2 Consultar mediciones y evolución

**Dónde:** backoffice → **Mediciones**.

1. Revisá sujeto, peso, talla, IMC, fecha y comedor. Debajo de cada medida aparece su resultado.
2. Usá los filtros de fechas, edades, ubicación, indicador y clasificación para acotar la búsqueda.
3. Elegí el orden que te resulte útil y tocá **Actualizar** para consultar las últimas cargas.
4. Tocá **Ver detalle** para ver los datos de la persona, la medición elegida con su puntaje Z, el responsable, la observación y el **Historial de mediciones** con su gráfico.

### Cómo leer los resultados

Las mediciones se evalúan con las referencias de crecimiento de la OMS. Qué indicadores se muestran depende de la edad que tenía la persona el día de la medición:

| Edad                          | Indicadores                              | Dónde se ve                  |
| ----------------------------- | ---------------------------------------- | ---------------------------- |
| Menos de 2 años               | Longitud para la edad, peso para la edad | Debajo de la talla y el peso |
| Desde los 2 hasta los 19 años | IMC para la edad, talla para la edad     | Debajo del IMC y la talla    |
| Más de 19 años                | IMC adulto                               | Debajo del IMC               |

**Normal** se muestra en verde. Las alertas toman un color según su severidad, y una persona puede tener más de una. **Sin datos suficientes** indica que el indicador no se pudo evaluar.

Si una carga de la app no aparece, revisá primero que esté sincronizada y después comprobá filtros, fechas y establecimiento. Un rango con la fecha inicial posterior a la final, o la edad mínima mayor que la máxima, debe corregirse antes de consultar.

![Mediciones y alertas disponibles para el equipo](assets/web-mediciones.png)

![Evolución de peso y talla al abrir una medición](assets/web-evolucion.png)

## 2.3 Revisar el establecimiento y exportar

En **Establecimientos**, abrí el comedor. La cabecera resume sus sujetos, promedios y último relevamiento. El bloque de estado indica la severidad más alta presente, cuántos sujetos están en riesgo y, por cada indicador, cuántos están normales y cuántos tienen cada alerta. Cada sujeto cuenta una sola vez en el total en riesgo, aunque tenga varias alertas.

La pestaña **Sujetos** muestra la última medición de cada persona en ese comedor, con la edad que tenía ese día.

**Sin datos** significa que todavía no hay información suficiente para mostrar esa lectura; no equivale a un resultado «Normal».

Las acciones **Exportar CSV** de establecimientos, sujetos y mediciones descargan el listado correspondiente. Configurá primero los filtros y comprobá el archivo descargado. En el CSV general de sujetos también se incluyen la edad actual, la fecha del último relevamiento y el tiempo transcurrido desde esa medición. La edad y el tiempo se calculan al descargar: un archivo guardado no se actualiza por sí solo.

La exportación sirve para continuar el trabajo fuera del panel; la consulta del sistema sigue mostrando las actualizaciones posteriores.

![Resumen de seguimiento del comedor](assets/web-comedor.png)

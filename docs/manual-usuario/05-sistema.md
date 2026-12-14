# 5. Sistema

**Quién:** administrador o superadministrador. **Dónde:** backoffice → **Sistema**.

La pantalla reúne el consumo y los controles de los servicios externos de la plataforma: la IA, el almacenamiento de fotos de remitos y el envío de correos. Si **Sistema** no aparece en el menú, tu cuenta no tiene ese permiso. Cada bloque carga por separado: si uno falla, elegí **Reintentar** en ese bloque y seguí usando los demás.

## 5.1 Prender o apagar la IA

La IA lee las fotos de los remitos, propone recetas y redacta el texto de los reportes nutricionales. Funciona solo donde están prendidos los dos interruptores: el de **Toda la plataforma** y el del establecimiento. Los cambios se aplican desde el próximo pedido.

**Toda la plataforma.** El estado **Encendida** o **Apagada** indica si la IA funciona en la plataforma. Solo un superadministrador puede cambiarlo; un administrador ve la etiqueta **Solo superadmin** y el botón deshabilitado.

1. Para apagarla, elegí **Apagar IA** y confirmá en **¿Apagar la IA en toda la plataforma?**.
2. Para volver a prenderla, elegí **Prender IA**. No pide confirmación.

**Un establecimiento.** Cualquier administrador puede apagar la IA en un establecimiento sin afectar al resto.

1. En **Establecimientos con la IA apagada**, elegí **Apagar en un establecimiento**.
2. Escribí el nombre, elegí **Buscar** y luego **Elegir** en el establecimiento correcto. Los que ya la tienen apagada aparecen como **Ya apagada**.
3. Confirmá con **Apagar IA**. El establecimiento pasa a la lista.
4. Para revertirlo, elegí **Volver a prender** en su fila.

Un establecimiento de esa lista sigue con la IA apagada aunque se vuelva a prender la de toda la plataforma.

Con la IA apagada, una foto de remito pide cargar los alimentos a mano, no se proponen recetas y los reportes nuevos se guardan con sus datos pero sin texto (estado **Sin texto**, ver la sección 4.6 de [Nutrir](04-nutrir.md)). El texto se puede generar al volver a prender la IA. La carga manual de ingresos, los reportes ya guardados y sus PDF siguen funcionando.

![Interruptores de la IA y establecimientos con la IA apagada](assets/web-sistema-ia.png)

## 5.2 Consultar el consumo de IA

Debajo de los interruptores hay dos lecturas del gasto:

- **Key de OpenRouter** muestra lo gastado **Hoy**, **Este mes** y en **Total**, según el proveedor. Los créditos disponibles se consultan en OpenRouter.
- **Consumo** muestra las **Llamadas**, los **Tokens** (de entrada y de salida) y el **Costo** registrados por la plataforma, separados **Por función** (**Foto de remito**, **Propuestas de recetas**, **Resumen del informe mensual**) y **Por establecimiento**.

Para acotar el período, completá **Desde** y **Hasta**; si los dejás vacíos, se muestra el mes en curso hasta hoy. **Función** filtra un uso de la IA. Para ver un solo establecimiento, elegí **Ver solo** en su fila y quitá el filtro con la cruz junto a su nombre.

**Consumo** cuenta cada respuesta de la IA, aunque no se haya podido usar, pero no los intentos fallidos que se reintentaron. Por eso la key de OpenRouter puede mostrar un gasto mayor.

![Gasto de la key de OpenRouter y consumo de IA por función y establecimiento](assets/web-sistema-consumo.png)

## 5.3 Liberar espacio de almacenamiento

**Almacenamiento** muestra el espacio que ocupan las fotos de remitos, la cantidad de fotos y el detalle **Por establecimiento**. La barra cambia de color al acercarse al límite del plan y aparece un aviso; en ese caso, borrá fotos antiguas.

Borrar fotos libera espacio y **nunca borra los ingresos**: quedan cargados, sin la foto. El borrado es irreversible. Las fotos subidas en los últimos 15 minutos no se borran ni se cuentan en el resumen, ni siquiera con **Vaciar todo**.

1. Elegí **Limpiar fotos** para elegir qué borrar, o **Liberar espacio** en la fila de un establecimiento para empezar con ese filtro.
2. Completá al menos un filtro: **Subidas antes de** una fecha, **Establecimiento**, o ambos.
3. Elegí **Ver qué se borra**. El diálogo resume los filtros y cuántas fotos y cuánto espacio se van a borrar.
4. Revisá el resumen y elegí **Borrar fotos**, o **Volver** para cambiar los filtros.
5. Al terminar, el diálogo informa cuántas fotos se borraron y cuánto espacio se liberó.

Para borrar todas las fotos de todos los establecimientos, elegí **Vaciar todo**, revisá el resumen y escribí `VACIAR` para habilitar **Borrar fotos**.

Si algunas fotos no se pudieron borrar, el resultado lo indica. **Reintentar** vuelve a calcular qué fotos quedan con los mismos filtros y pide confirmar de nuevo.

![Uso del almacenamiento y fotos por establecimiento](assets/web-sistema-almacenamiento.png)

![Resumen de las fotos que se van a borrar antes de confirmar](assets/web-sistema-limpiar-fotos.png)

## 5.4 Revisar el envío de correo

**Correo** indica si la plataforma puede enviar correos: invitaciones, recuperación de contraseña, verificación de email y otros (ver las secciones 1.1 y 1.6 de [Acceso y trabajo en equipo](01-acceso.md)).

- **Envío de correo desactivado**: no sale ningún correo. Se cambia en la configuración del despliegue, no desde este panel.
- **Último envío exitoso** y **Último fallo** muestran la fecha y, en el fallo, el motivo: **Credenciales rechazadas**, **El servidor no respondió a tiempo**, **El servidor rechazó el envío**, **No se pudo conectar** o **Error desconocido**. Si el fallo es **Posterior al último envío exitoso**, los correos pueden no estar saliendo.
- La conexión con el servidor no se verifica sola. Con el envío activado, elegí **Verificar conexión**; puede tardar unos segundos. El resultado es **Servidor de correo OK** o **No se puede conectar al servidor de correo**.

La plataforma solo guarda el último envío exitoso y el último fallo; no registra cuántos correos salieron ni a quién.

![Estado del envío de correo y verificación de la conexión](assets/web-sistema-correo.png)

## Si algo no funciona

| Situación                                                  | Qué hacer                                                                                                                     |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| No aparece **Sistema** en el menú                          | La pantalla es solo para administradores y superadministradores.                                                              |
| El botón de la IA de toda la plataforma está deshabilitado | Solo un superadministrador puede cambiarlo: pedíselo. Para apagarla en un solo comedor, usá **Apagar en un establecimiento**. |
| **No se pudo consultar a OpenRouter**                      | El proveedor no respondió o la key no está configurada. El consumo registrado por la plataforma sigue visible.                |
| **No se pudo acceder al almacenamiento**                   | Volvé a intentar más tarde.                                                                                                   |
| La fecha desde es posterior a la fecha hasta               | Corregí el período de **Consumo**.                                                                                            |
| **No se puede conectar al servidor de correo**             | Avisá al equipo técnico: invitaciones y recuperaciones de contraseña no se están enviando.                                    |
| **Ninguna foto coincide con estos filtros**                | Volvé y cambiá la fecha o el establecimiento.                                                                                 |

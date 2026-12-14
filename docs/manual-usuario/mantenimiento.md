# Mantener el manual de Backoffice

## Fuentes y entregas

Los capítulos editables y las capturas de esta plataforma viven en `docs/manual-usuario/`. `index.html` incluye las imágenes; se puede compartir sin carpetas adicionales. `manual.pdf` se genera a partir de ese HTML. El PDF incluye las figuras de los recorridos; la galería complementaria se conserva en HTML.

## Regenerar

Desde la raíz del repositorio:

```bash
python3 -m venv .context/manual-venv
.context/manual-venv/bin/pip install -r scripts/manual/requirements.txt
npm ci --prefix scripts/manual
npx --prefix scripts/manual playwright install chromium
.context/manual-venv/bin/python scripts/manual/render.py
node scripts/manual/export-pdf.mjs
python3 scripts/manual/verify.py
```

Para exportar con un Chrome ya instalado, definir `CHROME_EXECUTABLE` con la ruta del ejecutable. El HTML también permite imprimir desde el navegador.

Al actualizar una pantalla, revisar sus pasos, permisos, mensajes y capturas. Regenerar HTML y PDF y comprobar enlaces, búsqueda, ampliación, vista angosta e impresión. Revisar que ninguna captura incluya datos reales ni enlaces de autenticación con tokens. No hace falta levantar el backend para regenerar los documentos con las imágenes existentes.

## Publicar en GitHub Pages

El workflow [Manual de usuario · GitHub Pages](../../.github/workflows/manual-pages.yml) genera el HTML desde los capítulos y publica el sitio en <https://ingenieriaparalaalimentacion.github.io/backoffice/>. Incluye búsqueda, ampliación de capturas y descarga de `manual.pdf`.

### Rama de integración y publicación

Los PR del manual se integran en `develop`, según la [política de ramas del repositorio](../../.github/workflows/pr-branch-policy.yaml). Esa política permite PR a `main` únicamente desde `develop`.

La rama que publica Pages se configura por separado. Este sitio publica el manual de `develop` para que los cambios integrados en esa rama estén disponibles sin esperar su paso a `main`. El workflow y el entorno `github-pages` permiten desplegar únicamente desde `develop`.

Si se decide publicar solo el manual de `main`, hay que cambiar la rama de publicación en el workflow y en el entorno `github-pages`. Los PR de trabajo siguen entrando por `develop`.

### Primera publicación

Para habilitar la primera publicación:

1. En el repositorio, abrí **Settings > Pages**.
2. En **Build and deployment > Source**, seleccioná **GitHub Actions**.
3. Si el entorno `github-pages` restringe las ramas permitidas, agregá `develop`.
4. Integrá el workflow en `develop`. Si ya está integrado, ejecutalo desde **Actions > Manual de usuario · GitHub Pages > Run workflow**, seleccionando `develop`.
5. Comprobá la URL que muestra el paso de despliegue.

Los cambios del manual, sus scripts o el workflow que llegan a `develop` actualizan el sitio. Los pull requests a `develop` verifican enlaces y generan el artefacto sin publicarlo. Una ejecución manual desde otra rama tampoco publica.

El artefacto contiene únicamente `index.html`, `manual.pdf` y `.nojekyll`. Las imágenes están incluidas en el HTML. El PDF publicado es el archivo versionado: al cambiar los capítulos, regenerá HTML y PDF con los comandos anteriores e incluí ambos en el mismo cambio.

Para revisar el sitio localmente después de instalar las dependencias de Python:

```bash
.context/manual-venv/bin/python scripts/manual/render.py --output .context/manual-pages/index.html
cp docs/manual-usuario/manual.pdf .context/manual-pages/manual.pdf
python3 -m http.server 8000 --directory .context/manual-pages
```

Abrí <http://localhost:8000/>. La configuración de Pages sigue el [workflow oficial de GitHub](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Procedencia de las capturas

Esta entrega separa el material preparado originalmente en [backend#221](https://github.com/IngenieriaParaLaAlimentacion/backend/pull/221). Las capturas históricas conservan los datos ficticios del escenario Semillas del Sur y su fecha del 25/10/2026. Trasladarlas a este repositorio no implica que se hayan vuelto a ejecutar contra la revisión actual.

| Componente | Revisión de la captura                     |
| ---------- | ------------------------------------------ |
| backend    | `99a1acbfee78b021558155bbae13c2aa882b6bf2` |
| backoffice | `6d79a177742391443dc9560444be2d10f620b439` |

El [inventario](inventario.json) conserva las pantallas de esta plataforma, los enlaces a las revisiones exactas y los registros de captura. Antes de una edición nueva, actualizar esas evidencias junto con los ejemplos y las imágenes, sin atribuir capturas históricas a otro dataset o revisión.

## Comprobaciones y limitaciones

Las capturas históricas se tomaron con Playwright sobre el backoffice real, con datos persistidos. Se comprobaron consultas de mediciones y evolución, secciones del panel y descargas CSV/XLSX. Las capturas no constituyen una prueba exhaustiva de todos los permisos, validaciones y alternativas.

Los procedimientos de invitación y recuperación de contraseña se revisaron en código. La entrega de correos y el recorrido completo de sus enlaces siguen pendientes de comprobación con un buzón de prueba. La ausencia de una carga en el panel también puede deberse a que el teléfono todavía no terminó de sincronizarla.

## Actualización del 29/10/2026

El texto y el inventario de fuentes se contrastaron con `develop` de backoffice, revisión `27f57383ece1e01d62a2dba644dffd120b35494f`. Se incorporaron la edad actual y la antigüedad del último relevamiento (#123), el contenido del CSV de sujetos y el reporte nutricional mensual (#122). Los cambios de CI y E2E no agregan pasos de usuario.

Se renovaron o agregaron 16 capturas con Playwright: sujetos y detalle, mediciones y evolución, las pestañas de la ficha del establecimiento y los recorridos del reporte. Su revisión, fecha y modalidad de datos se registran individualmente en `inventario.json`. Las capturas nuevas muestran el backoffice actual con los fixtures MSW que trae el repositorio (Comedor Central Norte y otros ejemplos ficticios). Para sujetos, que no tienen un handler de listado en ese modo, se usó una API HTTP local de demostración con el mismo contrato; las mediciones usan los fixtures del repositorio.

Se comprobó la navegación, la generación de un mes nuevo en el modo de demostración, la regeneración de texto que habilita el PDF y el recálculo de un mes sin datos que pasa a tener ingresos en ese escenario. Estas comprobaciones no validan cálculo nutricional, persistencia real, generación de texto por IA ni el PDF servido por el backend. Los estados y límites restantes se contrastaron con el código; las imágenes históricas mantienen su procedencia original.

## Actualización del 19/11/2026

Se documentó el bloqueo y desbloqueo de usuarios ([backoffice#129](https://github.com/IngenieriaParaLaAlimentacion/backoffice/issues/129) y [backend#233](https://github.com/IngenieriaParaLaAlimentacion/backend/issues/233)). Se volvió a capturar la pantalla de usuarios (`web-usuarios`) y se agregaron la confirmación para bloquear (`web-usuario-bloquear`) y el aviso de una cuenta sin acceso (`web-acceso-sin-acceso`).

Las tres capturas usan el dataset compartido de [backend#219](https://github.com/IngenieriaParaLaAlimentacion/backend/pull/219), con una imagen del backend construida desde la rama `feat/block-users` (`c773280`) y el backoffice en `12e1776`, compilado para producción y servido contra un PostgreSQL descartable levantado con `e2e/compose.yml`. Las demás capturas conservan su escenario y su fecha: esta edición combina dos conjuntos de datos. El script que tomó las tres capturas no se versiona; sigue las convenciones de las capturas del 25/10/2026 (1440 × 1000, `es-AR`, huso de Buenos Aires, Chrome del sistema).

## Actualización del 05/12/2026

Se documentó la evaluación antropométrica por edad con las referencias de la OMS ([backoffice#132](https://github.com/IngenieriaParaLaAlimentacion/backoffice/issues/132) y [backend#237](https://github.com/IngenieriaParaLaAlimentacion/backend/issues/237)). Se volvieron a capturar sujetos y su detalle, mediciones y su evolución, y la ficha del establecimiento (1440 × 1080, `es-AR`, huso de Buenos Aires, Chrome del sistema), contra el backoffice en `050bc48` y un backend local construido desde `f1fb9ea` ([backend#242](https://github.com/IngenieriaParaLaAlimentacion/backend/pull/242)), con personas ficticias. Las demás capturas conservan su escenario y su fecha. El script que tomó las capturas no se versiona.

## Actualización del 14/12/2026

Se documentaron la pantalla **Sistema** ([backoffice#133](https://github.com/IngenieriaParaLaAlimentacion/backoffice/issues/133), integrada en [backoffice#137](https://github.com/IngenieriaParaLaAlimentacion/backoffice/pull/137)), en el capítulo nuevo `05-sistema.md`, y la carga de movimientos en otras medidas con conversión a la unidad base ([backoffice#135](https://github.com/IngenieriaParaLaAlimentacion/backoffice/pull/135)), en `04-nutrir.md`. El texto se contrastó con `develop` de backoffice, revisión `500f9c1`. Los demás cambios desde la actualización anterior (etiquetas de formularios, dependencias, pruebas y E2E) no agregan pasos de usuario.

Se agregaron cinco capturas de Sistema (`web-sistema-ia`, `web-sistema-consumo`, `web-sistema-almacenamiento`, `web-sistema-limpiar-fotos`, `web-sistema-correo`) y se volvió a capturar `web-movimiento-registrar` con una medida casera y su equivalencia. Se tomaron con Playwright (1440 × 1080, `es-AR`, huso de Buenos Aires, Chrome del sistema) sobre el backoffice en `500f9c1` en modo de demostración (`NEXT_PUBLIC_ENABLE_MSW=true`), con los fixtures que trae el repositorio y una cuenta de administrador: por eso el interruptor de toda la plataforma aparece como **Solo superadmin**. El script que tomó las capturas no se versiona.

En ese modo se comprobaron el apagado de la IA en un establecimiento, la vista previa de la limpieza de fotos, la verificación del correo, el selector de medidas en ingresos y egresos, su equivalencia y el aviso de una cantidad que se redondea a cero. Estas comprobaciones no validan el almacenamiento real, OpenRouter, un servidor de correo ni la conversión que hace el backend; los valores de las capturas son ficticios.

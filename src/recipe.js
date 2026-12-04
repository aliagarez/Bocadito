
import {
    $, api, session, account, esc, number, image,
    stored, store, toggleFavorite, announce
} from './api.js';

let user, recipe, portions, comparison, busy = false;

const recipeId = new URLSearchParams(location.search).get('id');
const notify = message => announce('#recipe-toast', message);


function renderRecipe() {
    $('#recipe-title').textContent = recipe.nombre_receta;
    $('.breadcrumb strong').textContent = recipe.nombre_receta;
    $('.recipe-description').textContent = recipe.descripcion;

    $('.recipe-eyebrow').textContent = recipe.etiquetas
        .map(t => t.nombre_etiqueta)
        .join(' · ') || 'RECETARIO';

    $('.recipe-meta').textContent =
        `${recipe.tiempo_preparacion} minutos · Por ${recipe.id_usuario?.nombre || 'Usuario'}`;

    $('.recipe-photo img').src = image(recipe);
    $('.recipe-photo img').alt = recipe.nombre_receta;

    $('.cooking-steps').innerHTML = recipe.instrucciones
        .split(/\n+/)
        .filter(x => x.trim())
        .map((step, i) => `<li><span>${String(i + 1).padStart(2, '0')}</span><div><p>${esc(step)}</p></div></li>`)
        .join('');

    $('#save-recipe span').textContent = stored(user, 'favorites').includes(recipeId)
        ? 'Receta guardada'
        : 'Guardar receta';
}


async function refresh() {
    comparison = null;
    busy = true;

    $('#less-portions').disabled = true;
    $('#more-portions').disabled = true;
    $('#mark-cooked').disabled = true;
    $('#add-shopping').disabled = true;

    try {
        const scaled = await api(`/recipes/${recipeId}/portions?portions=${portions}`);

        comparison = user
            ? await api(`/recipes/${recipeId}/availability?portions=${portions}`)
            : null;

        $('#portion-count').textContent = portions;

        const items = comparison
            ? comparison.ingredientes
            : scaled.ingredientes.map(i => ({
                nombre: i.id_ingrediente.nombre_ingrediente,
                necesario: i.cantidad,
                unidad: i.unidad
            }));

        $('.recipe-ingredient-grid').innerHTML = items.map(i => `
            <article class="recipe-ingredient ${comparison && !i.suficiente ? 'missing' : ''}">

                <p class="stock-status">
                    ${comparison ? (i.suficiente ? '✓ Tienes' : 'Te falta') : 'Ingrediente'}
                </p>

                <h3>${esc(i.nombre)}</h3>

                <strong>
                    ${number(i.necesario)} ${esc(i.unidad)} para la receta
                </strong>

                ${comparison ? `
                    <small>
                        En tu alacena: ${number(i.disponible)} ${esc(i.unidad)}
                    </small>

                    <span>
                        ${i.suficiente
                            ? 'Cantidad suficiente'
                            : `Faltan ${number(i.faltante)} ${esc(i.unidad)}`}
                    </span>
                ` : ''}

            </article>
        `).join('');

        const mensaje = $('#cook-message');

        if (comparison) {
            const missing = comparison.ingredientes.filter(i => !i.suficiente);

            $('.availability-summary').innerHTML = `
                <strong>
                    ${comparison.puede_cocinar
                        ? '✓ Sí puedes preparar esta receta'
                        : 'No tienes suficientes ingredientes'}
                </strong>

                <span>
                    ${comparison.ingredientes.length - missing.length}
                    de ${comparison.ingredientes.length}
                    cantidades suficientes.
                </span>
            `;

            $('#missing-list').innerHTML = missing.map(i => `
                <div class="shopping-item">
                    <div>
                        <strong>${esc(i.nombre)}</strong>
                        <span>
                            Faltan ${number(i.faltante)} ${esc(i.unidad)}
                        </span>
                    </div>
                </div>
            `).join('') || '<p>¡Tienes todo!</p>';

            $('#mark-cooked').disabled = !comparison.puede_cocinar;
            $('#add-shopping').disabled = !missing.length;

            // Aviso de disponibilidad
            if (comparison.puede_cocinar) {
                mensaje.textContent = '¡Tienes todos los ingredientes necesarios!';
                mensaje.style.color = '#586547';

            } else {
                const faltantes = missing.map(i =>
                    `${number(i.faltante)} ${i.unidad} de ${i.nombre}`
                );

                mensaje.textContent =
                    'No puedes cocinar esta receta. Te falta: ' +
                    faltantes.join(', ') + '.';

                mensaje.style.color = '#a3475a';
            }

        } else {
            $('.availability-summary').innerHTML = `
                <a href="/users/login.html">
                    Inicia sesión para comparar con tu alacena.
                </a>
            `;

            $('#missing-list').textContent =
                'Inicia sesión para ver lo que te falta.';

            mensaje.textContent =
                'Inicia sesión para comprobar tu alacena.';

            mensaje.style.color = '#a3475a';
        }

    } finally {
        busy = false;

        $('#less-portions').disabled = portions <= 1;
        $('#more-portions').disabled = portions >= 1000;
    }
}


async function change(delta) {
    if (busy || portions + delta < 1 || portions + delta > 1000) return;

    const old = portions;

    portions += delta;

    try {
        await refresh();

    } catch (e) {
        portions = old;
        notify(e.message);
    }
}


$('#less-portions').onclick = () => change(-1);

$('#more-portions').onclick = () => change(1);


$('#save-recipe').onclick = () => {
    const saved = toggleFavorite(user, recipeId);

    if (!user) return;

    $('#save-recipe span').textContent = saved
        ? 'Receta guardada'
        : 'Guardar receta';

    notify(
        saved
            ? 'Guardada en favoritas.'
            : 'Eliminada de favoritas.'
    );
};


$('#share-recipe').onclick = async () => {
    try {
        await navigator.clipboard.writeText(location.href);

        notify('Enlace copiado.');

    } catch {
        prompt('Copia el enlace de la receta:', location.href);
    }
};


$('#cooking-mode').onclick = () => {
    const on = document.body.classList.toggle('cooking-mode');

    $('#cooking-mode span').textContent = on
        ? 'Salir del modo cocina'
        : 'Modo cocina';

    if (on) $('#preparation-title').scrollIntoView({ behavior: 'smooth' });
};


$('#add-shopping').onclick = () => {
    if (!user || !comparison) return;

    const list = stored(user, 'shopping');

    for (const i of comparison.ingredientes.filter(i => !i.suficiente)) {
        const existing = list.find(x =>
            x.id_ingrediente === i.id_ingrediente &&
            x.unidad === i.unidad
        );

        if (existing) {
            existing.cantidad = Math.max(existing.cantidad, i.faltante);

        } else {
            list.push({
                id_ingrediente: i.id_ingrediente,
                nombre: i.nombre,
                cantidad: i.faltante,
                unidad: i.unidad
            });
        }
    }

    store(user, 'shopping', list);

    notify('Faltantes guardados en tu lista de compras.');
};


$('#mark-cooked').onclick = async () => {
    if (
        busy ||
        !comparison?.puede_cocinar ||
        !confirm('¿Confirmas que cocinaste estas porciones? Se descontarán los ingredientes.')
    ) return;

    busy = true;

    $('#mark-cooked').disabled = true;
    $('#less-portions').disabled = true;
    $('#more-portions').disabled = true;

    try {
        const result = await api(
            `/recipes/${recipeId}/cook`,
            'POST',
            { portions }
        );

        notify(result.message);

        const pantry = await api('/users/pantry');

        account(user, pantry.filter(i => i.cantidad > 0).length);

    } catch (e) {
        notify(e.message);

    } finally {
        try {
            await refresh();

        } catch (e) {
            notify(e.message);
        }
    }
};


async function init() {
    if (!recipeId) throw new Error('Selecciona una receta desde el recetario.');

    user = await session();

    const pantry = user
        ? await api('/users/pantry')
        : [];

    account(user, pantry.filter(i => i.cantidad > 0).length);

    recipe = await api('/recipes/' + encodeURIComponent(recipeId));

    portions = recipe.porciones_base;

    renderRecipe();

    await refresh();

    $('main').hidden = false;
}


init().catch(e => $('#recipe-error').textContent = e.message);

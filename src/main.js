
import {
    $, api, allRecipes, session, account, esc, image,
    stored, toggleFavorite, announce, number
} from './api.js';

let user, pantry = [], request = 0, activeFilter = 'all';

const grid = $('#recipe-grid');
const featured = $('.featured');
const search = $('#recipe-search');
const params = new URLSearchParams(location.search);

$('#favorites-only').checked = params.has('favoritas');
$('#pantry-only').checked = params.has('alacena');

const options = (items, name) => items.length
    ? items.map(i => `<label class="filter-choice"><input type="checkbox" value="${esc(i._id)}"><span>${esc(i[name] + (i.id_usuario?.nombre ? ' · ' + i.id_usuario.nombre : ''))}</span></label>`).join('')
    : '<p class="filter-empty">No hay opciones todavía.</p>';


function normalize(value) {
    return value.toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .replace(/\s+/g, '-');
}


const categories = {
    rapida: ['rapida', 'rapidas', 'rapido', 'rapidos'],
    vegetariana: ['vegetariana', 'vegetarianas', 'vegetariano', 'vegetarianos'],
    desayuno: ['desayuno', 'desayunos'],
    dulce: ['dulce', 'dulces'],
    'sin-horno': ['sin-horno']
};


function matchesCategory(recipe) {
    return activeFilter === 'all' || recipe.etiquetas.some(t =>
        categories[activeFilter].includes(normalize(t.nombre_etiqueta))
    );
}


function selectCategory(value) {
    activeFilter = value;

    document.querySelectorAll('[data-filter]').forEach(button => {
        const selected = button.dataset.filter === value;

        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
    });
}


function status(result) {
    if (!result) return 'Inicia sesión para comparar';

    return result.puede_cocinar
        ? '✓ Tienes todo'
        : 'Te faltan ingredientes';
}


function missing(result) {
    if (!result) return '';

    return result.ingredientes
        .filter(i => !i.suficiente)
        .map(i => `${i.nombre} (${number(i.faltante)} ${i.unidad})`)
        .join(', ');
}


function countText(result) {
    if (!result) return 'Consulta los ingredientes';

    return `${result.ingredientes.filter(i => i.suficiente).length} de ${result.ingredientes.length} ingredientes`;
}


function card(r, result, variant = 'cream') {
    const saved = stored(user, 'favorites').includes(r._id);

    const art = variant === 'wide'
        ? ['tortilla-art', 'b8663.svg', '4be02.svg', 'c6adb.svg']
        : variant === 'pink'
            ? ['pancake-art', 'b62bf.svg', '6411e.svg', '82a2d.svg']
            : ['cream-art', '2045f.svg', '0d50a.svg', 'f3d79.png'];

    return `<article class="recipe-card recipe-item"><div class="dish-art ${art[0]}"><img class="back back-one" src="public/assets/${art[1]}" alt=""><img class="back back-two" src="public/assets/${art[2]}" alt=""><img class="dish" src="${esc(image(r))}" alt="${esc(r.nombre_receta)}"><img class="dish-ring" src="public/assets/${art[3]}" alt=""><span class="${variant === 'wide' ? 'available' : 'availability'}">${status(result)}</span><button class="favorite ${saved ? 'saved' : ''}" data-favorite="${r._id}" type="button" aria-label="Guardar receta" aria-pressed="${saved}">${saved ? '♥' : '♡'}</button></div><div class="card-copy"><small>${esc(r.etiquetas.map(t => t.nombre_etiqueta).join(' · ') || 'RECETA')}</small><h3>${esc(r.nombre_receta)}</h3><p>${r.tiempo_preparacion} min · ${r.porciones_base} porciones</p><strong><img src="public/assets/ea296.svg" alt="">${countText(result)}</strong><p>${esc(missing(result))}</p><a class="primary-button" href="/receta.html?id=${r._id}">Ver receta →</a></div></article>`;
}


async function updateRecipes() {
    const current = ++request;

    $('#catalog-error').textContent = 'Cargando recetas…';

    try {
        const query = new URLSearchParams({
            search: search.value.trim(),
            sort: $('#sort-recipes').value
        });

        for (const [selector, key] of [
            ['#filter-ingredients', 'ingredients'],
            ['#filter-tags', 'tags']
        ]) {
            const ids = Array.from(
                $(selector).querySelectorAll('input:checked')
            ).map(o => o.value);

            if (ids.length) query.set(key, ids.join(','));
        }

        let recipes = await allRecipes('/recipes', query);

        recipes = recipes.filter(matchesCategory);

        if ($('#favorites-only').checked) {
            recipes = recipes.filter(r =>
                stored(user, 'favorites').includes(r._id)
            );
        }

        const rows = await Promise.all(
            recipes.map(async r => ({
                r,
                result: user
                    ? await api(`/recipes/${r._id}/availability`)
                    : null
            }))
        );

        if (current !== request) return;

        const visible = rows.filter(x =>
            !$('#pantry-only').checked || x.result?.puede_cocinar
        );

        $('#result-count').textContent = visible.length;
        $('#empty-state').hidden = visible.length !== 0;
        featured.hidden = !visible.length;

        if (visible.length) {
            const { r, result } = visible[0];

            $('.featured-image > img').src = image(r);
            $('.featured-image > img').alt = r.nombre_receta;
            $('.featured-image .badge').textContent = 'RECETA DESTACADA';
            $('.featured-image .almost').textContent = status(result);

            const fav = $('.featured .favorite');
            fav.dataset.favorite = r._id;

            const saved = stored(user, 'favorites').includes(r._id);

            fav.textContent = saved ? '♥' : '♡';
            fav.classList.toggle('saved', saved);
            fav.setAttribute('aria-pressed', saved);

            $('.featured-info h3').textContent = r.nombre_receta;

            $('.featured-info .kicker').textContent =
                r.etiquetas.map(t => t.nombre_etiqueta).join(' · ')
                || 'receta destacada ♡';

            $('.featured-info .meta').innerHTML =
                '<img src="public/assets/89b63.svg" alt="">' +
                esc(`${r.tiempo_preparacion} min · ${r.porciones_base} porciones`);

            $('.featured-info .match strong').innerHTML =
                '<img src="public/assets/144ce.svg" alt="">' +
                esc(countText(result));

            $('.featured-info .match span').textContent = missing(result);

            $('.featured-info .primary-button').href =
                '/receta.html?id=' + r._id;
        }

        const second = $('#secondary-feature');

        second.hidden = visible.length < 2;

        if (visible.length >= 2) {
            const holder = document.createElement('div');

            holder.innerHTML = card(
                visible[1].r,
                visible[1].result,
                'wide'
            );

            second.innerHTML = holder.firstElementChild.innerHTML;
        }

        grid.innerHTML = visible.slice(2)
            .map((x, i) => card(x.r, x.result, i % 2 ? 'pink' : 'cream'))
            .join('');

        $('#catalog-error').textContent = '';

    } catch (e) {
        if (current === request) {
            grid.innerHTML = '';
            featured.hidden = true;
            $('#secondary-feature').hidden = true;
            $('#result-count').textContent = '0';
            $('#empty-state').hidden = true;
            $('#catalog-error').textContent = e.message;
        }
    }
}


let timer;

search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(updateRecipes, 250);
});


for (const selector of [
    '#filter-ingredients',
    '#filter-tags',
    '#sort-recipes',
    '#pantry-only',
    '#favorites-only'
]) {
    $(selector).addEventListener('change', updateRecipes);
}


$('#clear-filters').onclick = () => {
    search.value = '';

    for (const o of document.querySelectorAll(
        '#filter-ingredients input,#filter-tags input'
    )) {
        o.checked = false;
    }

    selectCategory('all');

    $('#pantry-only').checked = false;
    $('#favorites-only').checked = false;

    updateRecipes();
};


document.querySelectorAll('[data-filter]').forEach(button =>
    button.addEventListener('click', () => {
        selectCategory(button.dataset.filter);
        updateRecipes();
    })
);


$('.more-filters').onclick = () => {
    const panel = $('#advanced-filters');

    panel.hidden = !panel.hidden;

    $('.more-filters').setAttribute(
        'aria-expanded',
        String(!panel.hidden)
    );
};


if ($('#favorites-only').checked) $('.more-filters').click();


document.addEventListener('click', e => {
    const button = e.target.closest('[data-favorite]');

    if (!button) return;

    const saved = toggleFavorite(user, button.dataset.favorite);

    if (!user) return;

    button.textContent = saved ? '♥' : '♡';
    button.classList.toggle('saved', saved);
    button.setAttribute('aria-pressed', saved);

    announce(
        '#toast',
        saved
            ? 'Receta guardada en favoritas'
            : 'Receta quitada de favoritas'
    );

    if ($('#favorites-only').checked) updateRecipes();
});


async function init() {
    user = await session();

    if (user) {
        pantry = await api('/users/pantry');

        $('#hero-title').replaceChildren(
            document.createTextNode('¿Qué se cocina'),
            document.createElement('br'),
            document.createTextNode(`hoy, ${user.nombre}?`)
        );

        $('#pantry-summary').textContent =
            `Tienes ${pantry.filter(i => i.cantidad > 0).length} ingredientes en tu alacena.`;

        $('#pantry-preview').textContent = pantry.slice(0, 3)
            .map(i =>
                `${i.id_ingrediente.nombre_ingrediente} · ${number(i.cantidad)} ${i.unidad}`
            )
            .join(' · ');

    } else {
        $('#pantry-only').checked = false;
        $('#pantry-only').disabled = true;
        $('#favorites-only').checked = false;
        $('#favorites-only').disabled = true;
    }

    account(user, pantry.filter(i => i.cantidad > 0).length);

    $('#filter-ingredients').innerHTML = options(
        await api('/ingredients'),
        'nombre_ingrediente'
    );

    $('#filter-tags').innerHTML = options(
        await api('/public-tags'),
        'nombre_etiqueta'
    );

    await updateRecipes();
}


init().catch(e => $('#catalog-error').textContent = e.message);

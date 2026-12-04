import { $, api, allRecipes, session, account, esc, number, id, image, announce, catalogIngredient, clearSession, stored, store } from './api.js';

let user, pantry = [], recipes = [], tags = [], category = 'Todos', editingId = null;


const grid = $('#ingredient-grid'), recipeGrid = $('#my-recipes-grid'), dialog = $('#recipe-dialog');
const notify = message => { announce('#profile-toast', message); if ($('#profile-dialog').open) $('#profile-feedback').textContent=message; if ($('#recipe-dialog').open) $('#recipe-feedback').textContent=message; }; 
const units = ['g','kg','ml','l','unidades','cabeza','dientes','cucharada','cucharadita','taza','hojas','pizca'];
const pictures = {pasta:'profile-b3c1b.png', tomate:'profile-822e9.png', ajo:'profile-aa8ce.png', 'aceite de oliva':'profile-ce856.png', sal:'profile-d362b.png', parmesano:'profile-f37c1.png', huevo:'profile-a654d.png', huevos:'profile-a654d.png', leche:'profile-a74f8.png'};

function renderProfile() {
  $('#profile-name').textContent=user.nombre; $('#profile-bio').textContent=user.correo; $('#profile-initial').textContent=user.nombre[0].toUpperCase();
  account(user,pantry.filter(i=>i.cantidad>0).length);
}

function renderPantry() {
  let visible=pantry.filter(i=>category==='Todos'||i.categoria===category);
  if($('#inventory-sort').value==='name') visible.sort((a,b)=>a.id_ingrediente.nombre_ingrediente.localeCompare(b.id_ingrediente.nombre_ingrediente));
  else visible.sort((a,b)=>a.categoria.localeCompare(b.categoria));
  grid.innerHTML=visible.map(i=>{const name=i.id_ingrediente.nombre_ingrediente;return `<article class="ingredient-card" data-id="${i._id}"><header><small>${esc(i.categoria)}</small><button class="delete-ingredient" type="button" aria-label="Eliminar ingrediente"><img src="/assets/profile-ab365.svg" alt="" width="15"/></button></header>${pictures[name.toLowerCase()]?`<img class="ingredient-photo" src="/assets/${pictures[name.toLowerCase()]}" alt="">`:'<div class="ingredient-photo ingredient-placeholder" aria-hidden="true">♥</div>'}<h3>${esc(name)}</h3><button class="edit-amount" type="button" aria-label="Editar cantidad"><span>${number(i.cantidad)} ${esc(i.unidad)}</span><img src="/assets/profile-166ef.svg" alt="" width="14"/></button></article>`;}).join('') || '<p class="inventory-empty">No hay ingredientes en esta categoría.</p>';
  for(const button of document.querySelectorAll('#inventory-filters button')) {button.classList.toggle('active',button.dataset.category===category);button.querySelector('b').textContent=pantry.filter(i=>button.dataset.category==='Todos'||i.categoria===button.dataset.category).length;}
  $('.pantry-total').textContent=pantry.length; renderProfile();
}



async function loadCatalog() { const list=await api('/ingredients'); $('#ingredient-options').innerHTML=list.map(i=>`<option value="${esc(i.nombre_ingrediente)}"></option>`).join(''); }
$('#ingredient-form').onsubmit=async e=>{e.preventDefault();try{const ingredient=await catalogIngredient($('#ingredient-name').value);pantry=await api('/users/pantry','POST',{id_ingrediente:ingredient._id,cantidad:Number($('#ingredient-amount').value),unidad:$('#ingredient-unit').value,categoria:$('#ingredient-category').value});e.target.reset();category='Todos';renderPantry();await loadCatalog();notify('Ingrediente guardado en tu alacena.');}catch(err){notify(err.message);}};
$('#inventory-filters').onclick=e=>{const button=e.target.closest('button');if(button){category=button.dataset.category;renderPantry();}};
$('#inventory-sort').onchange=renderPantry;
grid.onclick=async e=>{const card=e.target.closest('[data-id]');if(!card)return;const item=pantry.find(i=>i._id===card.dataset.id);try{if(e.target.closest('.delete-ingredient')){if(!confirm('¿Quitar este ingrediente?'))return;pantry=await api('/users/pantry/'+item._id,'DELETE');}else if(e.target.closest('.edit-amount')){const value=prompt('Nueva cantidad en '+item.unidad,number(item.cantidad));if(value===null)return;if(value.trim()===''||!Number.isFinite(Number(value))||Number(value)<0)throw new Error('Cantidad inválida.');pantry=await api('/users/pantry/'+item._id,'PUT',{cantidad:Number(value)});}else return;renderPantry();notify('Alacena actualizada.');}catch(err){notify(err.message);}};
$('#edit-profile').onclick=()=>{$('#profile-name-input').value=user.nombre;$('#profile-email-input').value=user.correo;$('#profile-feedback').textContent='';$('#profile-dialog').showModal();};
$('#cancel-profile').onclick=()=>{$('#profile-dialog').close();$('#password-form').reset();$('#recovery-result').textContent='';};
$('#profile-form').onsubmit=async e=>{e.preventDefault();try{const data=await api('/users/profile','PUT',{nombre:$('#profile-name-input').value,correo:$('#profile-email-input').value});user=data.user;renderProfile();notify('Perfil actualizado.');}catch(err){notify(err.message);}};
$('#password-form').onsubmit=async e=>{e.preventDefault();try{await api('/users/password','PUT',{password_actual:$('#current-password').value,password_nueva:$('#new-password').value});e.target.reset();notify('Contraseña actualizada.');}catch(err){notify(err.message);}};
$('#recovery-code').onclick=async()=>{try{const result=await api('/users/recovery-code','POST');$('#recovery-result').textContent=result.codigo;}catch(err){notify(err.message);}};
$('#logout').onclick=async()=>{try{await api('/users/logout','POST');}catch(err){if(err.status!==401){notify(err.message);return;}}clearSession();location.href='/index.html';};



function renderRecipes() {
  const query=$('#recipe-search-profile').value.toLowerCase().trim();const visible=recipes.filter(r=>`${r.nombre_receta} ${r.descripcion}`.toLowerCase().includes(query));
  $('#my-recipes-count').textContent=`${visible.length} recetas`;
  recipeGrid.innerHTML=visible.map(r=>`<article class="personal-recipe-card"><div class="personal-recipe-art"><img src="${esc(image(r))}" alt="" width="90" height="90" style="object-fit:cover;border-radius:12px"></div><div class="personal-recipe-copy"><span class="personal-recipe-tag">${esc(r.etiquetas.map(t=>t.nombre_etiqueta).join(' · ')||'RECETA PERSONAL')}</span><h3>${esc(r.nombre_receta)}</h3><p>${esc(r.descripcion)}</p><div class="personal-recipe-meta"><span>${r.tiempo_preparacion} min</span><span>${r.porciones_base} porciones</span></div><div class="personal-recipe-actions"><a class="recipe-view-button" href="/receta.html?id=${r._id}">Ver receta</a><button class="recipe-edit-button" data-action="edit" data-id="${r._id}">Editar</button><button class="recipe-delete-button" data-action="delete" data-id="${r._id}" aria-label="Eliminar receta">×</button></div></div></article>`).join('')||'<p class="recipes-empty">No hay recetas. Crea una nueva o cambia tu búsqueda.</p>';
}
async function loadRecipes(){recipes=await allRecipes('/my-recipes');renderRecipes();}




function renderTags(){
  $('#tags-grid').innerHTML=tags.map(t=>`<article class="ingredient-card"><h3>#${esc(t.nombre_etiqueta)}</h3><button class="secondary-button" data-tag="${t._id}" data-action="rename">Editar</button><button class="secondary-button" data-tag="${t._id}" data-action="delete">Eliminar</button></article>`).join('')||'<p>No tienes etiquetas.</p>';
  $('#recipe-tag-input').innerHTML=tags.map(t=>`<option value="${t._id}">${esc(t.nombre_etiqueta)}</option>`).join('');
}



async function loadTags(){tags=await api('/tags');renderTags();}
$('#tag-form').onsubmit=async e=>{e.preventDefault();try{await api('/tags','POST',{nombre_etiqueta:$('#tag-name-input').value.trim()});e.target.reset();await loadTags();notify('Etiqueta creada.');}catch(err){notify(err.message);}};
$('#tags-grid').onclick=async e=>{const b=e.target.closest('[data-tag]');if(!b)return;try{if(b.dataset.action==='delete'){if(!confirm('¿Eliminar etiqueta? Se quitará de tus recetas.'))return;await api('/tags/'+b.dataset.tag,'DELETE');}else{const value=prompt('Nuevo nombre',tags.find(t=>t._id===b.dataset.tag).nombre_etiqueta);if(value===null)return;await api('/tags/'+b.dataset.tag,'PUT',{nombre_etiqueta:value});}await loadTags();await loadRecipes();notify('Etiquetas actualizadas.');}catch(err){notify(err.message);}};



function addIngredientRow(item){
  const row=document.createElement('div');row.className='recipe-ingredient-row';const unit=item?.unidad||'g';const choices=[...new Set([...units,unit])];
  row.innerHTML=`<input class="row-name" list="ingredient-options" aria-label="Ingrediente" placeholder="Ingrediente" maxlength="60" required value="${esc(item?.id_ingrediente?.nombre_ingrediente||'')}"><input class="row-amount" type="number" min="0.000001" step="any" required aria-label="Cantidad" placeholder="Cantidad" value="${esc(item?.cantidad||'')}"><select class="row-unit" aria-label="Unidad">${choices.map(u=>`<option value="${esc(u)}" ${u===unit?'selected':''}>${esc(u)}</option>`).join('')}</select><button type="button" class="secondary-button" aria-label="Quitar ingrediente">×</button>`;
  row.querySelector('button').onclick=()=>row.remove();$('#recipe-ingredients-input').append(row);
}



function openRecipe(recipe){
  $('#recipe-form').reset();$('#recipe-feedback').textContent='';$('#recipe-ingredients-input').innerHTML='';editingId=recipe?recipe._id:null;$('#recipe-dialog-title').textContent=recipe?'Editar receta':'Crear receta';
  if(recipe){$('#recipe-title-input').value=recipe.nombre_receta;$('#recipe-time-input').value=recipe.tiempo_preparacion;$('#recipe-servings-input').value=recipe.porciones_base;$('#recipe-description-input').value=recipe.descripcion;$('#recipe-image-input').value=recipe.imagen_url||'';$('#recipe-steps-input').value=recipe.instrucciones;for(const item of recipe.ingredientes)addIngredientRow(item);for(const o of $('#recipe-tag-input').options)o.selected=recipe.etiquetas.some(t=>id(t)===o.value);}else addIngredientRow();dialog.showModal();
}


$('#create-recipe-button').onclick=()=>openRecipe();$('#add-recipe-ingredient').onclick=()=>addIngredientRow();$('#cancel-recipe-dialog').onclick=$('#close-recipe-dialog').onclick=()=>dialog.close();$('#recipe-search-profile').oninput=renderRecipes;
recipeGrid.onclick=async e=>{const b=e.target.closest('[data-action]');if(!b)return;const recipe=recipes.find(r=>r._id===b.dataset.id);if(b.dataset.action==='edit'){openRecipe(recipe);return;}if(confirm('¿Eliminar esta receta?'))try{await api('/recipes/'+recipe._id,'DELETE');await loadRecipes();notify('Receta eliminada.');}catch(err){notify(err.message);}};
$('#recipe-form').onsubmit=async e=>{e.preventDefault();const button=e.submitter;button.disabled=true;try{
 
  const rows=document.querySelectorAll('.recipe-ingredient-row');if(!rows.length)throw new Error('Agrega al menos un ingrediente.');const ingredientes=[];
  for(const row of rows){const name=row.querySelector('.row-name').value.trim();if(!name)throw new Error('El nombre del ingrediente es obligatorio.');const item=await catalogIngredient(name);ingredientes.push({id_ingrediente:item._id,cantidad:Number(row.querySelector('.row-amount').value),unidad:row.querySelector('.row-unit').value});}
 
  const etiquetas=Array.from($('#recipe-tag-input').selectedOptions).map(o=>o.value);const newTag=$('#new-tag-input').value.trim();if(newTag){let tag=tags.find(t=>t.nombre_etiqueta.toLowerCase()===newTag.toLowerCase());if(!tag)tag=await api('/tags','POST',{nombre_etiqueta:newTag});if(!etiquetas.includes(tag._id))etiquetas.push(tag._id);}
 
  const body={nombre_receta:$('#recipe-title-input').value.trim(),descripcion:$('#recipe-description-input').value.trim(),instrucciones:$('#recipe-steps-input').value.trim(),tiempo:Number($('#recipe-time-input').value),porciones:Number($('#recipe-servings-input').value),ingredientes,etiquetas,imagen_url:$('#recipe-image-input').value.trim()};
 
  await api(editingId?'/recipes/'+editingId:'/recipes',editingId?'PUT':'POST',body);dialog.close();await loadRecipes();await loadTags();await loadCatalog();notify('Receta guardada.');
}catch(err){notify(err.message);}finally{button.disabled=false;}};
function renderShopping(){const list=stored(user,'shopping');$('#shopping-list-profile').innerHTML=list.map(i=>`<li>${esc(i.nombre)} · ${number(i.cantidad)} ${esc(i.unidad)}</li>`).join('')||'<li>Sin ingredientes pendientes.</li>';}
$('#clear-shopping').onclick=()=>{store(user,'shopping',[]);renderShopping();};
async function init(){user=await session(true);if(!user)return;pantry=await api('/users/pantry');renderPantry();renderShopping();await loadCatalog();await loadTags();await loadRecipes();$('main').hidden=false;if(new URLSearchParams(location.search).has('crear'))openRecipe();}
init().catch(err=>notify(err.message));

$('#profile-dialog').addEventListener('close',()=>{$('#recovery-result').textContent='';$('#password-form').reset();});
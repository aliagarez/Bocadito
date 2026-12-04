// El mismo Express sirve HTML, CSS, JS y la API: no hay otro puerto.
export const $ = selector => document.querySelector(selector);
export const token = () => localStorage.getItem('bocadito_token') || sessionStorage.getItem('bocadito_token');
export function clearSession() { localStorage.removeItem('bocadito_token'); sessionStorage.removeItem('bocadito_token'); }
export async function api(path, method = 'GET', body) {
  const headers = {};
  if (token()) headers['x-auth'] = token();
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.message || 'No se pudo completar la solicitud.');
    error.status = response.status;
    if (response.status === 401 && token() && path !== '/users/password') clearSession();
    throw error;
  }
  return data;
}
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
export const number = n => Number(Number(n).toFixed(4));
export const id = value => String(value?._id || value);
export const image = recipe => /^(https?:\/\/|\/public\/assets\/)/i.test(recipe.imagen_url || '') ? recipe.imagen_url : '/public/assets/22c57.png';
export async function allRecipes(path = '/recipes', params = new URLSearchParams()) {
  const recipes = [];
  const query = new URLSearchParams(params);
  query.set('limit', '50');
  let page = 1, result;
  do {
    query.set('page', String(page));
    result = await api(path + '?' + query);
    recipes.push(...result.data);
    page++;
  } while (page <= result.totalPages);
  return recipes;
}
export function announce(selector, message) {
  const toast = $(selector);
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3500);
}
export async function session(required = false) {
  if (token()) {
    try { return await api('/users/profile'); }
    catch (e) { if (e.status !== 401) throw e; }
  }
  if (required) window.location.replace('/users/login.html');
  return null;
}
export function account(user, count) {
  const el = $('.account');
  if (!user) { el.innerHTML = '<a class="primary-button" href="/users/login.html">Iniciar sesión</a> <a href="/users/register.html">Crear cuenta</a>'; return; }
  el.innerHTML = `<a class="pantry-button" href="/perfil.html#alacena"><img src="/public/assets/280c1.svg" alt="" width="20" height="20"><span>Alacena · ${count}</span></a><a class="avatar" href="/perfil.html" aria-label="Mi perfil">${esc(user.nombre.slice(0,2).toUpperCase())}</a>`;
}
export function stored(user, key) {
  if (!user) return [];
  try { return JSON.parse(localStorage.getItem('bocadito-' + user.id + '-' + key)) || []; } catch { return []; }
}
export function store(user, key, value) { localStorage.setItem('bocadito-' + user.id + '-' + key, JSON.stringify(value)); }
export function toggleFavorite(user, recipeId) {
  if (!user) { location.href = '/users/login.html'; return false; }
  const items = stored(user, 'favorites');
  const saved = !items.includes(recipeId);
  store(user, 'favorites', saved ? [...items, recipeId] : items.filter(x => x !== recipeId));
  return saved;
}
export async function catalogIngredient(name) {
  const key = text => text.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const list = await api('/ingredients');
  const existing = list.find(item => key(item.nombre_ingrediente) === key(name));
  if (existing) return existing;
  try { return await api('/ingredients', 'POST', { nombre_ingrediente: name.trim() }); }
  catch (err) {
    const refreshed = await api('/ingredients');
    const match = refreshed.find(item => key(item.nombre_ingrediente) === key(name));
    if (match) return match;
    throw err;
  }
}

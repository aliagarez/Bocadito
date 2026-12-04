const express = require('express');
const User = require('../models/User');
const Ingredient = require('../models/Ingredient');
const HttpError = require('../utils/HttpError');
const { auth } = require('../middleware/auth');
const { isValidId } = require('../utils/validators');
const { unitInfo, ingredientId } = require('../utils/pantry');
const router = express.Router();
router.use(auth);
async function getUser(req) { return User.findById(req.user.id); }
async function sendPantry(user, res, status = 200) {
    await user.populate('alacena.id_ingrediente', 'nombre_ingrediente');
    res.status(status).json(user.alacena);
}
function amount(value, allowZero = false) {
    if (value === '' || value === null || !['number', 'string'].includes(typeof value) || !Number.isFinite(Number(value)) || Number(value) < 0 || (!allowZero && Number(value) === 0)) throw new HttpError(400, 'Cantidad inválida.');
    return Number(value);
}
router.get('/', async (req, res) => sendPantry(await getUser(req), res));
router.post('/', async (req, res) => {
    const { id_ingrediente, unidad, categoria = 'Básicos' } = req.body || {};
    const cantidad = amount(req.body?.cantidad);
    if (!isValidId(id_ingrediente) || !(await Ingredient.exists({ _id: id_ingrediente }))) throw new HttpError(400, 'Ingrediente inválido.');
    if (typeof unidad !== 'string' || !unidad.trim() || unidad.length > 20 || !['Frescos', 'Básicos', 'Lácteos', 'Otros'].includes(categoria)) throw new HttpError(400, 'Unidad o categoría inválida.');
    const user = await getUser(req);
    const [base, factor] = unitInfo(unidad);
    const existing = user.alacena.find(i => ingredientId(i.id_ingrediente) === id_ingrediente && unitInfo(i.unidad)[0] === base);
    if (existing) existing.cantidad += cantidad * factor / unitInfo(existing.unidad)[1];
    else user.alacena.push({ id_ingrediente, cantidad, unidad: unidad.trim(), categoria });
    await user.save();
    return sendPantry(user, res, existing ? 200 : 201);
});
router.put('/:id', async (req, res) => {
    const user = await getUser(req);
    const item = user.alacena.id(req.params.id);
    if (!item) throw new HttpError(404, 'Ingrediente no encontrado en tu alacena.');
    item.cantidad = amount(req.body?.cantidad, true);
    await user.save();
    return sendPantry(user, res);
});
router.delete('/:id', async (req, res) => {
    const user = await getUser(req);
    const item = user.alacena.id(req.params.id);
    if (!item) throw new HttpError(404, 'Ingrediente no encontrado en tu alacena.');
    item.deleteOne();
    await user.save();
    return sendPantry(user, res);
});
module.exports = router;

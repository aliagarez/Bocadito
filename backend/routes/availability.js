const express = require('express');
const User = require('../models/User');
const Recipe = require('../models/Recipe');
const HttpError = require('../utils/HttpError');
const { auth } = require('../middleware/auth');
const { isValidId } = require('../utils/validators');
const { availability, deduct } = require('../utils/pantry');
const router = express.Router();
async function getRecipe(id) {
    if (!isValidId(id)) throw new HttpError(400, 'ID inválido.');
    const recipe = await Recipe.findById(id).populate('ingredientes.id_ingrediente', 'nombre_ingrediente');
    if (!recipe) throw new HttpError(404, 'Receta no encontrada.');
    return recipe;
}
function portions(value, recipe) {
    const n = value === undefined ? recipe.porciones_base : Number(value);
    if (!Number.isInteger(n) || n < 1 || n > 1000) throw new HttpError(400, 'Las porciones deben ser un entero entre 1 y 1000.');
    return n;
}
router.get('/:id/availability', auth, async (req, res) => {
    const recipe = await getRecipe(req.params.id);
    const user = await User.findById(req.user.id);
    res.json(availability(recipe, user.alacena, portions(req.query.portions, recipe)));
});
router.post('/:id/cook', auth, async (req, res) => {
    const recipe = await getRecipe(req.params.id);
    const user = await User.findById(req.user.id);
    const n = portions(req.body?.portions, recipe);
    const result = availability(recipe, user.alacena, n);
    if (!deduct(user.alacena, result)) return res.status(409).json({ message: 'No tienes suficientes ingredientes.', ...result });
    await user.save();
    res.json({ message: 'Receta cocinada; alacena actualizada.', ...availability(recipe, user.alacena, n) });
});
module.exports = router;

const express = require('express');
const Tag = require('../models/Tag');
const Recipe = require('../models/Recipe');
const router = express.Router();

router.get('/', async (req, res) => {
    const ids = await Recipe.distinct('etiquetas');
    res.json(await Tag.find({ _id: { $in: ids } }, 'nombre_etiqueta id_usuario').populate('id_usuario', 'nombre').sort({ nombre_etiqueta: 1 }));
});
module.exports = router;

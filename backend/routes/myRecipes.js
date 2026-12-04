
const express = require('express');
const { auth } = require('../middleware/auth');
const { paginatedSearch } = require('./recipes');

const router = express.Router();


router.get('/', auth, async (req, res) => {
    res.json(await paginatedSearch(req.query, { id_usuario: req.user.id }));
});

module.exports = router;

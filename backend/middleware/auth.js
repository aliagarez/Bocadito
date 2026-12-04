const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const HttpError = require('../utils/HttpError');

async function auth(req, res, next) {
    let token = req.get('x-auth');
    const authorization = req.get('authorization');
    if (!token && authorization?.startsWith('Bearer ')) token = authorization.slice(7);
    if (!token) throw new HttpError(401, 'Inicia sesión para continuar.');
    let payload;
    try { payload = jwt.verify(token, process.env.JWT_SECRET); }
    catch (err) { throw new HttpError(401, 'Sesión inválida o vencida.'); }
    if (!payload.id || !payload.jti) throw new HttpError(401, "Inicia sesión nuevamente.");
    const user = await User.findOne({ _id: payload.id, sesiones: { $elemMatch: { id: payload.jti, expira: { $gt: new Date() } } } });
    if (!user) throw new HttpError(401, 'La sesión ya no está activa.');
    req.user = { id: String(user._id), nombre: user.nombre, correo: user.correo, rol: user.rol, session: payload.jti };
    next();
}

async function signToken(user) {
    const id = crypto.randomUUID();
    const token = jwt.sign({ id: String(user._id) }, process.env.JWT_SECRET,
        { jwtid: id, expiresIn: process.env.JWT_EXPIRES_IN || '2h' });
    await User.updateOne({ _id: user._id }, { $pull: { sesiones: { expira: { $lte: new Date() } } } });
    await User.updateOne({ _id: user._id }, { $push: { sesiones: { id, expira: new Date(jwt.decode(token).exp * 1000) } } });
    return token;
}
module.exports = { auth, signToken };

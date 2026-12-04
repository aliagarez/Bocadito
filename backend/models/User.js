const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        nombre: {
            type: String,
            required: [true, 'El nombre es obligatorio.'],
            trim: true,
            minlength: [2, 'El nombre debe tener al menos 2 caracteres.'],
            maxlength: [60, 'El nombre no puede tener más de 60 caracteres.']
        },
        correo: {
            type: String,
            required: [true, 'El correo es obligatorio.'],
            unique: true,
            trim: true,
            lowercase: true,
            match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'El correo no tiene un formato válido.']
        },
        // Se guarda como "salt:hash" (ver utils/password.js). Nunca se devuelve en las consultas.
        password: {
            type: String,
            required: [true, 'La contraseña es obligatoria.'],
            select: false
        },
        alacena: [{
            id_ingrediente: { type: mongoose.Schema.Types.ObjectId, ref: 'Ingredient', required: true },
            cantidad: { type: Number, min: 0, required: true },
            unidad: { type: String, required: true },
            categoria: { type: String, default: 'Básicos' }
        }],
        sesiones: [{ _id: false, id: String, expira: Date }],
        recuperacion: { type: String, select: false },
        rol: {
            type: String,
            default: 'Cliente'
        }
    },
    { timestamps: true, optimisticConcurrency: true }
);

// Al convertir a JSON nunca se expone la contraseña
userSchema.set('toJSON', {
    transform: (doc, ret) => {
        delete ret.password;
        delete ret.sesiones;
        delete ret.recuperacion;
        delete ret.__v;
        return ret;
    }
});

module.exports = mongoose.model('User', userSchema);

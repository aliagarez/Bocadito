// Las cantidades se comparan en gramos, mililitros o unidades equivalentes.
// No convertimos peso a volumen ni cabezas de ajo a dientes: depende del ingrediente.
const units = {
    g: ['g', 1], kg: ['g', 1000], ml: ['ml', 1], l: ['ml', 1000],
    pieza: ['unidades', 1], piezas: ['unidades', 1], unidad: ['unidades', 1], unidades: ['unidades', 1],
    cabeza: ['cabeza', 1], cabezas: ['cabeza', 1], diente: ['dientes', 1], dientes: ['dientes', 1],
    cdas: ['cucharada', 1], cda: ['cucharada', 1], cdtas: ['cucharadita', 1], cdta: ['cucharadita', 1], hoja: ['hojas', 1], hojas: ['hojas', 1], pizca: ['pizca', 1], pizcas: ['pizca', 1], cucharada: ['cucharada', 1], cucharadas: ['cucharada', 1], cucharadita: ['cucharadita', 1], cucharaditas: ['cucharadita', 1], taza: ['taza', 1], tazas: ['taza', 1]
};
function unitInfo(unit) {
    const key = String(unit || 'pieza').trim().toLowerCase();
    return Object.hasOwn(units, key) ? units[key] : [key, 1];
}
function ingredientId(value) { return String(value?._id || value); }
function availability(recipe, pantry, portions) {
    const groups = [];
    for (const item of recipe.ingredientes) {
        const id = ingredientId(item.id_ingrediente);
        const [unidad, factor] = unitInfo(item.unidad);
        let group = groups.find(g => g.id_ingrediente === id && g.unidad === unidad);
        if (!group) {
            group = { id_ingrediente: id, nombre: item.id_ingrediente?.nombre_ingrediente || id, unidad, necesario: 0, disponible: 0 };
            groups.push(group);
        }
        group.necesario += item.cantidad * factor * portions / recipe.porciones_base;
    }
    for (const group of groups) {
        for (const item of pantry) {
            const [unit, factor] = unitInfo(item.unidad);
            if (ingredientId(item.id_ingrediente) === group.id_ingrediente && unit === group.unidad) group.disponible += item.cantidad * factor;
        }
        group.faltante = Math.max(0, group.necesario - group.disponible);
        group.suficiente = group.faltante <= 1e-9;
        if (group.suficiente) group.faltante = 0;
    }
    return { porciones: portions, puede_cocinar: groups.length > 0 && groups.every(g => g.suficiente), ingredientes: groups };
}
function deduct(pantry, result) {
    if (!result.puede_cocinar) return false;
    for (const group of result.ingredientes) {
        let remaining = group.necesario;
        for (const item of pantry) {
            const [unit, factor] = unitInfo(item.unidad);
            if (ingredientId(item.id_ingrediente) !== group.id_ingrediente || unit !== group.unidad) continue;
            const used = Math.min(remaining, item.cantidad * factor);
            item.cantidad = Math.max(0, item.cantidad - used / factor);
            remaining -= used;
        }
    }
    return true;
}
module.exports = { unitInfo, ingredientId, availability, deduct };

const toast = document.querySelector("#recipe-toast");
let portions = 2;

function announce(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2300);
}

function updatePortions() {
  document.querySelector("#portion-count").textContent = portions;
  const multiplier = portions / 2;
  
  // Recorrido tradicional con forEach y operaciones básicas
  const ingredientCards = document.querySelectorAll(".recipe-ingredient");
  ingredientCards.forEach((card) => {
    const base = Number(card.dataset.base);
    const amount = base * multiplier;
    const scaledAmounts = card.querySelectorAll(".scaled-amount");
    
    scaledAmounts.forEach((value) => {
      // Uso de residuo (%) en lugar de Number.isInteger()
      value.textContent = amount % 1 === 0 ? amount : amount.toFixed(1);
    });
  });

  const shoppingBases = document.querySelectorAll("[data-shopping-base]");
  shoppingBases.forEach((value) => {
    const base = Number(value.dataset.shoppingBase);
    const amount = base * multiplier;
    value.textContent = amount % 1 === 0 ? amount : amount.toFixed(1);
  });
}

document.querySelector("#less-portions").addEventListener("click", () => {
  if (portions > 1) {
    portions = portions - 1;
    updatePortions();
  }
});

document.querySelector("#more-portions").addEventListener("click", () => {
  if (portions < 8) {
    portions = portions + 1;
    updatePortions();
  }
});

document.querySelector("#save-recipe").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const saved = button.classList.toggle("saved");
  button.querySelector("span").textContent = saved ? "Receta guardada" : "Guardar receta";
  announce(saved ? "Guardada en Mis favoritas" : "Eliminada de Mis favoritas");
});

// Botón de compartir simplificado sin async/await (copia directa al portapapeles)
document.querySelector("#share-recipe").addEventListener("click", () => {
  navigator.clipboard.writeText(window.location.href);
  announce("Enlace copiado al portapapeles");
});

document.querySelector("#add-shopping").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const added = button.classList.toggle("added");
  button.querySelector("span").textContent = added
    ? "Añadidos a mi lista ✓"
    : "Añadir 2 a mi lista";
  announce(
    added ? "Albahaca y pimienta añadidas a tu lista" : "Ingredientes eliminados de tu lista",
  );
});

document.querySelector("#cooking-mode").addEventListener("click", (event) => {
  const enabled = document.body.classList.toggle("cooking-mode");
  event.currentTarget.querySelector("span").textContent = enabled
    ? "Salir del modo cocina"
    : "Modo cocina";
  if (enabled) {
    document.querySelector("#preparation-title").scrollIntoView({ behavior: "smooth" });
  }
});

document.querySelector("#mark-cooked").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const cooked = button.classList.toggle("cooked");
  button.querySelector("span").textContent = cooked ? "Receta cocinada ✓" : "Marcar como cocinada";
  announce(
    cooked ? "¡Buen provecho! Tu alacena quedó actualizada" : "La receta volvió a quedar pendiente",
  );
});
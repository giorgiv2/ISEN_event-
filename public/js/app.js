// Petits comportements côté navigateur utilisés par les vues.
document.addEventListener("DOMContentLoaded", () => {
  // Menu mobile (#menu-toggle / #menu)
  const toggle = document.getElementById("menu-toggle");
  const menu = document.getElementById("menu");
  if (toggle && menu) {
    toggle.addEventListener("click", () => {
      const open = menu.classList.toggle("hidden") === false;
      toggle.setAttribute("aria-expanded", String(open));
      menu.classList.toggle("flex", open);
    });
  }

  // Confirmation avant action sensible : <form data-confirm="Message ?">
  document.querySelectorAll("form[data-confirm]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      if (!window.confirm(form.dataset.confirm)) e.preventDefault();
    });
  });

  // Filtres : soumission automatique au changement : <select data-autosubmit>
  document.querySelectorAll("[data-autosubmit]").forEach((el) => {
    el.addEventListener("change", () => el.form && el.form.submit());
  });
});

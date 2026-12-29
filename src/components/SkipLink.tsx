/** Link "pular para o conteúdo": move o foco para o conteúdo principal sem alterar a rota (o site usa rotas com #). */
export function SkipLink() {
  function go() {
    let main = document.querySelector<HTMLElement>("main");
    if (!main) {
      const root = document.getElementById("root");
      const candidate = (root?.querySelector<HTMLElement>(".min-h-screen") ?? root?.firstElementChild) as HTMLElement | null;
      if (candidate) {
        candidate.setAttribute("role", "main");
        main = candidate;
      }
    }
    if (!main) return;
    main.setAttribute("tabindex", "-1");
    main.focus();
    main.scrollIntoView();
  }
  return (
    <nav aria-label="Atalhos de acessibilidade">
      <button type="button" className="skip-link" onClick={go}>
        Pular para o conteúdo
      </button>
    </nav>
  );
}

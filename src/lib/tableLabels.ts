/** Copies each column header onto its cells as data-label so .responsive-table can stack rows on phones. */
export function labelTableCells(root: HTMLElement) {
  root.querySelectorAll<HTMLTableElement>(".responsive-table table").forEach((table) => {
    const heads = Array.from(table.querySelectorAll("thead th")).map((th) => th.textContent?.trim() || "");
    table.querySelectorAll("tbody tr").forEach((tr) => {
      Array.from(tr.children).forEach((td, i) => {
        if (heads[i] && td.getAttribute("data-label") !== heads[i]) td.setAttribute("data-label", heads[i]);
      });
    });
  });
}

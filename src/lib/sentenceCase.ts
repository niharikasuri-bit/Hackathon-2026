/**
 * The DIGIT multiselect writes "N Selected" (title case) with no way to change it.
 * Copy here is sentence case, so rewrite that one word wherever it appears.
 */
const fix = (root: ParentNode) => {
  root.querySelectorAll?.('.digit-multiselectdropdown-label').forEach((el) => {
    const nodes: Node[] = [];
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) nodes.push(walk.currentNode);
    // A field marked data-one shows the one chosen name instead of "1 selected" (no chips there).
    const one = (el as HTMLElement).closest('[data-one]')?.getAttribute('data-one');
    for (const n of nodes) {
      if (one && n.textContent && /^\s*1\s+selected\s*$/i.test(n.textContent)) n.textContent = one;
      else if (n.textContent && /\sSelected\b/.test(n.textContent)) n.textContent = n.textContent.replace(/\s+Selected\b/g, ' selected');
    }
    const t = el.getAttribute('title');
    if (t && / Selected\b/.test(t)) el.setAttribute('title', t.replace(/ Selected\b/g, ' selected'));
  });
};

if (typeof window !== 'undefined') {
  const start = () => {
    fix(document);
    new MutationObserver(() => fix(document)).observe(document.body, { subtree: true, childList: true, characterData: true });
  };
  if (document.body) start();
  else window.addEventListener('DOMContentLoaded', start);
}

// Citation count. Uses the Google Scholar number saved by the daily job if there is one;
// otherwise asks OpenAlex (free, live) using your ORCID.
(function () {
  const n = document.getElementById('cite-n'), d = document.getElementById('cite-d');
  const show = (count, label) => { n.textContent = Number(count).toLocaleString(); d.textContent = label; };
  const live = () => fetch('https://api.openalex.org/authors/orcid:0009-0008-4149-1201?select=cited_by_count')
    .then(r => r.json()).then(j => { if (typeof j.cited_by_count === 'number') show(j.cited_by_count, 'OpenAlex, live'); });
  fetch('citations.json', { cache: 'no-cache' }).then(r => r.json()).then(c => {
    if (c.citations == null) return live();
    show(c.citations, 'Google Scholar, ' + new Date(c.updated).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }));
  }).catch(() => live().catch(() => {}));
})();

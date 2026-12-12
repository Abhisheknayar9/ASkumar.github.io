// Shows the citation count saved by the daily GitHub job (citations.json).
fetch('citations.json', { cache: 'no-cache' }).then(r => r.json()).then(d => {
  if (d.citations == null) return;
  document.getElementById('cite-n').textContent = d.citations.toLocaleString();
  document.getElementById('cite-d').textContent = 'Google Scholar, ' + new Date(d.updated).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}).catch(() => {});


    // On a personal GitHub Pages address, the subdomain is the GitHub username.
    const owner = location.hostname.match(/^([a-z0-9-]+)[.]github[.]io$/i);
    if (owner) {
      const github = document.getElementById('github');
      github.href = 'https://github.com/' + owner[1];
      github.hidden = false;
    }


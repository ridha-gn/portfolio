// Everything that is specific to where the site lives and how to reach its owner.
// Change a value here and run `node build.mjs`: every page picks it up.
const url = (process.env.SITE_URL || 'https://ridha-gn.github.io/portfolio').replace(/\/+$/, '');

export default {
  // Public address of the site, without a trailing slash.
  url,
  // Path part of the address ("/portfolio/" on GitHub Pages, "/" on a domain of its own).
  base: new URL(url + '/').pathname,
  name: 'Ridha Gnounou',
  github: 'https://github.com/ridha-gn',
  githubUser: 'ridha-gn',
  linkedin: 'https://www.linkedin.com/in/ridha-gn/',
  email: 'ridhagnounou.rg@gmail.com',
  // The CV: a link, or a PDF in public/ ('cv.pdf'). Set to '' to hide every CV button.
  cv: 'https://drive.google.com/file/d/1RUzE--sxG-Z9KuFA-A3_rT73etyK9ZYK/view?usp=sharing',
  // Source code of this website (shown in the footer). Leave '' until the repository is public.
  source: 'https://github.com/ridha-gn/portfolio',
};

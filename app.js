const nav = document.querySelector('nav');
const menu = document.querySelector('.menu');
const links = [...nav.querySelectorAll('a')];
const sections = links.map(a => document.querySelector(a.hash));
function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('click', e => { if (!menu.contains(e.target)) setMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('header')) setMenu(false);
});
function trackSection() {
  const end = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  const active = end ? links.length - 1 : sections.reduce((index, section, i) =>
    section.getBoundingClientRect().top < 115 ? i : index, 0);
  links.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', trackSection, {passive:true});
window.addEventListener('resize', trackSection);
trackSection();

const dialog = document.querySelector('dialog');
const body = dialog.querySelector('.body');
document.querySelectorAll('.project').forEach(project => {
  project.addEventListener('click', event => {
    if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const details = document.querySelector(project.hash);
    body.replaceChildren(...[...project.children, project.nextElementSibling, ...details.children]
      .map(node => node.cloneNode(true)));
    body.querySelector('h3').id = 'modal-heading';
    dialog.showModal();
    dialog.scrollTop = 0;
  });
});
dialog.querySelector('button').onclick = () => dialog.close();
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

const copy = document.querySelector('#copy');
let reset;
copy.onclick = async () => {
  const email = copy.previousElementSibling;
  const feedback = copy.nextElementSibling;
  try {
    await navigator.clipboard.writeText(email.textContent.trim());
    feedback.textContent = 'Email copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email.firstChild);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    feedback.textContent = 'Email selected. Use Copy.';
  }
  clearTimeout(reset);
  reset = setTimeout(() => feedback.textContent = '', 3200);
};

const hero = document.querySelector('#home');
const sun = hero.querySelector('.sun');
const motion = matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
hero.onpointermove = event => {
  if (!motion.matches) return;
  const rect = hero.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - .5;
  const y = (event.clientY - rect.top) / rect.height - .5;
  sun.style.transform = 'translate(' + 22*x + 'px,' + 18*y + 'px)';
};
hero.onpointerleave = () => sun.style.transform = '';

if (location.protocol === 'file:') {
  const cv = document.querySelector('.cv');
  cv.removeAttribute('download');
  cv.target = '_blank';
  cv.rel = 'noopener';
  cv.firstChild.textContent = 'View CV ';
  cv.querySelector('use').setAttribute('href', '#out');
}

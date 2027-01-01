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

// Native fragment links also work in new tabs and with JS disabled.
const projectLinks = document.querySelectorAll('.project');
function syncProjects() {
  const panel = document.querySelector('.detail:target');
  projectDemos.show(panel?.querySelector('.demo'));
  for (const link of projectLinks) {
    const expanded = link.hash === location.hash;
    link.setAttribute('aria-expanded', String(expanded));
  }
  trackSection();
}
for (const link of projectLinks) {
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.hash !== location.hash) return;
    event.preventDefault();
    location.hash = link.id;
  });
}
window.addEventListener('hashchange', syncProjects);
window.addEventListener('pageshow', syncProjects);
syncProjects();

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

if (location.protocol === 'file:') {
  const cv = document.querySelector('.cv');
  cv.removeAttribute('download');
  cv.target = '_blank';
  cv.rel = 'noopener';
  cv.firstChild.textContent = 'View CV ';
  cv.querySelector('use').setAttribute('href', '#out');
}


// Small navigation terminal. Commands only refer to this page's own controls.
(() => {
  const dock = document.querySelector('.shell');
  const form = document.getElementById('terminal');
  const input = document.getElementById('command');
  const response = document.getElementById('response');
  const clock = document.getElementById('clock');
  const localTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Tehran', hour:'2-digit', minute:'2-digit', second:'2-digit'
  });
  const tick = () => { clock.textContent = localTime.format(new Date()); };
  tick();
  setInterval(tick,1000);
  dock.hidden = false;
  const history = [];
  let index = 0;
  const targets = new Map(links.map(a => [a.hash.slice(1), a.hash]));
  const projects = Array.from(projectLinks, (a,i) => {
    const name = a.querySelector('h3').textContent.trim().toLowerCase().replaceAll(' ','-');
    targets.set(name,a.hash);
    targets.set(String(i+1),a.hash);
    targets.set(a.hash.slice(1),a.hash);
    return name;
  });
  const shortcuts = ['help','ls','whoami','projects','experience','about','contact','cv','clear'];
  const echo = (message, actions=[]) => {
    response.replaceChildren();
    if (message) {
      const line = document.createElement('div');
      line.textContent = message;
      response.append(line);
    }
    actions.forEach(label => {
      const action = document.createElement('button');
      action.type = 'button';
      action.textContent = label;
      action.addEventListener('click', () => run(label));
      response.append(action);
    });
    response.hidden = !response.childElementCount;
  };
  const clear = () => {echo(''); input.value='';};
  const go = hash => {
    clear();
    input.blur();
    if(location.hash !== hash) location.hash = hash;
    else document.getElementById(hash.slice(1)).scrollIntoView();
  };
  function run(value) {
    const command=value.trim().toLowerCase().replace(/\s+/g,' ');
    if(!command) {clear(); return;}
    if(command!==history.at(-1))history.push(command);
    if(history.length>25)history.shift();
    index=history.length;
    input.value='';
    const key=command.replace(/^(?:open|cd|cat) /,'').replace(/^~?\/?(?:projects\/)?/,'').replace(/\/$/,'').replaceAll(' ','-');
    if(targets.has(key)) go(targets.get(key));
    else if (['cd', 'cd ~','cd ..','cd /','whoami','~','/'].includes(command)) go('#home');
    else if (command==='help'||command==='?') echo('Choose a command or type it and press Enter. Esc closes this list.', shortcuts.slice(1));
    else if (['ls','ls -la','ls projects','ls ~/projects','ls -l'].includes(command)) echo('Open a project by name or number (1–6).', projects);
    else if (['cv','resume','download cv'].includes(command)) {
      clear(); document.querySelector('.cv').click();
    } else if (command==='clear') clear();
    else if (command==='date') echo('Tehran  '+localTime.format(new Date()));
    else echo('Unknown command. Try one of these.', ['help','ls','clear']);
  }
  form.addEventListener('submit', e => { e.preventDefault(); run(input.value); });
  form.querySelector('.shortcut').onclick = () => input.focus({preventScroll:true});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && (!response.hidden || document.activeElement===input)){
      clear(); input.blur(); return;
    }
    if(e.key==='/' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input,textarea,select,[contenteditable]')){
      e.preventDefault(); input.focus({preventScroll:true});
    }
  });
  input.addEventListener('keydown',e=>{
    if(e.key!=='ArrowUp' && e.key!=='ArrowDown')return;
    e.preventDefault();
    index=Math.max(0,Math.min(history.length,index+(e.key==='ArrowUp'?-1:1)));
    input.value=history[index]||'';
  });
  document.addEventListener('pointerdown',e=>{if(!dock.contains(e.target))echo('');});
  window.addEventListener('hashchange', clear);
})();

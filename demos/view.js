// Each project brings its own renderer and a small, read-only snapshot of its data.
// Use regular scripts so the local copy also works when opened directly from disk.
const projectDemos = (() => {
  'use strict';
  const scripts = new Map();
  const projects = new Map();
  let active;
  let dispose;

  function register(name, render, data) {
    projects.set(name, {render, data});
  }

  function load(name) {
    if (!scripts.has(name)) {
      const file = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'demos/' + name + '.js?v=net1';
        script.onload = resolve;
        script.onerror = () => {
          scripts.delete(name);
          script.remove();
          reject(new Error('Could not load ' + name));
        };
        document.head.append(script);
      });
      scripts.set(name, file);
    }
    return scripts.get(name);
  }

  function close() {
    dispose?.();
    dispose = undefined;
    if (active) {
      active.oninput = active.onchange = null;
      active.replaceChildren();
      active.removeAttribute('aria-busy');
      active = undefined;
    }
  }

  async function show(view) {
    if (active === view) return;
    close();
    if (!view) return;
    const name = view.dataset.demo;
    active = view;
    const pending = document.createElement('p');
    pending.setAttribute('role','status');
    pending.textContent = 'Loading project…';
    view.setAttribute('aria-busy','true');
    view.replaceChildren(pending);
    try {
      await Promise.all(name === 'motors' ? [load(name), load('avr8js')] : [load(name)]);
      // The visitor may have closed a project or opened another during loading.
      if (!view.contains(pending)) return;
      const {render, data} = projects.get(name);
      dispose = render(helpers(view, data), data);
    } catch (error) {
      if (active !== view) return;
      console.error(error);
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = 'Retry';
      retry.onclick = () => { close(); show(view); };
      view.replaceChildren('This project could not load. ',retry);
    } finally {
      if (active === view) view.removeAttribute('aria-busy');
    }
  }

  window.addEventListener('pagehide', close);
  return {register,show};

  function helpers(view, data) {
    const el = id => view.querySelector('#' + id);
    const fmt=(n,d=0)=>n==null?'—':n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
    const pct=(n,d=1)=>n==null?'—':fmt(n*100,d)+'%';
    const escapeHTML=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
    const palette=['#baff64','#5cd9f4','#3f5b98'];


    function shell(controls,body,sources,context){
      view.innerHTML=`<div class="controls">${controls}</div>
        <div id="metrics" class="metrics" aria-live="polite"></div>
        ${body}
        <div class="source"><span>${context}</span>${sources.map(([id,text])=>`<a href="${data.files[id]}" rel="noopener" target="_blank">${text} ↗</a>`).join('')}</div>`;
    }
    function select(id,label,options,selected){
      return `<label class="control"><span class="label">${label}</span><select id="${id}">${options.map(o=>{
        const [value,name]=Array.isArray(o)?o:[o,o];
        return `<option value="${escapeHTML(value)}" ${value===selected?'selected':''}>${escapeHTML(name)}</option>`;
      }).join('')}</select></label>`;
    }
    function metrics(list){
      el('metrics').style.setProperty('--n',list.length);
      el('metrics').innerHTML=list.map(([l,v])=>`<div class="metric"><small>${escapeHTML(l)}</small><strong>${escapeHTML(v)}</strong></div>`).join('');
    }
    function table(headers,rows){
      const cells=(a,t)=>'<tr>'+a.map(x=>`<${t}>${escapeHTML(x)}</${t}>`).join('')+'</tr>';
      return `<table><thead>${cells(headers,'th')}</thead><tbody>${rows.map(a=>cells(a,'td')).join('')}</tbody></table>`;
    }
    function slider(id,label,min,max,value){
      return `<label class="slider"><span>${label}<output id="${id}-value" for="${id}">${value}</output></span><input id="${id}" aria-label="${label}" type="range" min="${min}" max="${max}" value="${value}" step="1"></label>`;
    }
    const chartPanel=(title,range)=>`<div class="panel"><div class="row"><h5>${title}</h5><div class="key" id="key"></div></div><div id="chart"></div>${range}</div>`;

    function chart(series,labels,selected,max=1){
      const narrow=view.clientWidth<620;
      const w=narrow?422:652,h=narrow?265:254;
      const x=i=>48+(w-76)*i/(labels.length-1);
      const y=v=>h-36-(h-58)*v/max;
      let s=`<svg role="img" aria-label="${escapeHTML(series.map(g=>g.name).join(' and '))} from ${labels[0]} to ${labels.at(-1)}" class="chart" viewBox="0 0 ${w} ${h}">`;
      const divisions=max===3?3:4;
      for(let i=0;i<=divisions;i++){
        const v=i*max/divisions;
        s+=`<path d="M48 ${y(v)} H${w-26}" stroke="#294137" /><text x="40" y="${y(v)+4}" text-anchor="end">${max===1?fmt(v,2):fmt(v,1)}</text>`;
      }
      const tickIndexes=labels.length===7?(narrow?[0,2,4,6]:[0,1,2,3,4,5,6]):[0,...[.25,.5,.75].map(p=>Math.round((labels.length-1)*p)),labels.length-1];
      for(const i of new Set(tickIndexes)){
        s+=`<text x="${x(i)}" y="${h-8}" text-anchor="middle">${labels[i]}</text>`;
      }
      s+=`<path d="M${x(selected)} 10 V${h-36}" stroke="#91aa93" stroke-dasharray="3 4"/>`;
      series.forEach(({values},j)=>{
        let path='',dots='';
        values.forEach((v,i)=>{
          if(v==null)return;
          path+=(values[i-1]==null?'M':'L')+x(i)+' '+y(v)+' ';
          if(i===selected||labels.length<10||values[i-1]==null||values[i+1]==null){
            dots+=`<circle cx="${x(i)}" cy="${y(v)}" r="${i===selected?5.4:3}" fill="${palette[j]}" stroke="#0d1513" stroke-width="1.2"/>`;
          }
        });
        s+=`<path d="${path}" fill="none" stroke="${palette[j]}" stroke-linejoin="round" stroke-width="2.6"/>${dots}`;
      });
      el('chart').innerHTML=s+'</svg>';
      el('key').innerHTML=series.map(({name},j)=>`<b style="--series:${palette[j]}">${escapeHTML(name)}</b>`).join('');
    }
    return {view, el, shell, select, metrics, fmt, pct, escapeHTML, table, slider, chart, chartPanel};
  }
})();

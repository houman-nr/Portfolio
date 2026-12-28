'use strict';
projectDemos.register('opinion', function ({view}, data) {
  const {sha, runs, folds, mean, links, latest} = data.opinion;
  const [agent, target] = runs.Hybrid.scores;
  const score = n => n.toFixed(4);
  const mark = (value, role) => `<td><span class="orl-cell"><i aria-hidden="true" class="${role}" style="--score:${value*100}%"></i>${score(value)}</span></td>`;
  const foldRows = folds.map(([a,t],i) =>
    `<tr><th scope="row">Fold ${i}</th>${mark(a,'agent')}${mark(t,'target')}</tr>`).join('');
  const link = (url, label) => `<a href="${url}" target="_blank" rel="noopener">${label} ↗</a>`;
  const title = 'Generative Modeling of Opinion Roles in Low-Resource Settings via Multi-Task and Transfer Learning';
  const commit = `https://github.com/houman-nr/Generative-SRL-for-ORL/commit/${sha}`;
  view.innerHTML = `<div class="orl-report">
    <div class="orl-results">
      <section>
        <div class="over">Hybrid model · Five-fold means</div>
        <div class="orl-stats">
          <div><strong>${score(mean[0])}</strong>Holder F1</div>
          <div><strong>${score(mean[1])}</strong>Target F1</div>
        </div>
        <p>The model identified opinion holders more reliably than targets in all five recorded folds. The average gap was <strong>${score(mean[0]-mean[1])}</strong> F1.</p>
        <p>The last saved validation result on <strong>${latest}</strong> matches fold 4. Holder F1 reached ${score(agent)} and target F1 reached ${score(target)}.</p>
      </section>
      <section>
        <h5>Reported F1 by fold</h5>
        <table class="orl-scores">
          <thead><tr><th scope="col">Split</th><th scope="col">Holder</th><th scope="col">Target</th></tr></thead>
          <tbody>${foldRows}</tbody>
          <tfoot><tr><th scope="row">Mean</th>${mark(mean[0],'agent')}${mark(mean[1],'target')}</tr></tfoot>
        </table>
        <p>Each fold has equal weight. Both columns use a 0–1 scale.</p>
      </section>
    </div>
    <div class="orl-notes">
      <section>
        <h5>Research design</h5>
        <p>We framed the task as two questions about the same sentence. One asks the model to name the opinion holder, also called the agent. The other asks it to extract the target.</p>
        <p>The hybrid sampling method selects 66 semantic role examples per cluster. It takes the 33 with the highest cosine similarity and samples another 33 at random from the remaining examples.</p>
      </section>
      <section>
        <h5>How to read the scores</h5>
        <p>These figures come from the five fold entries in the hybrid notebook. Its evaluator matches text across a batch, so the scores may differ from sentence-level evaluation.</p>
        <p>The training cell and the hybrid sampler use different variable names for the selected examples. The baseline and transfer notebooks also share an identical 32-epoch trace. These records alone cannot establish a gain from either method.</p>
      </section>
    </div>
    <div class="references">
      <div class="over">Collaborative research · Mohammad Norasteh and co-authors</div>
      <p>${title}</p>
      <div class="source">
        ${link(commit,'GitHub snapshot · 23 May 2026')}
        ${['Hybrid','MPQA only','Multi-task','Transfer'].map(key=>link(links[key],key+' notebook')).join('')}
      </div>
    </div>
  </div>`;
},
// Pinned project data. Source links are displayed with the results.
{"opinion":{"sha":"a39c7d906b2ad05b61c508baf52d8e3f616e577b","links":{"MPQA only":"https://github.com/houman-nr/Generative-SRL-for-ORL/blob/a39c7d906b2ad05b61c508baf52d8e3f616e577b/Notebooks/Base/MPQA_only.ipynb","Multi-task":"https://github.com/houman-nr/Generative-SRL-for-ORL/blob/a39c7d906b2ad05b61c508baf52d8e3f616e577b/Notebooks/MultiTaskLearning/srl-on-orl-multi-task-learning.ipynb","Hybrid":"https://github.com/houman-nr/Generative-SRL-for-ORL/blob/a39c7d906b2ad05b61c508baf52d8e3f616e577b/Notebooks/MultiTaskLearning/srl-on-orl-HYBRID-multi-task-learning.ipynb","Transfer":"https://github.com/houman-nr/Generative-SRL-for-ORL/blob/a39c7d906b2ad05b61c508baf52d8e3f616e577b/Notebooks/TransferLearning/ORL_on_SRL_Transfer_Learning.ipynb"},"runs":{"MPQA only":{"date":"2025-02-28","scores":[0.700294792007861,0.4205831903945112]},"Multi-task":{"date":"2025-01-08","scores":[0.6502495840266224,0.43993115318416526]},"Hybrid":{"date":"2025-07-25","scores":[0.6776207689779824,0.44245348035837356]},"Transfer":{"date":"2025-02-28","scores":[0.700294792007861,0.4205831903945112]}},"folds":[[0.6761683791846206,0.454513767863367],[0.6555851063829787,0.42896742896742895],[0.6597537265068049,0.43398230088495576],[0.6985055230669265,0.4430122116689281],[0.6776207689779824,0.44245348035837356]],"mean":[0.6735267008238626,0.44058583794861067],"latest":"25 Jul 2025"}});

/* =============================================
   VISION NOBLE - APPLICATION
   ============================================= */
'use strict';


// ── Helpers ──







function switchTab(tabName,btn){
  document.querySelectorAll('.tab-content').forEach(t=>t.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));
  const tab=document.getElementById('tab-'+tabName);
  if(tab)tab.classList.add('active');
  if(btn)btn.classList.add('active');

  renderAll();
}

function updateHeaderDate(){
  const txt=new Date().toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
  const el=document.getElementById('header-date');
  if(el)el.textContent=txt;
  const el2=document.getElementById('header-date-center');
  if(el2)el2.textContent=txt;
}

function updateProjectHeader(){
  const meta=getActiveProjMeta();
  const el=document.getElementById('current-project-name');
  if(el)el.textContent=meta?meta.name:'VISION NOBLE';
  const sub=document.getElementById('header-subtitle');
  if(sub&&APP&&APP.project){
    const p=APP.project;
    const owner=meta&&meta.owner?' · '+meta.owner:'';
    sub.textContent=p.totalLatrines+' latrines · '+p.months+' mois'+owner;
  }
}

function renderAll(){
  renderDashboard();
  renderSites();
  renderTeam();

  renderPlanning();
  renderReports();
  renderFinances();
  renderPartners();
  renderMargins();
  renderLogistics();
}

// ── Project dropdown ──
function toggleProjectDropdown(){
  const dd=document.getElementById('project-dropdown');
  if(dd.style.display==='none'){renderProjectDropdown();dd.style.display='block'}
  else dd.style.display='none';
}

function renderProjectDropdown(){
  const list=getProjectList();
  const cur=getCurrentProjId();
  const el=document.getElementById('project-dropdown-list');
  if(!el)return;
  el.innerHTML=list.map(p=>{
    try{
      const d=getData(p.id);
      const total=(d.project&&d.project.totalLatrines)||0;
      const done=(d.sites||[]).reduce((sum,s)=>sum+(s.latrines||[]).filter(l=>l.status==='termine').length,0);
      const isActive=p.id===cur;
      return '<button class="pdi'+(isActive?' active':'')+'" onclick="switchProject(\''+escapeAttr(p.id)+'\')">'+
        '<span class="pdi-info"><span class="pdi-name">'+escapeHtml(p.name)+'</span>'+
        '<span class="pdi-meta">'+done+'/'+total+' latrines'+(p.owner?' · '+escapeHtml(p.owner):'')+'</span></span>'+
        (list.length>1?'<button class="pdi-del" onclick="event.stopPropagation();confirmDeleteProject(\''+escapeAttr(p.id)+'\')" title="Supprimer"></button>':'')+
        '</button>';
    }catch(e){return ''}
  }).join('');
}

function switchProject(id){
  setCurrentProjId(id);
  APP=getData(id);
  document.getElementById('project-dropdown').style.display='none';
  updateProjectHeader();
  const ps=document.getElementById('planning-start');
  if(ps&&APP.project&&APP.project.startDate)ps.value=APP.project.startDate;
  renderAll();
  showToast('Projet changé.');
}

function confirmDeleteProject(id){
  const list=getProjectList();
  const meta=list.find(p=>p.id===id);
  if(!meta)return;
  if(!confirm('Supprimer le projet « '+meta.name+' » et toutes ses données ?'))return;
  const newList=list.filter(p=>p.id!==id);
  saveProjectList(newList);
  deleteProjectData(id);
  if(getCurrentProjId()===id){
    if(newList.length>0){
      setCurrentProjId(newList[0].id);
      APP=getData(newList[0].id);
    }else{
      createDefaultProject();
      APP=getData();
    }
    updateProjectHeader();
  }
  renderProjectDropdown();
  renderAll();
  showToast('Projet supprimé.');
}




// Close dropdown when clicking outside
document.addEventListener('click',e=>{
  const dd=document.getElementById('project-dropdown');
  const sel=document.querySelector('.project-selector');
  if(dd&&sel&&!sel.contains(e.target))dd.style.display='none';
});

// ── Import / Export ──
function exportData(){
  const dataStr=JSON.stringify(APP,null,2);
  const meta=getActiveProjMeta();
  const prefix=meta?meta.name.replace(/[^a-zA-Z0-9]/g,'_').toLowerCase():'vision_noble';
  const blob=new Blob([dataStr],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download=prefix+'_'+new Date().toISOString().slice(0,10)+'.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Données exportées !');
}

function importData(){
  const input=document.createElement('input');
  input.type='file';input.accept='.json';
  input.onchange=function(e){
    const file=e.target.files[0];
    if(!file)return;
    if(file.size>5242880){showToast('Fichier trop volumineux (max 5 Mo).','error');return}
    const reader=new FileReader();
    reader.onload=function(ev){
      try{
        const raw=ev.target.result;
        if(raw.length>5242880){showToast('Fichier trop volumineux (max 5 Mo).','error');return}
        const imported=JSON.parse(raw);
        // Validate structure
        if(!imported||typeof imported!=='object'||!imported.project||typeof imported.project.name!=='string'){
          showToast('Fichier JSON invalide — structure projet manquante.','error');return;
        }
        if(!Array.isArray(imported.sites)||!Array.isArray(imported.members)||!Array.isArray(imported.reports)){
          showToast('Fichier JSON invalide — données corrompues.','error');return;
        }
        const name=sanitizeStr(imported.project.name,100);
        if(!confirm('Importer « '+escapeHtml(name)+' » ? Les données actuelles seront remplacées.'))return;
        APP=imported;
        const meta=getActiveProjMeta();
        if(meta){
          APP.project.name=name;
          APP.project.totalLatrines=sanitizeInt(meta.totalLatrines,1,50000,0);
          APP.project.months=sanitizeInt(meta.months,1,120,12);
          APP.project.monthlyTarget=Math.ceil(APP.project.totalLatrines/APP.project.months);
        }
        saveData(APP);
        updateProjectHeader();
        renderAll();
        showToast('Données importées avec succès !');
      }catch(e){
        showToast('Erreur lors de l\'import : fichier JSON invalide.','error');
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

// ── Dashboard ──
function renderDashboard(){
  const completed=getTotalCompleted();
  const total=APP.project.totalLatrines;
  const remaining=total-completed;
  const percent=total>0?Math.round((completed/total)*100):0;
  const siteCount=APP.sites.length;

  document.getElementById('kpi-total').textContent=completed+'/'+total;
  document.getElementById('kpi-percent').textContent=percent+'%';
  document.getElementById('kpi-remaining').textContent=remaining;
  document.getElementById('kpi-sites').textContent=siteCount;

  document.getElementById('kpi-total-bar').style.width=percent+'%';
  document.getElementById('kpi-percent-bar').style.width=percent+'%';
  document.getElementById('kpi-remaining-bar').style.width=(total>0?Math.round((remaining/total)*100):0)+'%';
  document.getElementById('kpi-sites-bar').style.width='100%';

  // Speed
  const startDate=APP.project.startDate?new Date(APP.project.startDate+'-01'):new Date();
  const now=new Date();
  const monthsElapsed=Math.max(1,Math.round((now-startDate)/(30.44*24*60*60*1000)));
  const speedPerMonth=completed/monthsElapsed;

  document.getElementById('speed-months').textContent=speedPerMonth>0?speedPerMonth.toFixed(1):'—';

  // Target
  const target=APP.project.monthlyTarget;
  document.getElementById('target-monthly').textContent='~'+target;
  document.getElementById('target-info').textContent=
    'Pour '+total+' latrines en '+APP.project.months+' mois → '+target+' latrines/mois minimum.';

  // Partner advance progress
  const advanceData=getMarginData();
  const advanceEl=document.getElementById('advance-received');
  const advanceInfoEl=document.getElementById('advance-info');
  if(advanceEl)advanceEl.textContent=formatCurrency(advanceData.revenue);
  if(advanceInfoEl){
    if(advanceData.revenue>0){
      const gap=advanceData.expectedRevenue-advanceData.revenue;
      if(gap<=0)advanceInfoEl.innerHTML='✅ Atteint ! <strong>'+formatCurrency(advanceData.revenue)+'</strong> reçu sur '+formatCurrency(advanceData.expectedRevenue)+' attendu.';
      else advanceInfoEl.innerHTML='⚠️ <strong>'+formatCurrency(advanceData.revenue)+'</strong> reçu sur '+formatCurrency(advanceData.expectedRevenue)+' attendu (sem. '+(advanceData.weeksSinceStart)+'). Déficit : <strong>'+formatCurrency(gap)+'</strong>';
    }else{
      advanceInfoEl.textContent='Aucune avance enregistrée. Ajoutez un partenaire et enregistrez un paiement.';
    }
  }

  // Speed info
  const speedInfo=document.getElementById('speed-info');
  if(speedPerMonth>0){
    speedInfo.innerHTML='✅ <strong>'+speedPerMonth.toFixed(1)+'</strong> latrines/mois.';
  }else{
    speedInfo.textContent='Commencez à enregistrer les latrines terminées.';
  }

  // Charts
  renderCharts();
  // Sites breakdown
  const breakdownEl=document.getElementById('dashboard-sites-breakdown');
  if(!APP.sites.length){
    breakdownEl.innerHTML='<p style="color:var(--text-muted);font-size:.8rem;text-align:center;padding:1rem">Aucun site enregistré.</p>';
  }else{
    breakdownEl.innerHTML=APP.sites.map(site=>{
      const latrines=site.latrines||[];
      const done=latrines.filter(l=>l.status==='termine').length;
      const pct=latrines.length>0?Math.round((done/latrines.length)*100):0;
      const barColor=pct>=100?'var(--green)':pct>=50?'var(--amber)':'var(--blue)';
      return '<div class="site-breakdown-item">'+
        '<span class="sb-name">'+escapeHtml(site.name)+'</span>'+
        '<div class="sb-bar"><div class="sb-bar-fill" style="width:'+pct+'%;background:'+barColor+'"></div></div>'+
        '<span class="sb-count">'+done+'/'+latrines.length+'</span></div>';
    }).join('');
  }

  // Recent activity
  const recentEl=document.getElementById('dashboard-recent');
  const reports=(APP.reports||[]).slice().reverse().slice(0,8);
  const items=[];
  reports.forEach(r=>{
    items.push({date:r.date,text:'Journal : '+r.siteName+' — '+r.completed+' terminée(s), '+r.inProgress+' en cours'});
  });
  const sorted=items.sort((a,b)=>new Date(b.date||0)-new Date(a.date||0)).slice(0,6);
  if(!sorted.length){
    recentEl.innerHTML='<p style="color:var(--text-muted);font-size:.8rem;text-align:center;padding:1rem">Aucune activité.</p>';
  }else{
    recentEl.innerHTML=sorted.map(item=>
      '<div class="recent-item"><span class="recent-dot"></span>'+
      '<span class="recent-date">'+formatDate(item.date)+'</span>'+
      '<span>'+escapeHtml(item.text)+'</span></div>'
    ).join('');
  }
}

// ── Sites ──
function renderSites(){
  const container=document.getElementById('sites-list');
  const managerSelect=document.getElementById('site-manager');
  if(managerSelect){
    managerSelect.innerHTML='<option value="">— Non assigné —</option>'+
      APP.members.map(m=>'<option value="'+escapeAttr(m.id)+'">'+escapeHtml(m.name)+' ('+escapeHtml(m.role)+')</option>').join('');
  }

  const allLatrines=getAllLatrines();
  const totalDone=allLatrines.filter(l=>l.status==='termine').length;
  const totalStarted=allLatrines.filter(l=>l.status==='en_cours').length;
  const totalPlanned=allLatrines.filter(l=>l.status==='planifie'||l.status==='demarre').length;
  const filteredSites=getFilteredSites();

  // Summary bar
  let html='<div class="subtab-summary">'+
    '<div class="subtab-summary-item"><div class="subtab-summary-icon green">✅</div><div><div class="subtab-summary-num">'+totalDone+'</div><div class="subtab-summary-label">Terminees</div></div></div>'+
    '<div class="subtab-summary-item"><div class="subtab-summary-icon amber">🔨</div><div><div class="subtab-summary-num">'+totalStarted+'</div><div class="subtab-summary-label">En cours</div></div></div>'+
    '<div class="subtab-summary-item"><div class="subtab-summary-icon blue">📋</div><div><div class="subtab-summary-num">'+totalPlanned+'</div><div class="subtab-summary-label">Planifiees</div></div></div>'+
    '<div class="subtab-summary-item"><div class="subtab-summary-icon purple">📍</div><div><div class="subtab-summary-num">'+(SITE_STATUS_FILTER!=='all'||SITE_SEARCH_TERM?filteredSites.length+'/'+APP.sites.length:APP.sites.length)+'</div><div class="subtab-summary-label">Sites'+(SITE_STATUS_FILTER!=='all'||SITE_SEARCH_TERM?' filtre':'')+'</div></div></div>'+
    '</div>';

  if(!APP.sites.length){
    container.innerHTML=html+'<div style="text-align:center;padding:3rem;color:var(--text-muted)">'+
      '<div style="font-size:2.5rem;margin-bottom:.8rem">📍</div>'+
      '<p>Aucun site enregistre.</p>'+
      '<p style="font-size:.78rem;margin-top:.4rem">Cliquez sur « + Ajouter un site » pour commencer.</p></div>';
    return;
  }

  if(!filteredSites.length){
    container.innerHTML=html+'<div style="text-align:center;padding:2.5rem;color:var(--text-muted)">'+
      '<div style="font-size:2rem;margin-bottom:.6rem">🔍</div>'+
      '<p>Aucun site ne correspond a votre recherche.</p>'+
      '<p style="font-size:.74rem;margin-top:.3rem">Essayez un autre filtre ou terme de recherche.</p></div>';
    return;
  }

  const statusLabels={termine:'Termine',en_cours:'En cours',demarre:'Demarre',planifie:'Planifie'};
  const statusIcons={termine:'✅',en_cours:'🔨',demarre:'▶️',planifie:'📋'};

  html+='<div class="sites-grid">';
  filteredSites.forEach(site=>{
    const latrines=site.latrines||[];
    const done=latrines.filter(l=>l.status==='termine').length;
    const started=latrines.filter(l=>l.status==='en_cours').length;
    const demarre=latrines.filter(l=>l.status==='demarre').length;
    const planned=latrines.filter(l=>l.status==='planifie').length;
    const pct=latrines.length>0?Math.round((done/latrines.length)*100):0;
    const manager=APP.members.find(m=>m.id===site.managerId);
    const barColor=pct>=100?'var(--green)':pct>=50?'var(--amber)':'var(--blue)';

    let mainStatus='planifie';
    if(done===latrines.length&&latrines.length>0)mainStatus='termine';
    else if(started>0||demarre>0)mainStatus='en_cours';

    const latrineTags=latrines.map((l,i)=>{
      const icon=statusIcons[l.status]||'•';
      return '<button class="latrine-tag latrine-tag-'+l.status+'" onclick="editLatrine(\''+escapeAttr(site.id)+'\',\''+escapeAttr(l.id)+'\')" title="'+(statusLabels[l.status]||'')+'">'+
        '<span class="lt-icon">'+icon+'</span> '+escapeHtml(l.number||(''+(i+1)))+'</button>';
    }).join('');

    html+='<div class="site-card">'+
      '<div class="site-card-top">'+
        '<span class="site-card-name">'+escapeHtml(site.name)+'</span>'+
        '<span class="site-card-badge '+mainStatus+'">'+statusLabels[mainStatus]+'</span>'+
      '</div>'+
      '<div class="site-card-body">'+
        (site.address?'<div class="site-card-addr">📍 '+escapeHtml(site.address)+'</div>':'')+
        '<div class="site-card-stats">'+
          '<span>✅ <strong>'+done+'</strong> terminee(s)</span>'+
          (started>0?'<span>🔨 <strong>'+started+'</strong> en cours</span>':'')+
          (demarre>0?'<span>▶️ <strong>'+demarre+'</strong> demarre(s)</span>':'')+
          (planned>0?'<span>📋 <strong>'+planned+'</strong> planifiee(s)</span>':'')+
          (manager?'<span>👤 '+escapeHtml(manager.name)+'</span>':'')+
        '</div>'+
      '</div>'+
      '<div class="site-card-progress-wrap">'+
        '<div class="site-card-progress"><div class="site-card-progress-fill" style="width:'+pct+'%;background:'+barColor+'"></div></div>'+
        '<div class="site-card-progress-labels"><span>'+pct+'%</span><span>'+latrines.length+' latrine(s)</span></div>'+
      '</div>'+
      '<div class="site-card-latrines">'+
        '<div class="site-card-latrines-header">'+
          '<h4>Latrines</h4>'+
          '<button onclick="addLatrineToSite(\''+escapeAttr(site.id)+'\')" title="Ajouter une latrine">+ Ajouter</button>'+
        '</div>'+
        '<div class="latrine-tags">'+latrineTags+'</div>'+
      '</div>'+
      '<div class="site-card-actions-row">'+
        '<button class="act-edit" onclick="editSite(\''+escapeAttr(site.id)+'\')" title="Modifier">✎</button>'+
        '<button class="act-add" onclick="addLatrineToSite(\''+escapeAttr(site.id)+'\')" title="Ajouter une latrine">+</button>'+
        '<button class="act-del" onclick="deleteSite(\''+escapeAttr(site.id)+'\')" title="Supprimer">✕</button>'+
      '</div>'+
    '</div>';
  });
  html+='</div>';
  container.innerHTML=html;
}








// ── Team ──
function renderTeam(){
  const container=document.getElementById('team-list');
  const reportTeamSelect=document.getElementById('report-team');
  if(reportTeamSelect){
    reportTeamSelect.innerHTML=APP.members.map(m=>'<option value="'+escapeAttr(m.id)+'">'+escapeHtml(m.name)+' ('+escapeHtml(m.role)+')</option>').join('');
  }
  if(!APP.members.length){
    container.innerHTML='<div style="text-align:center;padding:3rem;color:var(--text-muted)">'+
      '<div style="font-size:2.5rem;margin-bottom:.8rem"></div>'+
      '<p>Aucun membre dans l\'équipe.</p>'+
      '<p style="font-size:.78rem;margin-top:.4rem">Ajoutez vos travailleurs pour commencer.</p></div>';
    return;
  }
  container.innerHTML=APP.members.map(m=>
    '<div class="member-card">'+
      '<div class="member-avatar">'+escapeHtml(getInitials(m.name))+'</div>'+
      '<div class="member-info">'+
        '<div class="member-name">'+escapeHtml(m.name)+'</div>'+
        '<div class="member-role">'+escapeHtml(m.role)+'</div>'+
        (m.phone?'<div class="member-phone">📞 '+escapeHtml(m.phone)+'</div>':'')+
        (m.notes?'<div class="member-notes">'+escapeHtml(m.notes)+'</div>':'')+
        '<div class="member-actions">'+
          '<button class="btn-sm btn-secondary" onclick="editMember(\''+escapeAttr(m.id)+'\')">✎ Modifier</button>'+
          '<button class="btn-sm btn-danger" onclick="deleteMember(\''+escapeAttr(m.id)+'\')">✕ Supprimer</button>'+
        '</div>'+
      '</div>'+
    '</div>'
  ).join('');
}





// ── Planning ──
function renderPlanning(){
  const container=document.getElementById('planning-view');
  const startInput=document.getElementById('planning-start');
  const titleEl=document.getElementById('planning-title');

  if(titleEl)titleEl.textContent='📅 Planning — '+APP.project.months+' mois';

  const startMonth=startInput.value||APP.project.startDate||new Date().toISOString().slice(0,7);
  const startDate=new Date(startMonth+'-01');
  const allLatrines=getAllLatrines();
  const completed=allLatrines.filter(l=>l.status==='termine');
  const inProgress=allLatrines.filter(l=>l.status==='en_cours').length;
  const demarre=allLatrines.filter(l=>l.status==='demarre').length;

  const monthNames=['Janvier','Fevrier','Mars','Avril','Mai','Juin','Juillet','Aout','Septembre','Octobre','Novembre','Decembre'];
  const targetPerMonth=Math.ceil(APP.project.totalLatrines/APP.project.months);
  const now=new Date();

  // Summary bar
  let html='<div class="subtab-summary">'+
    '<div class="subtab-summary-item"><div class="subtab-summary-icon green">✅</div><div><div class="subtab-summary-num">'+completed.length+'</div><div class="subtab-summary-label">Sur '+APP.project.totalLatrines+'</div></div></div>'+
    '<div class="subtab-summary-item"><div class="subtab-summary-icon amber">🔨</div><div><div class="subtab-summary-num">'+inProgress+'</div><div class="subtab-summary-label">En cours</div></div></div>'+
    '<div class="subtab-summary-item"><div class="subtab-summary-icon blue">🎯</div><div><div class="subtab-summary-num">'+targetPerMonth+'</div><div class="subtab-summary-label">Objectif/mois</div></div></div>'+
    '<div class="subtab-summary-item"><div class="subtab-summary-icon purple">📅</div><div><div class="subtab-summary-num">'+APP.project.months+'</div><div class="subtab-summary-label">Mois</div></div></div>'+
    '</div>';

  html+='<div class="planning-timeline">';
  for(let i=0;i<APP.project.months;i++){
    const d=new Date(startDate);
    d.setMonth(d.getMonth()+i);
    const monthName=monthNames[d.getMonth()]+' '+d.getFullYear();

    const expectedByMonth=targetPerMonth*(i+1);
    const pct=APP.project.totalLatrines>0?Math.round((completed.length/APP.project.totalLatrines)*100):0;

    const isPast=d<new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const isCurrent=d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();
    const isFullyDone=completed.length>=expectedByMonth;

    let barWidth=Math.min(100,pct)+'%';
    let barColor=isFullyDone?'var(--green)':(completed.length>0?'var(--amber)':'var(--blue)');
    let cssClass=isCurrent?'current':(isFullyDone?'done':(isPast?'past':''));

    let statusText, statusClass;
    if(isFullyDone){statusText='✅ Objectif atteint';statusClass='good';}
    else if(completed.length>0){statusText='⚠️ '+completed.length+'/'+expectedByMonth;statusClass='warn';}
    else if(isCurrent||!isPast){statusText='📋 En attente';statusClass='waiting';}
    else{statusText='❌ Retard';statusClass='late';}

    const doneThisMonth=completed.filter(l=>{
      if(!l.endDate)return false;
      const ed=new Date(l.endDate+'T00:00:00');
      return ed.getMonth()===d.getMonth()&&ed.getFullYear()===d.getFullYear();
    }).length;

    html+='<div class="planning-month-card '+cssClass+'">'+
      '<div class="planning-month-header">'+
        '<span class="planning-month-name">'+monthName+'</span>'+
        '<span class="planning-month-status '+statusClass+'">'+statusText+'</span>'+
      '</div>'+
      '<div class="planning-month-bar-wrap">'+
        '<div class="planning-month-bar"><div class="planning-month-fill" style="width:'+barWidth+';background:'+barColor+'"></div></div>'+
      '</div>'+
      '<div class="planning-month-details">'+
        '<span>🎯 Objectif : <strong>'+targetPerMonth+'</strong> latrines</span>'+
        '<span>✅ Terminees ce mois : <strong>'+doneThisMonth+'</strong></span>'+
        '<span>📊 Cumul : <strong>'+completed.length+'</strong>/'+expectedByMonth+'</span>'+
        (isCurrent?'<span style="color:var(--blue)">📍 Mois en cours</span>':'')+
      '</div>'+
    '</div>';
  }
  html+='</div>';

  html+='<div class="planning-legend">'+
    '<span class="legend-item"><span class="legend-color" style="background:var(--green)"></span> Termine</span>'+
    '<span class="legend-item"><span class="legend-color" style="background:var(--amber)"></span> En cours</span>'+
    '<span class="legend-item"><span class="legend-color" style="background:var(--blue)"></span> Planifie</span>'+
    '<span class="legend-item"><span class="legend-color" style="background:var(--border)"></span> Non demarre</span>'+
  '</div>';

  container.innerHTML=html;
}

// ── Journal de Chantier ──
const WEATHER_MAP={ensoleille:'☀️ Ensoleillé',nuageux:'⛅ Nuageux',pluvieux:'🌧 Pluvieux',orageux:'⛈ Orageux',venteux:'💨 Venteux',chaud:'🌡 Très chaud'};

function renderReports(){
  const container=document.getElementById('reports-list');
  const siteSelect=document.getElementById('report-site');
  if(siteSelect){
    siteSelect.innerHTML='<option value="">— Choisir —</option>'+
      APP.sites.map(s=>'<option value="'+escapeAttr(s.id)+'">'+escapeHtml(s.name)+'</option>').join('');
  }
  const filterSelect=document.getElementById('report-site-filter');
  if(filterSelect){
    const currentVal=filterSelect.value;
    filterSelect.innerHTML='<option value="all">Tous les sites</option>'+
      APP.sites.map(s=>'<option value="'+escapeAttr(s.id)+'">'+escapeHtml(s.name)+'</option>').join('');
    filterSelect.value=currentVal;
  }

  const allLatrines=getAllLatrines();
  const totalDone=allLatrines.filter(l=>l.status==='termine').length;

  // Summary bar
  let html='<div class="subtab-summary">'+
    '<div class="subtab-summary-item"><div class="subtab-summary-icon green">📋</div><div><div class="subtab-summary-num">'+APP.reports.length+'</div><div class="subtab-summary-label">Entrees</div></div></div>'+
    '<div class="subtab-summary-item"><div class="subtab-summary-icon amber">✅</div><div><div class="subtab-summary-num">'+totalDone+'</div><div class="subtab-summary-label">Latr. terminees</div></div></div>'+
    '<div class="subtab-summary-item"><div class="subtab-summary-icon blue">📍</div><div><div class="subtab-summary-num">'+APP.sites.length+'</div><div class="subtab-summary-label">Sites</div></div></div>'+
    '</div>';

  if(!APP.reports.length){
    container.innerHTML=html+'<div style="text-align:center;padding:3rem;color:var(--text-muted)">'+
      '<div style="font-size:2.5rem;margin-bottom:.8rem">📋</div>'+
      '<p>Aucune entree dans le journal de chantier.</p>'+
      '<p style="font-size:.78rem;margin-top:.4rem">Creez votre premiere entree journaliere.</p></div>';
    return;
  }
  let filtered=APP.reports||[];
  if(REPORT_SITE_FILTER!=='all')filtered=filtered.filter(r=>r.siteId===REPORT_SITE_FILTER);
  const sorted=filtered.slice().sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));

  html+='<div class="report-list">';
  sorted.forEach(r=>{
    const wfTotal=(r.wfMasons||0)+(r.wfCarpenters||0)+(r.wfPlumbers||0)+(r.wfLaborers||0)+(r.wfOther||0);
    const weatherIcon=r.weather?WEATHER_MAP[r.weather]||r.weather:'';

    html+='<div class="report-card">'+
      '<div class="report-card-top">'+
        '<div class="report-card-left">'+
          '<div class="report-card-date">'+(weatherIcon?escapeHtml(weatherIcon)+' ':'')+formatDate(r.date)+'</div>'+
          '<div class="report-card-site">'+escapeHtml(r.siteName)+'</div>'+
        '</div>'+
        '<div class="report-card-actions">'+
          '<button class="act-pdf" onclick="printReport(\''+escapeAttr(r.id)+'\')" title="Exporter PDF">📄</button>'+
          '<button class="act-del" onclick="deleteReport(\''+escapeAttr(r.id)+'\')" title="Supprimer">✕</button>'+
        '</div>'+
      '</div>'+
      '<div class="report-card-metrics">'+
        '<span class="metric green">✅ '+r.completed+' terminee(s)</span>'+
        '<span class="metric amber">🔨 '+r.inProgress+' en cours</span>'+
        (r.teamNames&&r.teamNames.length?'<span class="metric purple">👥 '+r.teamNames.length+' present(s)</span>':'')+
        (wfTotal>0?'<span class="metric blue">👷 '+wfTotal+' ouvrier(s)</span>':'')+
      '</div>';

    const sections=[
      {label:'📦 Materiaux livres',content:r.materialsDelivered},
      {label:'🔧 Materiaux utilises',content:r.materials},
      {label:'🔨 Taches effectuees',content:r.tasks},
      {label:'⚠️ Incidents',content:r.issues},
      {label:'🔍 Visites de controle',content:r.inspections},
      {label:'📝 Notes',content:r.notes},
    ];
    const hasSections=sections.some(s=>s.content);
    if(hasSections){
      html+='<div class="report-card-sections">';
      sections.forEach(s=>{
        if(s.content){
          html+='<div class="report-section">'+
            '<div class="report-section-label">'+s.label+'</div>'+
            '<div class="report-section-content">'+escapeHtml(s.content)+'</div>'+
          '</div>';
        }
      });
      html+='</div>';
    }
    html+='</div>';
  });
  html+='</div>';
  container.innerHTML=html;
}




// ── PDF Export / Partage WhatsApp ──
// Génère un HTML propre et le convertit en Blob pour partage

function printOrShare(title, htmlContent, filename){
  const meta=getActiveProjMeta();
  const fullHtml='<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">'+
    '<meta name="viewport" content="width=device-width,initial-scale=1.0">'+
    '<title>'+escapeHtml(title)+'</title>'+
    '<style>'+
      '*,*::before,*::after{margin:0;padding:0;box-sizing:border-box}'+
      'body{'+
        'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Noto Sans","Helvetica Neue",Arial,sans-serif;'+
        'padding:20px;color:#1E2A3A;line-height:1.7;font-size:14px;'+
        'background:#fff;max-width:800px;margin:0 auto'+
      '}'+
      '.doc-header{border-bottom:2px solid #2D8A56;padding-bottom:12px;margin-bottom:16px;display:flex;align-items:center;gap:12px}'+
      '.doc-header .logo{width:36px;height:36px;border-radius:8px;background:linear-gradient(135deg,#3D6FA5,#2D8A56);flex-shrink:0}'+
      '.doc-header h1{font-size:18px;font-weight:700;color:#1E2A3A}'+
      '.doc-header .sub{font-size:12px;color:#6B7688}'+
      '.doc-meta{font-size:12px;color:#6B7688;margin-bottom:16px}'+
      '.doc-footer{text-align:center;color:#999;font-size:10px;margin-top:30px;border-top:1px solid #ddd;padding-top:12px}'+
      'table{width:100%;border-collapse:collapse;margin:10px 0;font-size:13px}'+
      'th{background:#2F5A82;color:#fff;padding:10px 8px;font-size:12px;text-align:left;font-weight:600}'+
      'td{padding:8px;border-bottom:1px solid #e0e0e0}'+
      'tr:nth-child(even){background:#f7f9fc}'+
      '.badge{display:inline-block;padding:2px 10px;border-radius:12px;font-size:11px;font-weight:600}'+
      '.badge-green{background:#d4edda;color:#155724}'+
      '.badge-yellow{background:#fff3cd;color:#856404}'+
      '.badge-blue{background:#cce5ff;color:#004085}'+
      '.badge-red{background:#f8d7da;color:#721c24}'+
      '.report-card{border:1px solid #ddd;border-radius:8px;padding:14px 16px;margin-bottom:14px;page-break-inside:avoid}'+
      '.report-card .rc-header{border-bottom:2px solid #5A8FC4;padding-bottom:8px;margin-bottom:8px}'+
      '.report-card .rc-header .rc-date{font-weight:700;font-size:15px}'+
      '.report-card .rc-header .rc-site{color:#5A8FC4;font-size:13px}'+
      '.report-stats{display:flex;gap:16px;font-size:13px;margin-bottom:6px}'+
      '.report-section{margin-top:6px}'+
      '.report-section h4{font-size:12px;color:#6B7688;margin-bottom:2px}'+
      '.report-section p{font-size:13px;color:#1E2A3A;line-height:1.5}'+
      '@media print{'+
        'body{padding:10px;font-size:12px}'+
        'table{font-size:11px}'+
        '.doc-header h1{font-size:16px}'+
        '.badge{-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
        'th{-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
        'tr:nth-child(even){-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
      '}'+
      '@media(max-width:480px){'+
        'body{padding:12px;font-size:13px}'+
        'table{font-size:11px}'+
        'th,td{padding:6px 4px}'+
        '.report-card{padding:10px 12px}'+
        '.report-stats{flex-wrap:wrap;gap:8px}'+
        '.doc-header h1{font-size:16px}'+
      '}'+
    '</style></head><body>'+
    '<div class="doc-header">'+
      '<div class="logo"></div>'+
      '<div><h1>VISION NOBLE</h1>'+
      '<div class="sub">'+(meta?escapeHtml(meta.name):'Projet')+'</div></div>'+
    '</div>'+
    '<div class="doc-meta">📄 '+escapeHtml(title)+'</div>'+
    htmlContent+
    '<div class="doc-footer">Document Vision Noble — '+new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})+'</div>'+
    '</body></html>';

  // Tentative de partage via Web Share API (WhatsApp, Telegram, etc.)
  tryShareBlob(fullHtml, filename, title);
}

function tryShareBlob(html, filename, title){
  const blob=new Blob([html],{type:'text/html'});
  const file=new File([blob], filename+'.html', {type:'text/html'});

  if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
    navigator.share({
      title: title,
      text: '📋 '+title+' — VISION NOBLE',
      files: [file]
    }).then(()=>{
      showToast('✅ Document partagé !');
    }).catch(e=>{
      if(e.name!=='AbortError')fallbackDownload(blob, filename+'.html');
    });
  } else if(navigator.share){
    // Web Share sans fichier → partage le lien (ouvrir dans navigateur)
    const url=URL.createObjectURL(blob);
    navigator.share({
      title: title,
      text: '📋 '+title+' — VISION NOBLE\nOuvrir dans le navigateur puis exporter en PDF :',
      url: url
    }).catch(()=>{
      fallbackDownload(blob, filename+'.html');
      URL.revokeObjectURL(url);
    });
  } else {
    fallbackDownload(blob, filename+'.html');
  }
}

function fallbackDownload(blob, filename){
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download=filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url), 5000);
  showToast('📄 Fichier téléchargé — envoyez-le sur WhatsApp !');
}

function getReportPrintHTML(report){
  const weather=report.weather?WEATHER_MAP[report.weather]||report.weather:'';
  const weatherHtml=weather?'<p>🌤 '+escapeHtml(weather)+'</p>':'';
  const teamList=report.teamNames&&report.teamNames.length?'<p>👥 <strong>Équipe :</strong> '+report.teamNames.join(', ')+'</p>':'';
  const wfHtml=(report.wfMasons||report.wfCarpenters||report.wfPlumbers||report.wfLaborers||report.wfOther)?
    '<p>👷 <strong>Effectifs :</strong> '+
    (report.wfMasons?report.wfMasons+' mason(s) ':'')+
    (report.wfCarpenters?report.wfCarpenters+' menuisier(s) ':'')+
    (report.wfPlumbers?report.wfPlumbers+' plombier(s) ':'')+
    (report.wfLaborers?report.wfLaborers+' maneuvre(s) ':'')+
    (report.wfOther?report.wfOther+' autre(s) ':'')+
    '</p>':'';
  const matDelivered=report.materialsDelivered?'<div class="report-section"><h4>📦 Materiaux livres</h4><p>'+escapeHtml(report.materialsDelivered)+'</p></div>':'';
  const materials=report.materials?'<div class="report-section"><h4>🔧 Materiaux utilises</h4><p>'+escapeHtml(report.materials)+'</p></div>':'';
  const tasks=report.tasks?'<div class="report-section"><h4>🔨 Taches effectuees</h4><p>'+escapeHtml(report.tasks)+'</p></div>':'';
  const issues=report.issues?'<div class="report-section"><h4>⚠️ Incidents / anomalies</h4><p>'+escapeHtml(report.issues)+'</p></div>':'';
  const inspections=report.inspections?'<div class="report-section"><h4>🔍 Visites de controle</h4><p>'+escapeHtml(report.inspections)+'</p></div>':'';
  const notes=report.notes?'<div class="report-section"><h4>📝 Notes</h4><p>'+escapeHtml(report.notes)+'</p></div>':'';
  return '<div class="report-card">'+
    '<div class="rc-header">'+
      '<div style="display:flex;justify-content:space-between;flex-wrap:wrap">'+
        '<div><span class="rc-date">'+(weather?escapeHtml(weather)+' ':'')+formatDate(report.date)+'</span></div>'+
        '<span class="rc-site">'+escapeHtml(report.siteName)+'</span>'+
      '</div>'+
    '</div>'+
    '<div class="report-stats">'+
      '<span style="color:#27AE60">✔ '+report.completed+' terminee(s)</span>'+
      '<span style="color:#D4A055">🛠 '+report.inProgress+' en cours</span>'+
    '</div>'+
    weatherHtml+teamList+wfHtml+matDelivered+materials+tasks+issues+inspections+notes+
  '</div>';
}

function printReport(reportId){
  const report=(APP.reports||[]).find(r=>r.id===reportId);
  if(!report){showToast('Entree introuvable.');return}
  const meta=getActiveProjMeta();
  const title='Journal de Chantier — '+formatDate(report.date);
  const content=getReportPrintHTML(report);
  printOrShare(title, content, 'journal_chantier_'+report.date);
}

function printAllReports(){
  let reports=APP.reports||[];
  if(REPORT_SITE_FILTER!=='all')reports=reports.filter(r=>r.siteId===REPORT_SITE_FILTER);
  if(!reports.length){showToast('Aucune entree a exporter.');return}
  const sorted=reports.slice().sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));
  const siteFilterName=REPORT_SITE_FILTER!=='all'?APP.sites.find(s=>s.id===REPORT_SITE_FILTER)?.name:null;
  const title=siteFilterName?'Journal de Chantier — '+escapeHtml(siteFilterName):'Journal de Chantier — Tous les sites';
  const content=sorted.map(r=>getReportPrintHTML(r)).join('');
  printOrShare(title, content, 'journal_complet_'+(siteFilterName||'tous'));
}





function getFilteredSites(){
  let sites=APP.sites||[];
  if(SITE_STATUS_FILTER==='termine'){
    sites=sites.filter(s=>(s.latrines||[]).length>0&&(s.latrines||[]).every(l=>l.status==='termine'));
  }else if(SITE_STATUS_FILTER==='en_cours'){
    sites=sites.filter(s=>(s.latrines||[]).some(l=>l.status==='en_cours'||l.status==='demarre'));
  }else if(SITE_STATUS_FILTER==='planifie'){
    sites=sites.filter(s=>(s.latrines||[]).length===0||(s.latrines||[]).every(l=>l.status==='planifie'));
  }else if(SITE_STATUS_FILTER==='inactif'){
    sites=sites.filter(s=>!(s.latrines||[]).some(l=>l.status==='termine'||l.status==='en_cours'||l.status==='demarre'));
  }
  if(SITE_SEARCH_TERM){
    sites=sites.filter(s=>
      (s.name||'').toLowerCase().includes(SITE_SEARCH_TERM)||
      (s.address||'').toLowerCase().includes(SITE_SEARCH_TERM)||
      (s.notes||'').toLowerCase().includes(SITE_SEARCH_TERM)
    );
  }
  return sites;
}

// ── Logistique ──

function renderLogistics(){
  renderLogisticsKPI();
  renderLogisticsList();
}

function renderLogisticsKPI(){
  const el=document.getElementById('logistics-kpi');
  if(!el)return;
  const entries=APP.logistics||[];
  const annonce=entries.filter(e=>e.statut==='annonce').length;
  const tpe=entries.filter(e=>e.statut==='tpe_confirme').length;
  const reception=entries.filter(e=>e.statut==='reception').length;
  const annule=entries.filter(e=>e.statut==='annule').length;
  el.innerHTML=
    '<div class="kpi-card"><div class="kpi-icon" style="background:var(--blue-soft)">📤</div><div class="kpi-info"><div class="kpi-value">'+annonce+'</div><div class="kpi-label">Annoncées</div></div><div class="kpi-bar"><div class="kpi-bar-fill" style="width:100%;background:var(--blue)"></div></div></div>'+
    '<div class="kpi-card"><div class="kpi-icon" style="background:var(--amber-soft)">📦</div><div class="kpi-info"><div class="kpi-value">'+tpe+'</div><div class="kpi-label">TPE confirmé</div></div><div class="kpi-bar"><div class="kpi-bar-fill" style="width:100%;background:var(--amber)"></div></div></div>'+
    '<div class="kpi-card"><div class="kpi-icon" style="background:var(--green-soft)">✅</div><div class="kpi-info"><div class="kpi-value">'+reception+'</div><div class="kpi-label">Réceptionnées</div></div><div class="kpi-bar"><div class="kpi-bar-fill" style="width:100%;background:var(--green)"></div></div></div>'+
    '<div class="kpi-card"><div class="kpi-icon" style="background:'+(annule>0?'var(--red-soft)':'var(--bg-input)')+'">'+(annule>0?'❌':'🚚')+'</div><div class="kpi-info"><div class="kpi-value">'+entries.length+'</div><div class="kpi-label">Total expéditions</div></div><div class="kpi-bar"><div class="kpi-bar-fill" style="width:100%;background:var(--purple)"></div></div></div>';
}

function renderLogisticsList(){
  const el=document.getElementById('logistics-list');
  if(!el)return;
  let entries=APP.logistics||[];
  if(LOGISTICS_SITE_FILTER!=='all')entries=entries.filter(e=>e.siteId===LOGISTICS_SITE_FILTER);
  const sorted=entries.slice().sort((a,b)=>new Date(b.dateDepart||0)-new Date(a.dateDepart||0));
  if(!sorted.length){
    el.innerHTML='<div class="logistics-empty">🚚 Aucune expédition enregistrée.<br><span style="font-size:.74rem">Cliquez sur « + Nouvelle expédition » pour commencer.</span></div>';
    return;
  }
  el.innerHTML=sorted.map(e=>{
    const statutLabel={annonce:'Annoncée',tpe_confirme:'TPE confirmé',reception:'Réceptionnée',annule:'Annulée'};
    const siteName=APP.sites.find(s=>s.id===e.siteId)?.name||e.siteName||'—';
    return '<div class="logistics-item statut-'+e.statut+'">'+
      '<div class="logistics-header">'+
        '<div><div class="logistics-fournisseur">'+escapeHtml(e.fournisseur)+'</div><div class="logistics-site">📍 '+escapeHtml(siteName)+'</div></div>'+
        '<span class="logistics-badge logistics-badge-'+e.statut+'">'+(statutLabel[e.statut]||e.statut)+'</span>'+
      '</div>'+
      '<div class="logistics-details">'+
        '<span>📦 '+escapeHtml(e.materiel)+'</span>'+
        '<span>🔢 '+formatNumber(e.quantite)+' '+(e.unite||'')+'</span>'+
        '<span>📅 Départ: '+formatDate(e.dateDepart)+'</span>'+
        (e.statut==='tpe_confirme'||e.statut==='reception'?'<span>📬 TPE: '+formatDate(e.dateReceptionTpe)+'</span>':'')+
        (e.statut==='reception'?'<span>✅ Reçu: '+formatDate(e.dateReceptionFinale)+'</span>':'')+
        (e.statut==='reception'&&e.quantiteRecue?'<span>📊 Reçu: '+formatNumber(e.quantiteRecue)+' '+e.unite+'</span>':'')+
      '</div>'+
      (e.notes?'<div style="font-size:.74rem;color:var(--text-muted);font-style:italic;margin-bottom:.2rem">📝 '+escapeHtml(e.notes)+'</div>':'')+
      (e.photo?'<img src="'+escapeAttr(e.photo)+'" class="logistics-photo-thumb" onclick="window.open(\''+escapeAttr(e.photo)+'\')" title="Cliquer pour agrandir">':'')+
      logistiqueTimeline(e.statut,e.dateDepart,e.dateReceptionTpe,e.dateReceptionFinale)+
      '<div class="logistics-actions">'+
        '<button class="btn-sm btn-secondary" onclick="openLogisticsModal(\''+escapeAttr(e.id)+'\')">✎ Détails</button>'+
        (e.statut==='annonce'?'<button class="btn-sm" style="background:var(--amber-soft);color:var(--amber);border:1px solid rgba(212,160,85,.2);border-radius:var(--radius-sm);padding:.28rem .55rem;font-size:.7rem;cursor:pointer" onclick="confirmerTPE(\''+escapeAttr(e.id)+'\')">📦 TPE reçu</button>':'')+
        (e.statut==='tpe_confirme'?'<button class="btn-sm btn-primary" onclick="confirmerReception(\''+escapeAttr(e.id)+'\')">✅ Réception finale</button>':'')+
        (e.statut!=='reception'&&e.statut!=='annule'?'<button class="btn-sm btn-danger" onclick="annulerExpedition(\''+escapeAttr(e.id)+'\')">✕ Annuler</button>':'')+
      '</div>'+
    '</div>';
  }).join('');
}

function logistiqueTimeline(statut,depart,tpe,finale){
  const icons=['📤','📦','✅'];
  if(statut==='annule')return '<div class="logistics-timeline"><span style="color:var(--red)">❌ Expédition annulée</span></div>';
  const steps=[
    {key:'annonce',label:'Départ',date:depart},
    {key:'tpe_confirme',label:'TPE',date:tpe},
    {key:'reception',label:'Réception',date:finale}
  ];
  let current=0;
  if(statut==='tpe_confirme')current=1;
  else if(statut==='reception')current=2;
  return '<div class="logistics-timeline">'+
    steps.map((s,i)=>{
      const cls=i<current?'done':(i===current?'active':'pending');
      const dateStr=s.date?' '+formatDate(s.date):'';
      return '<span class="logistics-timeline-step '+cls+'">'+icons[i]+' '+s.label+dateStr+'</span>'+
        (i<steps.length-1?'<span class="logistics-timeline-arrow">→</span>':'');
    }).join('')+
  '</div>';
}






function openLogisticsFilter(){
  const sites=APP.sites||[];
  const options=sites.map(s=>'<option value="'+escapeAttr(s.id)+'">'+escapeHtml(s.name)+'</option>').join('');
  const val=prompt('Filtrer par site (laissez vide pour tout voir) :\n'+
    sites.map((s,i)=>'  '+(i+1)+'. '+s.name).join('\n'));
  if(val===null)return;
  const found=sites.find(s=>s.name.toLowerCase().includes(val.toLowerCase()));
  if(found)LOGISTICS_SITE_FILTER=found.id;
  else if(val.trim()==='')LOGISTICS_SITE_FILTER='all';
  else showToast('Site non trouvé.');
  renderLogisticsList();
}

function exportLogisticsPDF(){
  const entries=APP.logistics||[];
  if(!entries.length){showToast('Aucune expedition a exporter.');return}
  const filtered=LOGISTICS_SITE_FILTER!=='all'?entries.filter(e=>e.siteId===LOGISTICS_SITE_FILTER):entries;
  if(!filtered.length){showToast('Aucune expedition pour ce filtre.');return}
  const sorted=filtered.slice().sort((a,b)=>new Date(b.dateDepart||0)-new Date(a.dateDepart||0));
  const siteFilterName=LOGISTICS_SITE_FILTER!=='all'?APP.sites.find(s=>s.id===LOGISTICS_SITE_FILTER)?.name:null;
  const meta=getActiveProjMeta();
  const statutLabel={annonce:'Annoncee',tpe_confirme:'TPE confirme',reception:'Receptionnee',annule:'Annulee'};

  let rows='';
  sorted.forEach(e=>{
    const siteName=APP.sites.find(s=>s.id===e.siteId)?.name||e.siteName||'—';
    const s=e.statut||'annonce';
    const badgeClass=s==='reception'?'badge-green':s==='tpe_confirme'?'badge-yellow':s==='annule'?'badge-red':'badge-blue';
    rows+='<tr>'+
      '<td>'+escapeHtml(e.fournisseur)+'</td>'+
      '<td>'+escapeHtml(siteName)+'</td>'+
      '<td>'+escapeHtml(e.materiel)+'</td>'+
      '<td style="text-align:center">'+formatNumber(e.quantite)+' '+(e.unite||'')+'</td>'+
      '<td style="text-align:center">'+formatDate(e.dateDepart)+'</td>'+
      '<td style="text-align:center">'+formatDate(e.dateReceptionTpe)+'</td>'+
      '<td style="text-align:center">'+(s==='reception'?formatDate(e.dateReceptionFinale):'—')+'</td>'+
      '<td style="text-align:center">'+(s==='reception'?formatNumber(e.quantiteRecue):'—')+'</td>'+
      '<td style="text-align:center"><span class="badge '+badgeClass+'">'+(statutLabel[s]||s)+'</span></td>'+
      '<td style="font-size:11px;color:#666">'+escapeHtml(e.notes||'')+'</td>'+
    '</tr>';
  });

  const title=siteFilterName?'Rapport Logistique — '+escapeHtml(siteFilterName):'Rapport Logistique — Tous sites';
  const content='<p style="font-size:13px;color:#6B7688;margin-bottom:12px"><strong>'+sorted.length+'</strong> expedition(s)</p>'+
    '<table><thead><tr>'+
      '<th>Fournisseur</th><th>Site</th><th>Materiau</th><th style="text-align:center">Qte</th><th style="text-align:center">Depart</th><th style="text-align:center">TPE</th><th style="text-align:center">Recep.</th><th style="text-align:center">Recu</th><th style="text-align:center">Statut</th><th>Notes</th>'+
    '</tr></thead><tbody>'+rows+'</tbody></table>';

  printOrShare(title, content, 'rapport_logistique_'+(siteFilterName||'tous'));
}

// ── Export PDF ──

function exportFinancePDF(){
  const entries=APP.finances.entries||[];
  if(!entries.length){showToast('Aucune transaction a exporter.');return}
  let filtered=entries;
  if(FINANCE_FILTER!=='all')filtered=filtered.filter(e=>e.type===FINANCE_FILTER);
  const search=(document.getElementById('finance-search')?.value||'').toLowerCase();
  if(search)filtered=filtered.filter(e=>(e.description||'').toLowerCase().includes(search)||(e.category||'').toLowerCase().includes(search));
  const sorted=filtered.slice().sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));
  const {totalIncome,totalExpense,balance}=getFinanceTotals();
  const partners=APP.partners||[];
  const totalFinanced=partners.reduce((s,p)=>s+(p.totalAmount||0),0);
  const totalAvance=partners.reduce((s,p)=>s+(p.advanceReceived||0),0);

  let rows='';
  sorted.forEach(t=>{
    const typeLabel=t.type==='income'?'Revenu':'Dépense';
    const sign=t.type==='income'?'+':'−';
    rows+='<tr>'+
      '<td>'+formatDate(t.date)+'</td>'+
      '<td>'+escapeHtml(typeLabel)+'</td>'+
      '<td>'+escapeHtml(t.category)+'</td>'+
      '<td style="text-align:right">'+sign+' '+formatCurrency(t.amount)+'</td>'+
      '<td>'+escapeHtml(t.description||'')+'</td>'+
    '</tr>';
  });

  const typeFilterLabel=FINANCE_FILTER!=='all'?(FINANCE_FILTER==='income'?' — Revenus':' — Dépenses'):'';
  const title='Rapport Financier'+typeFilterLabel;
  const content=
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:18px">'+
      '<div class="report-card" style="text-align:center;margin:0">'+
        '<div style="font-size:11px;color:#6B7688">Total Revenus</div>'+
        '<div style="font-size:18px;font-weight:700;color:#27AE60">'+formatCurrency(totalIncome)+'</div></div>'+
      '<div class="report-card" style="text-align:center;margin:0">'+
        '<div style="font-size:11px;color:#6B7688">Total Dépenses</div>'+
        '<div style="font-size:18px;font-weight:700;color:#E74C3C">'+formatCurrency(totalExpense)+'</div></div>'+
      '<div class="report-card" style="text-align:center;margin:0">'+
        '<div style="font-size:11px;color:#6B7688">Solde</div>'+
        '<div style="font-size:18px;font-weight:700;color:'+(balance>=0?'#2D8A56':'#E74C3C')+'">'+formatCurrency(balance)+'</div></div>'+
    '</div>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:18px">'+
      '<div class="report-card" style="text-align:center;margin:0">'+
        '<div style="font-size:11px;color:#6B7688">Total financé (partenaires)</div>'+
        '<div style="font-size:15px;font-weight:600">'+formatCurrency(totalFinanced)+'</div></div>'+
      '<div class="report-card" style="text-align:center;margin:0">'+
        '<div style="font-size:11px;color:#6B7688">Avances reçues</div>'+
        '<div style="font-size:15px;font-weight:600">'+formatCurrency(totalAvance)+'</div></div>'+
    '</div>'+
    '<p style="font-size:13px;color:#6B7688;margin-bottom:8px"><strong>'+sorted.length+'</strong> transaction(s)</p>'+
    '<table><thead><tr>'+
      '<th>Date</th><th>Type</th><th>Catégorie</th><th style="text-align:right">Montant</th><th>Description</th>'+
    '</tr></thead><tbody>'+rows+'</tbody></table>';
  printOrShare(title, content, 'rapport_financier');
}

function exportPartnerPDF(){
  const partners=APP.partners||[];
  if(!partners.length){showToast('Aucun partenaire a exporter.');return}
  const totalFinanced=partners.reduce((s,p)=>s+(p.latrineCount||0)*(p.pricePerLatrine||0),0);
  const totalAdvance=partners.reduce((s,p)=>s+(p.advanceReceived||0),0);
  const totalBalance=totalFinanced-totalAdvance;

  let cards='';
  partners.forEach(p=>{
    const total=(p.latrineCount||0)*(p.pricePerLatrine||0);
    const advanceReceived=p.advanceReceived||0;
    const balance=total-advanceReceived;
    const pct=total>0?Math.round((advanceReceived/total)*100):0;
    const siteLinks=(p.siteIds||[]).map(sid=>{
      const s=APP.sites.find(x=>x.id===sid);
      return s?escapeHtml(s.name):'';
    }).filter(Boolean).join(', ');

    let paymentsHtml='';
    if(p.payments&&p.payments.length){
      paymentsHtml='<h4 style="font-size:12px;color:#6B7688;margin:8px 0 4px">Paiements</h4>'+
        '<table><thead><tr><th>Date</th><th style="text-align:right">Montant</th></tr></thead><tbody>'+
        p.payments.map(pay=>'<tr><td>'+formatDate(pay.date)+'</td><td style="text-align:right">'+formatCurrency(pay.amount)+'</td></tr>').join('')+
        '</tbody></table>';
    }

    cards+='<div class="report-card">'+
      '<div class="rc-header">'+
        '<div style="display:flex;justify-content:space-between;flex-wrap:wrap">'+
          '<div><span class="rc-date">'+escapeHtml(p.name)+'</span></div>'+
          (p.contact?'<span class="rc-site">'+escapeHtml(p.contact)+'</span>':'')+
        '</div>'+
      '</div>'+
      '<div class="report-stats">'+
        '<span>📦 <strong>'+p.latrineCount+'</strong> latrine(s)</span>'+
        '<span>💰 <strong>'+formatCurrency(total)+'</strong></span>'+
        '<span>📤 Avance reçue : <strong>'+formatCurrency(advanceReceived)+'</strong></span>'+
        '<span>📋 Solde : <strong>'+formatCurrency(balance)+'</strong></span>'+
        '<span>📊 <strong>'+pct+'%</strong> reçu</span>'+
      '</div>'+
      (siteLinks?'<div style="font-size:12px;color:#5A8FC4;margin-top:4px">📍 Sites : '+siteLinks+'</div>':'')+
      paymentsHtml+
    '</div>';
  });

  const title='Rapport Partenaires — Financement';
  const content=
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:18px">'+
      '<div class="report-card" style="text-align:center;margin:0">'+
        '<div style="font-size:11px;color:#6B7688">Total financé</div>'+
        '<div style="font-size:18px;font-weight:700;color:#2D8A56">'+formatCurrency(totalFinanced)+'</div></div>'+
      '<div class="report-card" style="text-align:center;margin:0">'+
        '<div style="font-size:11px;color:#6B7688">Avances reçues</div>'+
        '<div style="font-size:18px;font-weight:700;color:#2F5A82">'+formatCurrency(totalAdvance)+'</div></div>'+
      '<div class="report-card" style="text-align:center;margin:0">'+
        '<div style="font-size:11px;color:#6B7688">Solde à recevoir</div>'+
        '<div style="font-size:18px;font-weight:700;color:#8E44AD">'+formatCurrency(totalBalance)+'</div></div>'+
    '</div>'+
    '<p style="font-size:13px;color:#6B7688;margin-bottom:8px"><strong>'+partners.length+'</strong> partenaire(s)</p>'+
    cards;
  printOrShare(title, content, 'rapport_partenaires');
}

function exportDashboardPDF(){
  const completed=getTotalCompleted();
  const total=APP.project.totalLatrines;
  const remaining=total-completed;
  const percent=total>0?Math.round((completed/total)*100):0;
  const siteCount=APP.sites.length;

  let sitesHtml='';
  if(APP.sites.length){
    sitesHtml='<h3 style="font-size:14px;margin:14px 0 6px">📍 Avancement par site</h3>'+
      '<table><thead><tr><th>Site</th><th style="text-align:center">Terminées</th><th style="text-align:center">Total</th><th style="text-align:center">%</th></tr></thead><tbody>'+
      APP.sites.map(site=>{
        const latrines=site.latrines||[];
        const done=latrines.filter(l=>l.status==='termine').length;
        const pct=latrines.length>0?Math.round((done/latrines.length)*100):0;
        return '<tr><td>'+escapeHtml(site.name)+'</td>'+
          '<td style="text-align:center">'+done+'</td>'+
          '<td style="text-align:center">'+latrines.length+'</td>'+
          '<td style="text-align:center">'+pct+'%</td></tr>';
      }).join('')+
      '</tbody></table>';
  }

  const title='Tableau de Bord — VISION NOBLE';
  const content=
    '<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:10px;margin-bottom:18px">'+
      '<div class="report-card" style="text-align:center;margin:0">'+
        '<div style="font-size:11px;color:#6B7688">Terminées</div>'+
        '<div style="font-size:18px;font-weight:700;color:#27AE60">'+completed+'/'+total+'</div></div>'+
      '<div class="report-card" style="text-align:center;margin:0">'+
        '<div style="font-size:11px;color:#6B7688">Avancement</div>'+
        '<div style="font-size:18px;font-weight:700;color:#2D8A56">'+percent+'%</div></div>'+
      '<div class="report-card" style="text-align:center;margin:0">'+
        '<div style="font-size:11px;color:#6B7688">Restantes</div>'+
        '<div style="font-size:18px;font-weight:700;color:#D4A055">'+remaining+'</div></div>'+
      '<div class="report-card" style="text-align:center;margin:0">'+
        '<div style="font-size:11px;color:#6B7688">Sites</div>'+
        '<div style="font-size:18px;font-weight:700;color:#8E44AD">'+siteCount+'</div></div>'+
    '</div>'+
    sitesHtml+
    '<p style="font-size:12px;color:#999;margin-top:16px;font-style:italic">Les graphiques (Chart.js) ne sont pas inclus dans l\'export PDF.</p>';
  printOrShare(title, content, 'tableau_de_bord');
}

// ── Finances ──

function getFinanceTotals(){
  const entries=APP.finances.entries||[];
  const totalIncome=entries.filter(e=>e.type==='income').reduce((s,e)=>s+parseFloat(e.amount||0),0);
  const totalExpense=entries.filter(e=>e.type==='expense').reduce((s,e)=>s+parseFloat(e.amount||0),0);
  const balance=totalIncome-totalExpense;
  return{totalIncome,totalExpense,balance,count:entries.length};
}

function renderFinances(){
  renderFinanceSummary();
  renderDevis();
  renderFinanceCategories();
  renderFinanceList();
}

function getDepensesTotal(){
  return (APP.devisPerLatrine?.depenses||[]).reduce((sum,cat)=>{
    return sum + (cat.items||[]).reduce((s,it)=>s + it.qty*it.price, 0);
  }, 0);
}

function getDevisTotal(){
  const d=APP.devisPerLatrine||{};
  const depenses=getDepensesTotal();
  const marge1=(d.prixLatrine||0)-depenses;
  const marge2=marge1-getMarge1Base();
  return depenses+marge1+marge2;
}

function getMarge1Base(){
  const d=APP.devisPerLatrine||{};
  if(d.marge1Base===null||d.marge1Base===undefined){
    const depenses=getDepensesTotal();
    d.marge1Base=(d.prixLatrine||0)-depenses;
  }
  return d.marge1Base;
}

function updateDevisPrice(catIdx,itemIdx,val){
  const price=parseFloat(val)||0;
  if(APP.devisPerLatrine?.depenses?.[catIdx]?.items?.[itemIdx]){
    APP.devisPerLatrine.depenses[catIdx].items[itemIdx].price=price;
    saveData(APP);
    renderDevis();
    renderFinanceSummary();
  }
}

function renderDevis(){
  const el=document.getElementById('devis-content');
  const label=document.getElementById('devis-cost-label');
  if(!el)return;
  const d=APP.devisPerLatrine||{};
  const depenses=d.depenses||[];
  if(!depenses.length){
    el.innerHTML='<p style="color:var(--text-muted);font-size:.8rem;padding:.5rem 0">Aucun devis défini.</p>';
    if(label)label.textContent='';
    return;
  }
  const totalDepenses=getDepensesTotal();
  const prixLatrine=d.prixLatrine||0;
  const marge1=prixLatrine-totalDepenses;
  const marge2=marge1-getMarge1Base();
  const total=totalDepenses+marge1+marge2;
  if(label)label.textContent='Prix de vente : '+formatCurrency(prixLatrine)+' / latrine';
  const icons={'Fondation':'🏗️','WC':'🚽','Plomberie':'🔧','Superstructure':'🧱','Charpente & Toiture':'🏠','Double Fosses':'🕳️','Transport':'🚚','Main d\'œuvre':'👷'};

  // Accordéon classique : en-tête DÉPENSES + catégories (toutes fermées par défaut)
  let html='<div class="devis-accordion">';
  html+='<div class="devis-section-header"><span>💸 DÉPENSES (matériaux + main d\'œuvre)</span><span class="devis-section-total">'+formatCurrency(totalDepenses)+'</span></div>';

  // Chaque catégorie = accordéon, aucun open
  depenses.forEach((cat,ci)=>{
    const icon=icons[cat.category]||'📋';
    const catTotal=(cat.items||[]).reduce((s,it)=>s + it.qty*it.price, 0);
    html+='<details class="devis-cat" style="margin-bottom:.3rem">'+
      '<summary class="devis-cat-header">'+
        '<span class="devis-cat-title">'+icon+' '+escapeHtml(cat.category)+'</span>'+
      '</summary>';
    html+='<table class="devis-item-table"><thead><tr>'+
      '<th class="th-name">Désignation</th>'+
      '<th class="th-unit">Unité</th>'+
      '<th class="th-qty">Qté</th>'+
      '<th class="th-price">P.U. (FCFA)</th>'+
      '<th class="th-total">Montant</th></tr></thead><tbody>';
    (cat.items||[]).forEach((it,ii)=>{
      const lineTotal=it.qty*it.price;
      html+='<tr>'+
        '<td class="td-name">'+escapeHtml(it.name)+'</td>'+
        '<td class="td-unit">'+escapeHtml(it.unit||'u')+'</td>'+
        '<td class="td-qty">'+formatNumber(it.qty)+'</td>'+
        '<td class="td-price"><input type="number" value="'+it.price+'" min="0" step="100" '+
          'onchange="updateDevisPrice('+ci+','+ii+',this.value)" '+
          'title="Modifiable" class="devis-price-input"></td>'+
        '<td class="td-total">'+formatCurrency(lineTotal)+'</td></tr>';
    });
    html+='</tbody></table>';
    html+='<div class="devis-cat-subtotal">Sous-total : <strong>'+formatCurrency(catTotal)+'</strong></div></details>';
  });

  // Résumé
  const signe=marge2>=0?'+':'';
  const marge1Class=marge1>=0?'green':'red';
  const marge2Class=marge2>=0?'green':'red';
  html+='<div class="devis-summary">'+
    '<div class="devis-summary-row"><span>🏷️ PRIX DE VENTE</span><span class="blue">'+formatCurrency(prixLatrine)+'</span></div>'+
    '<div class="devis-summary-row"><span>💰 MARGE 1 <span class="muted">(325k − dépenses)</span></span><span class="'+marge1Class+'">'+formatCurrency(marge1)+'</span></div>'+
    '<div class="devis-summary-row"><span>📊 MARGE 2 <span class="muted">(Δ Marge 1)</span></span><span class="'+marge2Class+'">'+signe+formatCurrency(marge2)+'</span></div>'+
    '<div class="devis-summary-row devis-summary-total"><span>🎯 TOTAL LATRINE</span><span class="green">'+formatCurrency(total)+'</span></div>'+
  '</div></div>';
  el.innerHTML=html;
}

function generateExpensesFromDevis(){
  const d=APP.devisPerLatrine||{};
  const depenses=d.depenses||[];
  if(!depenses.length){showToast('Aucune dépense à générer.');return}
  if(!confirm('Générer les écritures de dépenses à partir du devis ?'))return;
  const entries=APP.finances.entries||[];
  const existing=entries.filter(e=>e._fromDevis);
  if(existing.length){
    if(!confirm(existing.length+' écritures existent déjà. Les recréer ? Les anciennes seront supprimées.'))return;
    APP.finances.entries=entries.filter(e=>!e._fromDevis);
  }
  const today=new Date().toISOString().slice(0,10);
  depenses.forEach(cat=>{
    const catTotal=(cat.items||[]).reduce((s,it)=>s + it.qty*it.price, 0);
    if(catTotal<=0)return;
    APP.finances.entries.push({
      id:genId(),
      type:'expense',
      category:cat.category,
      amount:catTotal,
      description:'Devis : '+cat.category+' (1 latrine)',
      date:today,
      siteName:'',
      notes:'Généré depuis le devis',
      _fromDevis:true
    });
  });
  APP.devisPerLatrine.marge1Base=(APP.devisPerLatrine.prixLatrine||0)-getDepensesTotal();
  saveData(APP);
  renderAll();
  showToast('Dépenses générées depuis le devis !');
}

function editBudget(){
  const current=APP.finances.budget||0;
  const input=prompt('Modifier le budget total (FCFA) :',current);
  if(input===null)return;
  const val=parseFloat(input.replace(/\s/g,'').replace(/[^0-9.]/g,''));
  if(isNaN(val)||val<0){showToast('Montant invalide.');return}
  APP.finances.budget=val;
  saveData(APP);
  renderFinanceSummary();
  showToast('Budget mis à jour : '+formatCurrency(val));
}

function getCoutRevientTotal(){
  const depensesUnitaire=getDepensesTotal();
  const totalLatrines=APP.project?.totalLatrines||1;
  return depensesUnitaire*totalLatrines;
}

function editTotalLatrines(){
  const current=APP.project?.totalLatrines||0;
  const input=prompt('Nombre total de latrines :',current);
  if(input===null)return;
  const val=parseInt(input.replace(/\s/g,''),10);
  if(isNaN(val)||val<1){showToast('Nombre invalide.');return}
  APP.project.totalLatrines=val;
  APP.project.monthlyTarget=Math.ceil(val/APP.project.months);
  saveData(APP);
  renderFinanceSummary();
  showToast('Total mis à jour : '+val+' latrines');
}

function renderFinanceSummary(){
  const el=document.getElementById('finance-summary');
  if(!el)return;
  const {totalIncome,totalExpense,balance}=getFinanceTotals();
  const totalLatrines=APP.project?.totalLatrines||0;
  const prixLatrine=APP.devisPerLatrine?.prixLatrine||0;
  const budgetTotalProjet=totalLatrines*prixLatrine;
  const partners=APP.partners||[];
  const partenairesCount=partners.length;
  const totalFinanced=partners.reduce((s,p)=>s+(p.totalAmount||0),0);
  const totalAvance=partners.reduce((s,p)=>s+(p.advanceReceived||0),0);
  el.innerHTML=
    '<div class="finance-card gradient-blue"><div class="card-bg"></div><div class="finance-card-label">Budget total projet</div><div class="finance-card-value">'+formatCurrency(budgetTotalProjet)+'</div></div>'+
    '<div class="finance-card gradient-purple"><div class="card-bg"></div><div class="finance-card-label">Partenaires</div><div class="finance-card-value" style="font-size:.9rem">'+partenairesCount+' partenaire(s)<br><span style="font-size:.75rem;color:var(--text-muted)">'+formatCurrency(totalFinanced)+' financé</span></div></div>'+
    '<div class="finance-card gradient-partner"><div class="card-bg"></div><div class="finance-card-label">Avance reçue</div><div class="finance-card-value">'+formatCurrency(totalAvance)+'</div></div>'+
    '<div class="finance-card gradient-green" style="cursor:pointer" onclick="openTransactionModal(null,\'income\')" title="Ajouter un revenu"><div class="card-bg"></div><div class="finance-card-label">Revenus</div><div class="finance-card-value">'+formatCurrency(totalIncome)+'</div></div>'+
    '<div class="finance-card gradient-red" style="cursor:pointer" onclick="openTransactionModal(null,\'expense\')" title="Ajouter une dépense"><div class="card-bg"></div><div class="finance-card-label">Dépenses</div><div class="finance-card-value">'+formatCurrency(totalExpense)+'</div></div>'+
    '<div class="finance-card" style="background:var(--bg-card);border:1px solid var(--border-light)"><div class="finance-card-label">Solde</div><div class="finance-card-value neutral">'+formatCurrency(balance)+'</div></div>'+
     '<div class="finance-card gradient-teal" style="cursor:pointer" onclick="editTotalLatrines()" title="Cliquer pour modifier"><div class="card-bg"></div><div class="finance-card-label">Latrines ✏️</div><div class="finance-card-value">'+totalLatrines+'</div></div>';
}

function renderFinanceCategories(){
  const el=document.getElementById('finance-categories');
  if(!el)return;
  const entries=APP.finances.entries||[];
  if(!entries.length){
    el.innerHTML='<p style="color:var(--text-muted);font-size:.8rem;text-align:center;padding:1rem">Aucune transaction. Ajoutez une transaction pour voir la répartition.</p>';
    return;
  }
  const cats={};
  entries.forEach(e=>{
    if(!cats[e.category])cats[e.category]={income:0,expense:0};
    cats[e.category][e.type]+=parseFloat(e.amount||0);
  });
  const maxVal=Math.max(...Object.values(cats).map(c=>Math.max(c.income,c.expense)),1);
  let html='<div class="finance-cat-grid">';
  Object.entries(cats).forEach(([cat,vals])=>{
    const pct=(Math.max(vals.income,vals.expense)/maxVal)*100;
    const label=vals.income>0&&vals.expense>0?'R '+formatCurrency(vals.income)+' / D '+formatCurrency(vals.expense):
                vals.income>0?'Revenu : '+formatCurrency(vals.income):
                'Dépense : '+formatCurrency(vals.expense);
    const barColor=vals.income>vals.expense?'var(--green)':'var(--red)';
    html+='<div class="finance-cat-card"><h4>'+escapeHtml(cat)+'</h4>'+
      '<div class="cat-amount '+(vals.income>vals.expense?'income':'expense')+'">'+label+'</div>'+
      '<div class="finance-cat-bar"><div class="finance-cat-bar-fill" style="width:'+pct+'%;background:'+barColor+'"></div></div></div>';
  });
  html+='</div>';
  el.innerHTML=html;
}

function renderFinanceList(){
  const el=document.getElementById('finance-list');
  if(!el)return;
  const entries=APP.finances.entries||[];
  const search=(document.getElementById('finance-search')?.value||'').toLowerCase();
  let filtered=entries;
  if(FINANCE_FILTER!=='all')filtered=filtered.filter(e=>e.type===FINANCE_FILTER);
  if(search)filtered=filtered.filter(e=>(e.description||'').toLowerCase().includes(search)||(e.category||'').toLowerCase().includes(search));
  const sorted=filtered.slice().sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));

  if(!sorted.length){
    el.innerHTML='<p style="color:var(--text-muted);font-size:.8rem;text-align:center;padding:2rem">Aucune transaction trouvée.</p>';
    return;
  }
  el.innerHTML=sorted.map(t=>{
    const isIncome=t.type==='income';
    return '<div class="finance-item">'+
      '<div class="finance-item-icon '+(isIncome?'income':'expense')+'">'+(isIncome?'💰':'💸')+'</div>'+
      '<div class="finance-item-info">'+
        '<div class="finance-item-desc">'+escapeHtml(t.description||'')+'</div>'+
        '<div class="finance-item-meta">'+escapeHtml(t.category)+' · '+formatDate(t.date)+(t.siteName?' · '+escapeHtml(t.siteName):'')+'</div>'+
      '</div>'+
      '<div class="finance-item-amount '+(isIncome?'income':'expense')+'">'+(isIncome?'+':'−')+formatCurrency(t.amount)+'</div>'+
      '<div class="finance-item-actions">'+
		'<button class="btn-sm btn-secondary" onclick="editTransaction(\''+escapeAttr(t.id)+'\')" title="Modifier">✎</button>'+
        '<button class="btn-sm btn-danger" onclick="deleteTransaction(\''+escapeAttr(t.id)+'\')" title="Supprimer">✕</button>'+
      '</div></div>';
  }).join('');
}






// ── Partenaires (Financement) ──
function renderPartners(){
  const el=document.getElementById('partners-list');
  if(!el)return;
  const partners=APP.partners||[];

  const totalFinanced=partners.reduce((s,p)=>s+(p.latrineCount||0)*(p.pricePerLatrine||0),0);
  const totalAdvance=partners.reduce((s,p)=>s+(p.advanceReceived||0),0);
  const totalBalance=totalFinanced-totalAdvance;

  let html='<div class="partner-summary">'+
    '<span class="partner-summary-item">💰 Total financé : <strong>'+formatCurrency(totalFinanced)+'</strong></span>'+
    '<span class="partner-summary-item">📤 Avances reçues : <strong>'+formatCurrency(totalAdvance)+'</strong></span>'+
    '<span class="partner-summary-item">📋 Solde à recevoir : <strong>'+formatCurrency(totalBalance)+'</strong></span>'+
    '</div>';

  if(!partners.length){
    el.innerHTML=html+'<div class="partner-empty">🤝 Aucun partenaire.<br><span style="font-size:.7rem">Ajoutez un partenaire pour suivre son financement.</span></div>';
    return;
  }

  partners.forEach((p,i)=>{
    const total=(p.latrineCount||0)*(p.pricePerLatrine||0);
    const advancePct=(p.advancePercent||0)/100;
    const advanceDue=Math.round(total*advancePct);
    const advanceReceived=p.advanceReceived||0;
    const balance=total-advanceReceived;
    const pct=total>0?Math.round((advanceReceived/total)*100):0;

    let badgeClass='pending', badgeText='En attente';
    if(advanceReceived>=total){badgeClass='done';badgeText='Soldé ✓'}
    else if(advanceReceived>=advanceDue){badgeClass='ok';badgeText='Avance OK'}

    const siteLinks=(p.siteIds||[]).map(sid=>{
      const s=APP.sites.find(x=>x.id===sid);
      return s?escapeHtml(s.name):'';
    }).filter(Boolean).join(', ');

    html+='<div class="partner-card">'+
      '<div class="partner-header">'+
        '<div><div class="partner-name" onclick="inlineEditPartner(\''+escapeAttr(p.id)+'\',\'name\',this)">'+escapeHtml(p.name)+'</div>'+
        (p.contact?'<div class="partner-contact" onclick="inlineEditPartner(\''+escapeAttr(p.id)+'\',\'contact\',this)">'+escapeHtml(p.contact)+'</div>':'')+'</div>'+
        '<span class="partner-badge '+badgeClass+'">'+badgeText+'</span>'+
      '</div>'+
      '<div class="partner-details">'+
        '<span>📦 <span class="ie-field" onclick="inlineEditPartner(\''+escapeAttr(p.id)+'\',\'latrineCount\',this)"><strong>'+p.latrineCount+'</strong></span> latrine(s)</span>'+
        '<span>💰 <strong>'+formatCurrency(total)+'</strong></span>'+
        '<span>📤 Avance due : <strong>'+formatCurrency(advanceDue)+'</strong></span>'+
        '<span>✅ Reçu : <span class="ie-field" onclick="inlineEditPartner(\''+escapeAttr(p.id)+'\',\'advanceReceived\',this)"><strong>'+formatCurrency(advanceReceived)+'</strong></span></span>'+
        '<span>📋 Solde : <strong>'+formatCurrency(balance)+'</strong></span>'+
      '</div>'+
      '<div class="partner-progress">'+
        '<div class="partner-progress-bar"><div class="partner-progress-fill" style="width:'+pct+'%"></div></div>'+
        '<div class="partner-progress-label">'+pct+'% du financement reçu</div>'+
      '</div>'+
      (siteLinks?'<div class="partner-sites-list">📍 Sites : '+siteLinks+'</div>':'')+
      (p.payments&&p.payments.length?'<div class="partner-payments">'+p.payments.map(pay=>'<span class="partner-pay-item">📤 <strong>'+formatCurrency(pay.amount)+'</strong> <span class="partner-pay-date">'+formatDate(pay.date)+'</span></span>').join('')+'</div>':'')+
      '<div class="partner-actions">'+
        '<button class="act-add" onclick="recordPartnerPayment(\''+escapeAttr(p.id)+'\')" title="Enregistrer un paiement">📤</button>'+
        '<button class="act-del" onclick="deletePartner(\''+escapeAttr(p.id)+'\')" title="Supprimer">✕</button>'+
      '</div>'+
    '</div>';
  });

  el.innerHTML=html;
}

function inlineEditPartner(id,field,el){
  const p=APP.partners.find(x=>x.id===id);
  if(!p)return;
  const current=String(p[field]!==undefined?p[field]:'');
  const isNum=['latrineCount','advanceReceived'].includes(field);
  const input=document.createElement('input');
  input.type='text';
  input.value=current;
  input.className='ie-input';
  input.style.width=Math.max(current.length*9,60)+'px';
  el.innerHTML='';
  el.appendChild(input);
  input.focus();
  input.select();
  const save=()=>{
    let val=input.value.trim();
    if(isNum){
      val=parseFloat(val)||0;
      if(val<0)val=0;
    }else if(!val){
      showToast('Valeur invalide.','warning');
      renderPartners();
      return;
    }
    p[field]=val;
    if(field==='latrineCount'||field==='advanceReceived'){
      p.totalAmount=(p.latrineCount||0)*(p.pricePerLatrine||0);
      if(field==='advanceReceived'){
        const oldAmt=parseFloat(current)||0;
        const diff=val-oldAmt;
        if(diff!==0)addPartnerIncomeTransaction(p.name,diff,p.id);
      }
    }
    saveData(APP);
    renderPartners();
    renderFinances();
    renderMargins();
  };
  input.onblur=save;
  input.onkeydown=(e)=>{if(e.key==='Enter'){e.preventDefault();input.blur()}else if(e.key==='Escape'){renderPartners()}};
}







// ── Analyse des marges ──
function getWeeklyTarget(){
  const prix=APP.devisPerLatrine?.prixLatrine||0;
  return Math.round(3*prix*0.5);
}

function getMarginData(){
  const partners=APP.partners||[];
  const revenue=partners.reduce((s,p)=>s+(p.advanceReceived||0),0);
  const entries=APP.finances.entries||[];
  const expenses=entries.filter(e=>e.type==='expense').reduce((s,e)=>s+parseFloat(e.amount||0),0);
  const margin=revenue-expenses;
  const marginPct=revenue>0?(margin/revenue)*100:0;
  const weeklyTarget=getWeeklyTarget();
  const weeksSinceStart=Math.max(1,Math.ceil((Date.now()-new Date(APP.project.startDate+'T00:00:00').getTime())/(7*86400000)));
  const expectedRevenue=weeklyTarget*weeksSinceStart;
  const revenueGap=expectedRevenue-revenue;
  return{revenue,expenses,margin,marginPct,weeklyTarget,expectedRevenue,revenueGap,weeksSinceStart};
}

function getWeeklyMarginData(){
  const entries=APP.finances.entries||[];
  const partners=APP.partners||[];

  // Collect all payments with dates
  const payments=[];
  partners.forEach(p=>(p.payments||[]).forEach(pay=>{
    payments.push({amount:pay.amount,date:pay.date,week:getWeekNumber(pay.date)});
  }));

  // Collect expenses with dates
  const expenses=entries.filter(e=>e.type==='expense').map(e=>({
    amount:parseFloat(e.amount||0),
    date:e.date,
    week:getWeekNumber(e.date)
  }));

  // Build week map
  const weekMap={};
  payments.forEach(pay=>{
    if(!weekMap[pay.week])weekMap[pay.week]={week:pay.week,revenue:0,expenses:0};
    weekMap[pay.week].revenue+=pay.amount;
  });
  expenses.forEach(exp=>{
    if(!weekMap[exp.week])weekMap[exp.week]={week:exp.week,revenue:0,expenses:0};
    weekMap[exp.week].expenses+=exp.amount;
  });

  return Object.values(weekMap).sort((a,b)=>a.week-b.week);
}

function getWeekNumber(dateStr){
  if(!dateStr)return 0;
  const d=new Date(dateStr+'T00:00:00');
  if(isNaN(d.getTime()))return 0;
  d.setHours(0,0,0,0);
  d.setDate(d.getDate()+3-(d.getDay()+6)%7);
  const yearStart=new Date(d.getFullYear(),0,1);
  return Math.ceil(((d-yearStart)/86400000+yearStart.getDay()+1)/7);
}

function renderMargins(){
  const el=document.getElementById('marges-content');
  if(!el)return;
  const data=getMarginData();
  const weekly=getWeeklyMarginData();

  let html='';

  // Summary cards
  html+='<div class="marges-summary">'+
    '<div class="marges-item"><div class="m-val positive">'+formatCurrency(data.revenue)+'</div><div class="m-label">💰 Revenu total</div></div>'+
    '<div class="marges-item"><div class="m-val'+(data.expenses>data.revenue?' negative':'')+'">'+formatCurrency(data.expenses)+'</div><div class="m-label">📦 Dépenses totales</div></div>'+
    '<div class="marges-item highlight"><div class="m-val '+(data.margin>=0?'positive':'negative')+'">'+formatCurrency(data.margin)+'</div><div class="m-label">📈 Marge nette</div></div>'+
    '<div class="marges-item highlight"><div class="m-val '+(data.marginPct>=0?'positive':'negative')+'">'+data.marginPct.toFixed(1)+'%</div><div class="m-label">📊 Marge (%)</div></div>'+
    '<div class="marges-item"><div class="m-val '+(data.revenueGap>0?'negative':'positive')+'">'+formatCurrency(Math.abs(data.revenueGap))+'</div><div class="m-label">'+(data.revenueGap>0?'⚠️ Écart recettes attendues':'✅ Avance recettes')+'</div></div>'+
  '</div>';

  // Bottom stats row
  html+='<div style="display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:.6rem;font-size:.72rem;color:var(--text-muted);align-items:center">'+
    '<span>📅 Semaine '+(data.weeksSinceStart)+' du projet</span>'+
    '<span>🎯 Revenu attendu : <strong style="color:var(--text-body)">'+formatCurrency(data.expectedRevenue)+'</strong></span>'+
    '</div>';

  // Chart
  html+='<div class="marges-chart-wrap"><canvas id="marges-chart"></canvas></div>';

  // Weekly table
  if(weekly.length>0){
    html+='<div class="marges-weekly"><table><thead><tr>'+
      '<th>Semaine</th><th class="num">Revenu</th><th class="num">Dépenses</th><th class="num">Marge</th><th class="num">%</th>'+
      '</tr></thead><tbody>';
    weekly.forEach(w=>{
      const wMargin=w.revenue-w.expenses;
      const wPct=w.revenue>0?(wMargin/w.revenue)*100:0;
      const wTarget=data.weeklyTarget;
      const pctOfTarget=wTarget>0?Math.round((w.revenue/wTarget)*100):0;
      html+='<tr>'+
        '<td>Sem. '+w.week+'</td>'+
        '<td class="num">'+formatCurrency(w.revenue)+'</td>'+
        '<td class="num">'+formatCurrency(w.expenses)+'</td>'+
        '<td class="num '+(wMargin>=0?'green':'red')+'">'+formatCurrency(wMargin)+'</td>'+
        '<td class="num '+(wPct>=0?'green':'red')+'">'+wPct.toFixed(1)+'%</td>'+
        '</tr>';
    });
    html+='</tbody></table></div>';
  }else{
    html+='<div class="marges-empty">📊 Aucune donnée hebdomadaire. Enregistrez des paiements partenaires et des dépenses pour voir l\'évolution.</div>';
  }

  el.innerHTML=html;

  // Render chart after DOM update
  requestAnimationFrame(()=>renderMarginChart(weekly,data.weeklyTarget,data.marginPct));
}


// ─ Security: escape HTML ──


// ── Theme ──
function toggleTheme(){
  const html=document.documentElement;
  const current=html.getAttribute('data-theme');
  const next=current==='dark'?'light':'dark';
  if(next==='dark')html.setAttribute('data-theme','dark');
  else html.removeAttribute('data-theme');
  localStorage.setItem('vision_noble_theme',next);
  document.getElementById('theme-toggle').textContent=next==='dark'?'🌞':'🌓';
}
function loadTheme(){
  const saved=localStorage.getItem('vision_noble_theme');
  if(saved==='dark'){
    document.documentElement.setAttribute('data-theme','dark');
    const el=document.getElementById('theme-toggle');
    if(el)el.textContent='🌞';
  }
}

// ── Notifications ──
let notifOpen=false;
function checkNotifications(){
  const dot=document.getElementById('notif-dot');
  if(!dot)return;
  const entries=APP.logistics||[];
  const now=new Date();
  const alerts=[];
  entries.forEach(e=>{
    if(e.statut==='annonce'){
      const depart=new Date(e.dateDepart+'T00:00:00');
      const diff=Math.round((now-depart)/(24*60*60*1000));
      if(diff>1)alerts.push({type:'retard',icon:'⚠️',text:'Expédition '+escapeHtml(e.fournisseur)+' en retard de '+diff+' jours (TPE non confirmé)',id:e.id});
    }
    if(e.statut==='tpe_confirme'){
      const tpe=new Date(e.dateReceptionTpe+'T00:00:00');
      const diff=Math.round((now-tpe)/(24*60*60*1000));
      if(diff>1)alerts.push({type:'retard-reception',icon:'⏰',text:'Livraison '+escapeHtml(e.fournisseur)+' en attente de réception finale depuis '+diff+' jours',id:e.id});
    }
  });
  // Check budget alerts
  const finances=APP.finances||{budget:0,entries:[]};
  if(finances.budget>0){
    const totalExpense=finances.entries.filter(e=>e.type==='expense').reduce((s,e)=>s+parseFloat(e.amount||0),0);
    if(totalExpense>finances.budget*0.9)alerts.push({type:'budget',icon:'💰',text:'Budget presque épuisé ('+Math.round((totalExpense/finances.budget)*100)+'% utilisé)'});
  }
  window.__visionAlerts=alerts;
  if(alerts.length>0){
    dot.classList.add('show');
    dot.textContent='';
  }else{
    dot.classList.remove('show');
  }
}
function toggleNotifications(){
  const panel=document.getElementById('notif-panel');
  if(!panel)return;
  if(panel.style.display!='none'){panel.style.display='none';notifOpen=false;return}
  const alerts=window.__visionAlerts||[];
  panel.style.display='block';
  notifOpen=true;
  if(!alerts.length){
    panel.innerHTML='<div class="notif-panel-header">Notifications</div><div class="notif-empty">✅ Aucune alerte</div>';
    return;
  }
  panel.innerHTML='<div class="notif-panel-header">Alertes ('+alerts.length+')</div><div class="notif-panel-list">'+
    alerts.map(a=>'<div class="notif-item" onclick="switchTab(\'logistics\',document.querySelector(\'[data-tab=logistics]\'));document.getElementById(\'notif-panel\').style.display=\'none\'">'+
      '<span class="notif-item-icon">'+a.icon+'</span>'+
      '<span class="notif-item-text">'+a.text+'</span>'+
    '</div>').join('')+'</div>';
}
// Close notif panel on click outside
document.addEventListener('click',function(e){
  const btn=document.getElementById('notif-btn');
  const panel=document.getElementById('notif-panel');
  if(panel&&panel.style.display!='none'&&btn&&!btn.contains(e.target)){panel.style.display='none';notifOpen=false}
});

// ── Global Search ──
function handleGlobalSearch(val){
  const results=document.getElementById('search-results');
  if(!results)return;
  const q=val.trim().toLowerCase();
  if(!q){results.style.display='none';return}
  const hits=[];
  // Sites → Chantiers > Sites
  (APP.sites||[]).forEach(s=>{
    if(s.name.toLowerCase().includes(q)||(s.address||'').toLowerCase().includes(q))
      hits.push({icon:'📍',text:s.name,meta:s.address||s.latrines.length+' latrines',action:'switchTab(\'chantiers\',document.querySelector(\'[data-tab=chantiers]\'))'});
    (s.latrines||[]).forEach(l=>{
      if((l.number||'').toLowerCase().includes(q)||(l.notes||'').toLowerCase().includes(q))
        hits.push({icon:'🚽',text:l.number+' — '+s.name,meta:l.status,tag:'latrine',siteId:s.id,latrineId:l.id});
    });
  });
  // Members
  (APP.members||[]).forEach(m=>{
    if(m.name.toLowerCase().includes(q)||(m.role||'').toLowerCase().includes(q)||(m.phone||'').includes(q))
      hits.push({icon:'👤',text:m.name,meta:m.role,action:'switchTab(\'team\',document.querySelector(\'[data-tab=team]\'))'});
  });
  // Reports → Chantiers > Journal
  (APP.reports||[]).forEach(r=>{
    if((r.siteName||'').toLowerCase().includes(q)||(r.notes||'').toLowerCase().includes(q)||(r.tasks||'').toLowerCase().includes(q)||(r.issues||'').toLowerCase().includes(q))
      hits.push({icon:'📋',text:'Journal — '+r.siteName,meta:formatDate(r.date),action:'switchTab(\'reports\',document.querySelector(\'[data-tab=reports]\'))'});
  });
  // Logistics → Appro > Logistique
  (APP.logistics||[]).forEach(e=>{
    if(e.fournisseur.toLowerCase().includes(q)||e.materiel.toLowerCase().includes(q))
      hits.push({icon:'🚚',text:e.fournisseur+' — '+e.materiel,meta:e.quantite+' '+e.unite,action:'switchTab(\'logistics\',document.querySelector(\'[data-tab=logistics]\'))'});
  });
  // Finances
  (APP.finances?.entries||[]).forEach(t=>{
    if((t.description||'').toLowerCase().includes(q)||(t.category||'').toLowerCase().includes(q))
      hits.push({icon:t.type==='income'?'💰':'💸',text:t.description,meta:formatCurrency(t.amount),action:'switchTab(\'finances\',document.querySelector(\'[data-tab=finances]\'))'});
  });
  // Partners
  (APP.partners||[]).forEach(p=>{
    if(p.name.toLowerCase().includes(q))
      hits.push({icon:'🤝',text:p.name,meta:p.latrineCount+' latrines',action:'switchTab(\'finances\',document.querySelector(\'[data-tab=finances]\'))'});
  });
  if(!hits.length){
    results.innerHTML='<div class="search-no-result">Aucun résultat pour « '+escapeHtml(q)+' »</div>';
    results.style.display='block';
    return;
  }
  results.innerHTML=hits.slice(0,10).map(h=>
    '<div class="search-result-item" onclick="'+(h.action||'editLatrine(\''+escapeAttr(h.siteId)+'\',\''+escapeAttr(h.latrineId)+'\')')+'">'+
      '<span class="search-result-icon">'+h.icon+'</span>'+
      '<span class="search-result-text">'+escapeHtml(h.text)+'<br><span class="search-result-meta">'+escapeHtml(h.meta||'')+'</span></span>'+
    '</div>'
  ).join('');
  results.style.display='block';
}
function closeGlobalSearch(){
  const el=document.getElementById('search-results');
  if(el)el.style.display='none';
}

// ── Seed Demo Data ──
function seedDemoData(){
  APP.sites=[];
  APP.members=[];
  APP.reports=[];
  APP.finances={budget:0,entries:[]};
  APP.logistics=[];
  APP.partners=[];
  APP.devisPerLatrine={prixLatrine:0,marge1Base:null,materials:[]};
  saveData(APP);
  console.log('✅ Données initialisées — prêt à démarrer');
}

// ── UX Features ──

function debounce(fn,delay){
  let timer;
  return function(...args){
    clearTimeout(timer);
    timer=setTimeout(()=>fn.apply(this,args),delay);
  };
}

function updateSaveIndicator(msg){
  const el=document.getElementById('save-status');
  if(!el)return;
  const time=new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
  el.textContent='✅ Sauvegardé à '+time;
  el.className='save-status saved';
  clearTimeout(el._timeout);
  el._timeout=setTimeout(()=>{el.textContent='Sauvegarde locale';el.className='save-status'},4000);
}

function updateOnlineStatus(){
  const banner=document.getElementById('offline-banner');
  if(!banner)return;
  banner.style.display=navigator.onLine?'none':'block';
}

function exportCSV(){
  const lines=[];
  const meta=getActiveProjMeta();
  lines.push('"Vision Noble - Export CSV"');
  lines.push('"Projet: '+escapeAttr(meta?meta.name:'')+'"');
  lines.push('"Date: '+new Date().toISOString().slice(0,10)+'"');
  lines.push('');
  lines.push('--- Sites ---');
  lines.push('"Site","Adresse","Latrines","Terminees","Responsable"');
  (APP.sites||[]).forEach(s=>{
    const latrines=s.latrines||[];
    const done=latrines.filter(l=>l.status==='termine').length;
    const manager=APP.members.find(m=>m.id===s.managerId);
    lines.push('"'+escapeAttr(s.name)+'","'+escapeAttr(s.address||'')+'","'+latrines.length+'","'+done+'","'+escapeAttr(manager?manager.name:'')+'"');
  });
  lines.push('');
  lines.push('--- Equipe ---');
  lines.push('"Nom","Role","Telephone"');
  (APP.members||[]).forEach(m=>{
    lines.push('"'+escapeAttr(m.name)+'","'+escapeAttr(m.role)+'","'+escapeAttr(m.phone||'')+'"');
  });
  lines.push('');
  lines.push('--- Finances ---');
  lines.push('"Date","Type","Categorie","Montant","Description"');
  (APP.finances.entries||[]).forEach(t=>{
    lines.push('"'+t.date+'","'+(t.type==='income'?'Revenu':'Depense')+'","'+escapeAttr(t.category)+'","'+t.amount+'","'+escapeAttr(t.description||'')+'"');
  });
  const csv=lines.join('\n');
  const blob=new Blob(['﻿'+csv],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download=(meta?meta.name.replace(/[^a-zA-Z0-9]/g,'_'):'vision_noble')+'_'+new Date().toISOString().slice(0,10)+'.csv';
  a.click();
  URL.revokeObjectURL(url);
  showToast('CSV exporté !');
}

document.addEventListener('keydown',function(e){
  if(!(e.ctrlKey||e.metaKey))return;
  const tag=document.activeElement&&document.activeElement.tagName;
  if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT')return;
  switch(e.key){
    case 'n':case 'N':e.preventDefault();openSiteModal();break;
    case 's':case 'S':e.preventDefault();saveData(APP);showToast('Données sauvegardées.');break;
    case 'e':case 'E':e.preventDefault();exportData();break;
    case 'f':case 'F':e.preventDefault();const el=document.getElementById('global-search');if(el){el.focus();el.select()}break;
  }
});

function updateLoadingBar(pct){
  const fill=document.getElementById('loading-bar-fill');
  const bar=document.getElementById('app-loading-bar');
  if(!fill||!bar)return;
  bar.style.display='block';
  bar.style.opacity='1';
  fill.style.width=Math.min(100,Math.max(0,pct))+'%';
}

function hideLoadingBar(){
  const bar=document.getElementById('app-loading-bar');
  if(bar){bar.style.opacity='0';setTimeout(()=>bar.style.display='none',300)}
}

function showOnboarding(){
  if(localStorage.getItem('vn_onboarding_done'))return;
  const slides=[
    {icon:'🏗️',title:'Bienvenue sur Vision Noble',desc:'Application de gestion de chantiers de construction de latrines. Suivez vos projets, sites, équipes et finances en un seul endroit.'},
    {icon:'📍',title:'Ajoutez vos sites',desc:'Créez des sites de construction, assignez des chefs de projet, et suivez chaque latrine individuellement avec son statut.'},
    {icon:'📋',title:'Journal de chantier',desc:'Enregistrez les rapports quotidiens : météo, main-d\'œuvre, matériaux, tâches effectuées et incidents. Exportez en PDF.'},
    {icon:'💰',title:'Finances & partenaires',desc:'Suivez votre budget, les dépenses et revenus, le financement des partenaires, et analysez vos marges en temps réel.'}
  ];
  let current=0;
  const overlay=document.createElement('div');
  overlay.className='onboarding-overlay';
  overlay.innerHTML='<div class="onboarding-modal"><div class="onboarding-slide" id="onboarding-slide">'+
    '<div class="onboarding-icon" id="onboarding-icon">'+slides[0].icon+'</div>'+
    '<h2 id="onboarding-title">'+slides[0].title+'</h2>'+
    '<p id="onboarding-desc">'+slides[0].desc+'</p></div>'+
    '<div class="onboarding-dots" id="onboarding-dots">'+slides.map((_,i)=>'<span class="onboarding-dot'+(i===0?' active':'')+'" data-index="'+i+'"></span>').join('')+'</div>'+
    '<div class="onboarding-footer">'+
    '<button class="onboarding-skip" id="onboarding-skip">Passer</button>'+
    '<button class="onboarding-next" id="onboarding-next">Suivant</button></div></div>';
  document.body.appendChild(overlay);
  function showSlide(idx){
    current=idx;
    const s=slides[idx];
    document.getElementById('onboarding-icon').textContent=s.icon;
    document.getElementById('onboarding-title').textContent=s.title;
    document.getElementById('onboarding-desc').textContent=s.desc;
    document.querySelectorAll('.onboarding-dot').forEach((d,i)=>d.classList.toggle('active',i===idx));
    document.getElementById('onboarding-next').textContent=idx===slides.length-1?'Démarrer':'Suivant';
  }
  document.getElementById('onboarding-next').addEventListener('click',function(){
    if(current<slides.length-1){showSlide(current+1)}
    else{dismiss()}
  });
  document.getElementById('onboarding-skip').addEventListener('click',dismiss);
  document.querySelectorAll('.onboarding-dot').forEach(d=>{
    d.addEventListener('click',function(){showSlide(parseInt(this.getAttribute('data-index')))});
  });
  function dismiss(){
    localStorage.setItem('vn_onboarding_done','1');
    overlay.style.opacity='0';
    overlay.style.transition='opacity .3s';
    setTimeout(()=>overlay.remove(),300);
  }
}

// ── Init ──
function init(){
  if(!getCurrentProjId()||!getProjectList().find(p=>p.id===getCurrentProjId())){
    createDefaultProject();
  }
  APP=getData();
  // Ensure structures exist for older data
  if(!APP.finances)APP.finances={budget:0,entries:[]};
  if(!APP.finances.entries)APP.finances.entries=[];
  if(!APP.logistics)APP.logistics=[];
  if(!APP.partners)APP.partners=[];
  if(!APP.reports)APP.reports=[];
  if(!APP.materialsPerLatrine)APP.materialsPerLatrine=getInitialData().materialsPerLatrine;
  if(!APP.devisPerLatrine||Array.isArray(APP.devisPerLatrine))APP.devisPerLatrine=getInitialData().devisPerLatrine;
  updateHeaderDate();
  updateProjectHeader();
  setInterval(updateHeaderDate,60000);
  const ps=document.getElementById('planning-start');
  if(ps&&APP.project&&APP.project.startDate)ps.value=APP.project.startDate;
  loadTheme();
  updateOnlineStatus();
  window.addEventListener('online',updateOnlineStatus);
  window.addEventListener('offline',updateOnlineStatus);
  showOnboarding();
  updateLoadingBar(50);
  renderAll();
  updateLoadingBar(75);
  checkNotifications();
  setInterval(checkNotifications,30000);
  updateLoadingBar(100);
  hideLoadingBar();
  if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(()=>{})}
}

document.addEventListener('DOMContentLoaded',init);

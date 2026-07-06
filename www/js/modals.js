/* =============================================
   VISION NOBLE - MODALS
   ============================================= */
'use strict';

function addLatrineToSite(siteId){
  const site=APP.sites.find(s=>s.id===siteId);
  if(!site)return;
  document.getElementById('latrine-site-id').value=siteId;
  document.getElementById('latrine-site-id').removeAttribute('data-latrine-id');
  document.getElementById('latrine-site-name').value=site.name;
  document.getElementById('latrine-number').value='LAT-'+String(getAllLatrines().length+1).padStart(3,'0');
  document.getElementById('latrine-status').value='planifie';
  document.getElementById('latrine-end-date').value='';
  document.getElementById('latrine-notes').value='';
  openModal('modal-latrine');
}

function annulerExpedition(id){
  if(!id){
    id=document.getElementById('logistics-id').value;
    if(!id)return;
  }
  if(!confirm('Annuler cette expédition ?'))return;
  const e=(APP.logistics||[]).find(x=>x.id===id);
  if(!e)return;
  e.statut='annule';
  saveData(APP);
  closeModal('modal-logistics');
  renderAll();
  showToast('Expédition annulée.');
}

function calcPartnerTotals(){
  const latrines=parseInt(document.getElementById('partner-latrines').value)||0;
  const price=parseFloat(document.getElementById('partner-price').value)||0;
  const pct=parseFloat(document.getElementById('partner-advance-pct').value)||0;
  const advanceReceived=parseFloat(document.getElementById('partner-advance-received').value)||0;
  const total=latrines*price;
  const advance=Math.round(total*(pct/100));
  const bal=total-advanceReceived;
  document.getElementById('partner-total-display').textContent=formatCurrency(total);
  document.getElementById('partner-advance-display').textContent=formatCurrency(advance);
  document.getElementById('partner-received-display').textContent=formatCurrency(advanceReceived);
  document.getElementById('partner-balance-display').textContent=formatCurrency(bal);
}

function confirmerReception(id){
  if(!id){
    id=document.getElementById('logistics-id').value;
    if(!id)return;
  }
  const e=(APP.logistics||[]).find(x=>x.id===id);
  if(!e)return;

  const dateFinale=document.getElementById('logistics-date-finale').value||new Date().toISOString().slice(0,10);
  const quantiteRecue=parseInt(document.getElementById('logistics-quantite-recue').value)||e.quantite;
  const photoInput=document.getElementById('logistics-photo');
  let photo=e.photo||'';

  if(photoInput&&photoInput.files&&photoInput.files[0]){
    const file=photoInput.files[0];
    if(file.size>524288){showToast('Photo trop volumineuse (max 512 Ko).','error');return}
    const reader=new FileReader();
    reader.onload=function(ev){
      e.statut='reception';
      e.dateReceptionFinale=dateFinale;
      e.quantiteRecue=quantiteRecue;
      e.photo=ev.target.result;
      saveData(APP);
      closeModal('modal-logistics');
      renderAll();
      showToast('✅ Réception finale validée avec photo.');
    };
    reader.readAsDataURL(file);
    return;
  }

  e.statut='reception';
  e.dateReceptionFinale=dateFinale;
  e.quantiteRecue=quantiteRecue;
  if(!e.photo&&photo)e.photo=photo;
  saveData(APP);
  closeModal('modal-logistics');
  renderAll();
  showToast('✅ Réception finale validée.');
}

function confirmerTPE(id){
  if(!id){
    id=document.getElementById('logistics-id').value;
    if(!id)return;
  }
  const e=(APP.logistics||[]).find(x=>x.id===id);
  if(!e)return;
  e.statut='tpe_confirme';
  e.dateReceptionTpe=new Date().toISOString().slice(0,10);
  saveData(APP);
  closeModal('modal-logistics');
  renderAll();
  showToast('✅ TPE a confirmé la réception.');
}

function deleteMember(memberId){
  if(!confirm('Supprimer ce membre ?'))return;
  APP.members=APP.members.filter(m=>m.id!==memberId);
  saveData(APP);
  renderAll();
  showToast('Membre supprimé.');
}

function deletePartner(id){
  const p=(APP.partners||[]).find(x=>x.id===id);
  if(!p)return;
  if(!confirm('Supprimer le partenaire « '+p.name+' » ?'))return;
  // Retirer la transaction revenu liée
  removePartnerIncomeTransactions(id);
  APP.partners=APP.partners.filter(x=>x.id!==id);
  saveData(APP);
  renderPartners();
  renderFinances();
  renderMargins();
  showToast('Partenaire supprimé.');
}

function deleteReport(reportId){
  if(!confirm('Supprimer cette entrée du journal de chantier ?'))return;
  APP.reports=APP.reports.filter(r=>r.id!==reportId);
  saveData(APP);
  renderAll();
  showToast('Entrée supprimée.');
}

function deleteSite(siteId){
  if(!confirm('Supprimer ce site et toutes ses latrines ?'))return;
  APP.sites=APP.sites.filter(s=>s.id!==siteId);
  saveData(APP);
  renderAll();
  showToast('Site supprimé.');
}

function deleteTransaction(txId){
  if(!confirm('Supprimer cette transaction ?'))return;
  if(!APP.finances||!APP.finances.entries)return;
  APP.finances.entries=APP.finances.entries.filter(e=>e.id!==txId);
  saveData(APP);
  renderAll();
  showToast('Transaction supprimée.');
}

function editLatrine(siteId,latrineId){
  const site=APP.sites.find(s=>s.id===siteId);
  if(!site)return;
  const latrine=site.latrines.find(l=>l.id===latrineId);
  if(!latrine)return;
  document.getElementById('latrine-site-id').value=siteId;
  document.getElementById('latrine-site-id').setAttribute('data-latrine-id',latrineId);
  document.getElementById('latrine-site-name').value=site.name;
  document.getElementById('latrine-number').value=latrine.number||'';
  document.getElementById('latrine-status').value=latrine.status;
  document.getElementById('latrine-end-date').value=latrine.endDate||'';
  document.getElementById('latrine-notes').value=latrine.notes||'';
  openModal('modal-latrine');
}

function editMember(memberId){openMemberModal(memberId)}

function editPartner(pid){openPartnerModal(pid)}

function editSite(siteId){openSiteModal(siteId)}

function editTransaction(txId){openTransactionModal(txId)}

function filterSites(){
  SITE_SEARCH_TERM=(document.getElementById('site-search').value||'').trim().toLowerCase();
  renderSites();
}

function handleImportFile(input){
  const file=input.files[0];
  if(!file)return;
  if(file.size>5242880){showToast('Fichier trop volumineux (max 5 Mo).','error');input.value='';return}
  document.getElementById('import-file-name').textContent='Fichier sélectionné : '+file.name;
  const reader=new FileReader();
  reader.onload=function(e){
    try{
      const raw=e.target.result;
      if(raw.length>5242880){showToast('Fichier trop volumineux.','error');importFileData=null;return}
      const parsed=JSON.parse(raw);
      if(!parsed||typeof parsed!=='object'||!parsed.project||typeof parsed.project.name!=='string'){
        showToast('Fichier JSON invalide.','error');importFileData=null;document.getElementById('import-file-name').textContent='';return;
      }
      importFileData=parsed;
      if(importFileData.project){
        document.getElementById('proj-name').value=importFileData.project.name||'';
        document.getElementById('proj-total').value=importFileData.project.totalLatrines||0;
        document.getElementById('proj-months').value=importFileData.project.months||0;
      }
    }catch{showToast('Fichier JSON invalide.');importFileData=null;document.getElementById('import-file-name').textContent=''}
  };
  reader.readAsText(file);
}

function openLogisticsModal(id){
  const title=document.getElementById('logistics-modal-title');
  const siteSelect=document.getElementById('logistics-site');
  siteSelect.innerHTML='<option value="">— Choisir —</option>'+
    APP.sites.map(s=>'<option value="'+escapeAttr(s.id)+'">'+escapeHtml(s.name)+'</option>').join('');

  document.getElementById('logistics-reception-section').style.display='none';
  document.getElementById('logistics-btn-tpe').style.display='none';
  document.getElementById('logistics-btn-reception').style.display='none';
  document.getElementById('logistics-btn-annuler').style.display='none';

  if(id){
    const e=(APP.logistics||[]).find(x=>x.id===id);
    if(!e)return;
    title.textContent='🚚 Détails expédition';
    document.getElementById('logistics-id').value=e.id;
    document.getElementById('logistics-fournisseur').value=e.fournisseur;
    document.getElementById('logistics-site').value=e.siteId;
    document.getElementById('logistics-materiel').value=e.materiel;
    document.getElementById('logistics-quantite').value=e.quantite;
    document.getElementById('logistics-unite').value=e.unite||'';
    document.getElementById('logistics-date-depart').value=e.dateDepart;
    document.getElementById('logistics-notes').value=e.notes||'';
    document.getElementById('logistics-date-reception-tpe').value=e.dateReceptionTpe||'';
    document.getElementById('logistics-date-finale').value=e.dateReceptionFinale||'';
    document.getElementById('logistics-quantite-recue').value=e.quantiteRecue||'';
    document.getElementById('logistics-btn-save').style.display='none';

    if(e.statut==='annonce'){
      document.getElementById('logistics-btn-tpe').style.display='inline-block';
      document.getElementById('logistics-btn-annuler').style.display='inline-block';
      document.getElementById('logistics-timeline').innerHTML=logistiqueTimeline(e.statut,e.dateDepart);
    }else if(e.statut==='tpe_confirme'){
      document.getElementById('logistics-reception-section').style.display='block';
      document.getElementById('logistics-btn-reception').style.display='inline-block';
      document.getElementById('logistics-btn-annuler').style.display='inline-block';
      document.getElementById('logistics-timeline').innerHTML=logistiqueTimeline(e.statut,e.dateDepart,e.dateReceptionTpe);
    }else if(e.statut==='reception'){
      document.getElementById('logistics-reception-section').style.display='block';
      document.getElementById('logistics-btn-save').style.display='none';
      document.getElementById('logistics-timeline').innerHTML=logistiqueTimeline(e.statut,e.dateDepart,e.dateReceptionTpe,e.dateReceptionFinale);
    }else if(e.statut==='annule'){
      document.getElementById('logistics-timeline').innerHTML=logistiqueTimeline(e.statut,e.dateDepart);
    }

    // Show photo if exists
    if(e.photo){
      document.getElementById('logistics-photo-preview').innerHTML='<img src="'+escapeAttr(e.photo)+'" style="max-width:200px;max-height:200px;border-radius:6px;border:1px solid var(--border)">';
    }
  }else{
    title.textContent='🚚 Nouvelle expédition';
    document.getElementById('logistics-id').value='';
    document.getElementById('logistics-fournisseur').value='';
    document.getElementById('logistics-site').value='';
    document.getElementById('logistics-materiel').value='';
    document.getElementById('logistics-quantite').value=1;
    document.getElementById('logistics-unite').value='';
    document.getElementById('logistics-date-depart').value=new Date().toISOString().slice(0,10);
    document.getElementById('logistics-notes').value='';
    document.getElementById('logistics-date-reception-tpe').value='';
    document.getElementById('logistics-date-finale').value='';
    document.getElementById('logistics-quantite-recue').value='';
    document.getElementById('logistics-btn-save').style.display='inline-block';
    document.getElementById('logistics-photo-preview').innerHTML='';
    document.getElementById('logistics-timeline').innerHTML='';
  }
  openModal('modal-logistics');
}

function openMemberModal(memberId){
  const title=document.getElementById('member-modal-title');
  if(memberId){
    const m=APP.members.find(x=>x.id===memberId);
    if(!m)return;
    title.textContent='Modifier le membre';
    document.getElementById('member-id').value=m.id;
    document.getElementById('member-name').value=m.name;
    document.getElementById('member-role').value=m.role;
    document.getElementById('member-phone').value=m.phone||'';
    document.getElementById('member-notes').value=m.notes||'';
  }else{
    title.textContent='Nouveau membre';
    document.getElementById('member-id').value='';
    document.getElementById('member-name').value='';
    document.getElementById('member-role').value='Manœuvre';
    document.getElementById('member-phone').value='';
    document.getElementById('member-notes').value='';
  }
  openModal('modal-member');
}

function openPartnerModal(id){
  const title=document.getElementById('partner-modal-title');
  const siteSelect=document.getElementById('partner-sites');
  siteSelect.innerHTML=APP.sites.map(s=>'<option value="'+escapeAttr(s.id)+'">'+escapeHtml(s.name)+'</option>').join('');

  document.getElementById('partner-id').value=id||'';
  document.getElementById('partner-name').value='';
  document.getElementById('partner-contact').value='';
  document.getElementById('partner-latrines').value=1;
  document.getElementById('partner-price').value='';
  document.getElementById('partner-advance-pct').value=50;
  document.getElementById('partner-advance-received').value=0;
  document.getElementById('partner-notes').value='';
  Array.from(siteSelect.options).forEach(o=>o.selected=false);

  if(id){
    const p=(APP.partners||[]).find(x=>x.id===id);
    if(p){
      title.textContent='✎ Modifier '+p.name;
      document.getElementById('partner-name').value=p.name;
      document.getElementById('partner-contact').value=p.contact||'';
      document.getElementById('partner-latrines').value=p.latrineCount;
      document.getElementById('partner-price').value=p.pricePerLatrine;
      document.getElementById('partner-advance-pct').value=p.advancePercent;
      document.getElementById('partner-advance-received').value=p.advanceReceived||0;
      document.getElementById('partner-notes').value=p.notes||'';
      (p.siteIds||[]).forEach(sid=>{
        const opt=siteSelect.querySelector('option[value="'+escapeAttr(sid)+'"]');
        if(opt)opt.selected=true;
      });
    }
  }else{
    title.textContent='🤝 Nouveau partenaire';
  }
  calcPartnerTotals();
  openModal('modal-partner');
}

function openProjectModal(){
  document.getElementById('project-modal-title').textContent='Nouveau projet';
  document.getElementById('proj-save-btn').textContent='Créer le projet';
  document.getElementById('project-edit-id').value='';
  document.getElementById('proj-name').value='';
  document.getElementById('proj-total').value=1;
  document.getElementById('proj-months').value=1;
  document.getElementById('proj-owner').value='';
  document.getElementById('import-file-name').textContent='';
  const fi=document.getElementById('proj-import-file');
  if(fi)fi.value='';
  importFileData=null;
  openModal('modal-project');
}

function openReportModal(){
  document.getElementById('report-date').value=new Date().toISOString().slice(0,10);
  document.getElementById('report-weather').value='ensoleille';
  document.getElementById('report-completed').value=0;
  document.getElementById('report-inprogress').value=0;
  document.getElementById('report-wf-masons').value=0;
  document.getElementById('report-wf-carpenters').value=0;
  document.getElementById('report-wf-plumbers').value=0;
  document.getElementById('report-wf-laborers').value=0;
  document.getElementById('report-wf-other').value=0;
  document.getElementById('report-materials-delivered').value='';
  document.getElementById('report-materials').value='';
  document.getElementById('report-tasks').value='';
  document.getElementById('report-issues').value='';
  document.getElementById('report-inspections').value='';
  document.getElementById('report-notes').value='';
  const ts=document.getElementById('report-team');
  if(ts)Array.from(ts.options).forEach(o=>o.selected=false);
  openModal('modal-report');
}

function openSiteModal(siteId){
  const title=document.getElementById('site-modal-title');
  if(siteId){
    const site=APP.sites.find(s=>s.id===siteId);
    if(!site)return;
    title.textContent='Modifier le site';
    document.getElementById('site-id').value=site.id;
    document.getElementById('site-name').value=site.name;
    document.getElementById('site-count').value=site.latrines.length||1;
    document.getElementById('site-manager').value=site.managerId||'';
    document.getElementById('site-address').value=site.address||'';
    document.getElementById('site-notes').value=site.notes||'';
  }else{
    title.textContent='Nouveau site';
    document.getElementById('site-id').value='';
    document.getElementById('site-name').value='';
    document.getElementById('site-count').value=1;
    document.getElementById('site-manager').value='';
    document.getElementById('site-address').value='';
    document.getElementById('site-notes').value='';
  }
  const managerSelect=document.getElementById('site-manager');
  managerSelect.innerHTML='<option value="">— Non assigné —</option>'+
    APP.members.map(m=>'<option value="'+escapeAttr(m.id)+'">'+escapeHtml(m.name)+' ('+escapeHtml(m.role)+')</option>').join('');
  openModal('modal-site');
}

function openTransactionModal(txId,presetType){
  document.getElementById('tx-modal-title').textContent=txId?'Modifier la transaction':'Nouvelle transaction';
  document.getElementById('tx-id').value=txId||'';
  document.getElementById('tx-date').value=new Date().toISOString().slice(0,10);
  document.getElementById('tx-type').value=presetType||'income';
  document.getElementById('tx-category').value='';
  document.getElementById('tx-amount').value='';
  document.getElementById('tx-desc').value='';
  document.getElementById('tx-site').value='';
  document.getElementById('tx-notes').value='';

  if(txId){
    const tx=(APP.finances.entries||[]).find(e=>e.id===txId);
    if(tx){
      document.getElementById('tx-type').value=tx.type;
      document.getElementById('tx-category').value=tx.category;
      document.getElementById('tx-amount').value=tx.amount;
      document.getElementById('tx-desc').value=tx.description;
      document.getElementById('tx-date').value=tx.date;
      document.getElementById('tx-site').value=tx.siteName||'';
      document.getElementById('tx-notes').value=tx.notes||'';
    }
  }
  openModal('modal-transaction');
}

function recordPartnerPayment(id){
  const p=(APP.partners||[]).find(x=>x.id===id);
  if(!p)return;
  const total=p.latrineCount*p.pricePerLatrine;
  const advanceReceived=p.advanceReceived||0;
  const remaining=total-advanceReceived;
  if(remaining<=0){showToast('Ce partenaire a déjà tout payé.','warning');return}

  document.getElementById('payment-partner-id').value=id;
  document.getElementById('payment-total').textContent=total.toLocaleString('fr-FR')+' FCFA';
  document.getElementById('payment-received').textContent=advanceReceived.toLocaleString('fr-FR')+' FCFA';
  document.getElementById('payment-remaining').textContent=remaining.toLocaleString('fr-FR')+' FCFA';
  document.getElementById('payment-amount').value='';
  document.getElementById('payment-amount').max=remaining;
  document.getElementById('payment-amount').placeholder='Max: '+remaining.toLocaleString('fr-FR');
  document.getElementById('payment-date').value=new Date().toISOString().split('T')[0];
  document.getElementById('partner-payment-title').textContent='💰 Paiement — '+p.name;
  openModal('modal-partner-payment');
}

function confirmPartnerPayment(){
  const id=document.getElementById('payment-partner-id').value;
  const p=(APP.partners||[]).find(x=>x.id===id);
  if(!p)return;

  const amountStr=document.getElementById('payment-amount').value;
  const num=parseFloat(amountStr.replace(/\s/g,''));
  if(isNaN(num)||num<=0){showToast('Montant invalide.');return}

  const total=p.latrineCount*p.pricePerLatrine;
  const remaining=total-(p.advanceReceived||0);
  if(num>remaining){showToast('Le montant dépasse le reste à payer.');return}

  const dateInput=document.getElementById('payment-date').value;
  if(!dateInput||!/^\d{4}-\d{2}-\d{2}$/.test(dateInput)){showToast('Date invalide.');return}

  p.advanceReceived=(p.advanceReceived||0)+num;
  if(!p.payments)p.payments=[];
  p.payments.push({amount:num,date:dateInput});
  addPartnerIncomeTransaction(p.name,num,p.id);
  saveData(APP);
  closeModal('modal-partner-payment');
  renderPartners();
  renderFinances();
  renderMargins();
  showToast('Paiement de '+num.toLocaleString('fr-FR')+' FCFA enregistré.');
}

function saveLatrine(){
  const siteId=document.getElementById('latrine-site-id').value;
  const site=APP.sites.find(s=>s.id===siteId);
  if(!site)return;
  const number=document.getElementById('latrine-number').value.trim();
  const status=document.getElementById('latrine-status').value;
  const endDate=document.getElementById('latrine-end-date').value;
  const notes=document.getElementById('latrine-notes').value.trim();
  const existingLatrineId=document.getElementById('latrine-site-id').getAttribute('data-latrine-id');

  if(existingLatrineId){
    const latrine=site.latrines.find(l=>l.id===existingLatrineId);
    if(latrine){
      latrine.number=number;
      latrine.status=status;
      latrine.endDate=endDate;
      latrine.notes=notes;
    }
    document.getElementById('latrine-site-id').removeAttribute('data-latrine-id');
  }else{
    site.latrines.push({id:genId(),number:number,status:status,endDate:endDate,notes:notes});
  }
  saveData(APP);
  closeModal('modal-latrine');
  renderAll();
  showToast('Latrine enregistrée.');
}

function saveLogistics(){
  const fournisseur=sanitizeStr(document.getElementById('logistics-fournisseur').value,150);
  const siteId=sanitizeStr(document.getElementById('logistics-site').value,50);
  const materiel=sanitizeStr(document.getElementById('logistics-materiel').value,150);
  const quantite=sanitizeInt(document.getElementById('logistics-quantite').value,1,100000,0);
  const unite=sanitizeStr(document.getElementById('logistics-unite').value,30);
  const dateDepart=document.getElementById('logistics-date-depart').value;
  const notes=sanitizeStr(document.getElementById('logistics-notes').value,500);

  if(!fournisseur){showToast('Entrez le nom du fournisseur.');return}
  if(!siteId){showToast('Choisissez un site.');return}
  if(!materiel){showToast('Entrez le matériau.');return}
  if(!quantite||quantite<=0){showToast('Entrez une quantité valide.');return}
  if(!dateDepart){showToast('Choisissez la date de départ.');return}

  const siteName=APP.sites.find(s=>s.id===siteId)?.name||'';
  if(!APP.logistics)APP.logistics=[];
  APP.logistics.push({
    id:genId(),fournisseur,siteId,siteName,materiel,quantite,unite,
    dateDepart,notes,
    statut:'annonce',
    dateReceptionTpe:'',dateReceptionFinale:'',quantiteRecue:0,photo:'',
    createdAt:new Date().toISOString()
  });
  saveData(APP);
  closeModal('modal-logistics');
  renderAll();
  showToast('Expédition de '+escapeHtml(fournisseur)+' enregistrée.');
}

function saveMember(){
  const name=sanitizeStr(document.getElementById('member-name').value,100);
  if(!name){showToast('Entrez un nom.');return}
  const id=document.getElementById('member-id').value;
  const role=sanitizeStr(document.getElementById('member-role').value,50)||'Manœuvre';
  const phone=sanitizeStr(document.getElementById('member-phone').value,30);
  const notes=sanitizeStr(document.getElementById('member-notes').value,500);

  if(id){
    const m=APP.members.find(x=>x.id===id);
    if(m){m.name=name;m.role=role;m.phone=phone;m.notes=notes}
    showToast('Membre modifié.');
  }else{
    APP.members.push({id:genId(),name:name,role:role,phone:phone,notes:notes,createdAt:new Date().toISOString()});
    showToast(name+' ajouté à l\'équipe.');
  }
  saveData(APP);
  closeModal('modal-member');
  renderAll();
}

function addPartnerIncomeTransaction(partnerName,amount,partnerId){
  if(!amount||amount<=0)return;
  if(!APP.finances)APP.finances={budget:0,entries:[]};
  if(!APP.finances.entries)APP.finances.entries=[];
  // Éviter les doublons : si une transaction revenu existe déjà avec ce montant et ce partenaire, ne pas recréer
  const exists=APP.finances.entries.some(e=>
    e.type==='income'&&
    e.amount===amount&&
    e.description&&e.description.includes(partnerName)&&
    e.partnerId===partnerId
  );
  if(exists)return;
  APP.finances.entries.push({
    id:genId(),
    type:'income',
    category:'Financement partenaire',
    amount:amount,
    description:'Avance partenaire — '+partnerName,
    partnerId:partnerId,
    date:new Date().toISOString().slice(0,10),
    createdAt:new Date().toISOString()
  });
}

function removePartnerIncomeTransactions(partnerId){
  if(!APP.finances||!APP.finances.entries)return;
  APP.finances.entries=APP.finances.entries.filter(e=>e.partnerId!==partnerId);
}

function savePartner(){
  const name=sanitizeStr(document.getElementById('partner-name').value,150);
  if(!name){showToast('Entrez un nom de partenaire.');return}
  const id=document.getElementById('partner-id').value;
  const contact=sanitizeStr(document.getElementById('partner-contact').value,200);
  const latrineCount=sanitizeInt(document.getElementById('partner-latrines').value,1,10000,1);
  const pricePerLatrine=sanitizeNum(document.getElementById('partner-price').value,0,999999999,0);
  const advancePercent=sanitizeNum(document.getElementById('partner-advance-pct').value,0,100,0);
  const advanceReceived=sanitizeNum(document.getElementById('partner-advance-received').value,0,999999999,0);
  const notes=sanitizeStr(document.getElementById('partner-notes').value,1000);
  const siteSelect=document.getElementById('partner-sites');
  const siteIds=Array.from(siteSelect.selectedOptions).map(o=>sanitizeStr(o.value,50)).filter(Boolean);
  const total=latrineCount*pricePerLatrine;

  if(!APP.partners)APP.partners=[];

  const data={name,contact,latrineCount,pricePerLatrine,advancePercent,advanceReceived,notes,siteIds,totalAmount:total};

  if(id){
    const idx=APP.partners.findIndex(x=>x.id===id);
    if(idx>=0){
      // Retirer l'ancienne transaction revenu du partenaire
      removePartnerIncomeTransactions(id);
      APP.partners[idx]={...APP.partners[idx],...data};
      // Ajouter la nouvelle transaction revenu
      addPartnerIncomeTransaction(name,advanceReceived,id);
      showToast('Partenaire modifié.');
    }
  }else{
    const partnerId=genId();
    APP.partners.push({id:partnerId,...data,createdAt:new Date().toISOString()});
    // Ajouter automatiquement l'avance comme revenu
    addPartnerIncomeTransaction(name,advanceReceived,partnerId);
    showToast('Partenaire « '+name+' » ajouté.');
  }
  saveData(APP);
  closeModal('modal-partner');
  renderPartners();
  renderFinances();
  renderMargins();
}

function saveProject(){
  const name=sanitizeStr(document.getElementById('proj-name').value,100);
  if(!name){showToast('Entrez un nom de projet.');return}
  const total=sanitizeInt(document.getElementById('proj-total').value,1,50000,0);
  const months=sanitizeInt(document.getElementById('proj-months').value,1,120,1);
  const owner=sanitizeStr(document.getElementById('proj-owner').value,100);

  const id=genId();
  const list=getProjectList();
  list.push({id:id,name:name,owner:owner,totalLatrines:total,months:months,createdAt:new Date().toISOString()});
  saveProjectList(list);
  setCurrentProjId(id);

  if(importFileData&&importFileData.project){
    importFileData.project.name=name;
    importFileData.project.totalLatrines=total;
    importFileData.project.months=months;
    importFileData.project.monthlyTarget=Math.ceil(total/months);
    saveData(importFileData,id);
    APP=importFileData;
    importFileData=null;
  }else{
    saveData(getInitialData(),id);
    APP=getData(id);
  }

  closeModal('modal-project');
  updateProjectHeader();
  const ps=document.getElementById('planning-start');
  if(ps&&APP.project&&APP.project.startDate)ps.value=APP.project.startDate;
  renderAll();
  showToast('Projet « '+name+' » créé !');
}

function saveReport(){
  const date=document.getElementById('report-date').value;
  if(!date){showToast('Choisissez une date.');return}
  const siteId=document.getElementById('report-site').value;
  const site=APP.sites.find(s=>s.id===siteId);
  if(!site){showToast('Choisissez un site.');return}
  const weather=sanitizeStr(document.getElementById('report-weather').value,30)||'ensoleille';
  const completed=sanitizeInt(document.getElementById('report-completed').value,0,500,0);
  const inProgress=sanitizeInt(document.getElementById('report-inprogress').value,0,500,0);
  const wfMasons=sanitizeInt(document.getElementById('report-wf-masons').value,0,500,0);
  const wfCarpenters=sanitizeInt(document.getElementById('report-wf-carpenters').value,0,500,0);
  const wfPlumbers=sanitizeInt(document.getElementById('report-wf-plumbers').value,0,500,0);
  const wfLaborers=sanitizeInt(document.getElementById('report-wf-laborers').value,0,500,0);
  const wfOther=sanitizeInt(document.getElementById('report-wf-other').value,0,500,0);
  const materialsDelivered=sanitizeStr(document.getElementById('report-materials-delivered').value,500);
  const materials=sanitizeStr(document.getElementById('report-materials').value,500);
  const tasks=sanitizeStr(document.getElementById('report-tasks').value,1000);
  const issues=sanitizeStr(document.getElementById('report-issues').value,1000);
  const inspections=sanitizeStr(document.getElementById('report-inspections').value,500);
  const notes=sanitizeStr(document.getElementById('report-notes').value,2000);
  const teamSelect=document.getElementById('report-team');
  const teamNames=Array.from(teamSelect.selectedOptions).map(o=>sanitizeStr(o.textContent,100)).filter(Boolean);

  APP.reports.push({
    id:genId(),date:date,weather:weather,
    siteId:siteId,siteName:site.name,
    completed:completed,inProgress:inProgress,
    teamNames:teamNames,
    wfMasons:wfMasons,wfCarpenters:wfCarpenters,wfPlumbers:wfPlumbers,
    wfLaborers:wfLaborers,wfOther:wfOther,
    materialsDelivered:materialsDelivered,materials:materials,
    tasks:tasks,issues:issues,inspections:inspections,
    notes:notes,
    createdAt:new Date().toISOString()
  });
  saveData(APP);
  closeModal('modal-report');
  renderAll();
  showToast('Entrée du '+formatDate(date)+' enregistrée.');
}

function saveSite(){
  const name=sanitizeStr(document.getElementById('site-name').value,100);
  if(!name){showToast('Entrez un nom de site.');return}
  const id=document.getElementById('site-id').value;
  const count=sanitizeInt(document.getElementById('site-count').value,1,5000,1);
  const managerId=sanitizeStr(document.getElementById('site-manager').value,50);
  const address=sanitizeStr(document.getElementById('site-address').value,200);
  const notes=sanitizeStr(document.getElementById('site-notes').value,1000);

  if(id){
    const site=APP.sites.find(s=>s.id===id);
    if(site){
      const oldCount=site.latrines.length;
      site.name=name;
      site.managerId=managerId;
      site.address=address;
      site.notes=notes;
      if(count>oldCount){
        for(let i=oldCount;i<count;i++){
          site.latrines.push({id:genId(),number:'LAT-'+String(site.latrines.length+1).padStart(3,'0'),status:'planifie',notes:'',endDate:''});
        }
      }else if(count<oldCount){
        site.latrines=site.latrines.slice(0,count);
      }
    }
    showToast('Site modifié.');
  }else{
    const latrines=[];
    for(let i=0;i<count;i++){
      latrines.push({id:genId(),number:'LAT-'+String(getAllLatrines().length+i+1).padStart(3,'0'),status:'planifie',notes:'',endDate:''});
    }
    APP.sites.push({id:genId(),name:name,managerId:managerId,address:address,notes:notes,latrines:latrines,createdAt:new Date().toISOString()});
    showToast('Site « '+name+' » créé avec '+count+' latrine(s).');
  }
  saveData(APP);
  closeModal('modal-site');
  renderAll();
}

function saveTransaction(){
  const id=document.getElementById('tx-id').value;
  const type=document.getElementById('tx-type').value;
  if(type!=='income'&&type!=='expense'){showToast('Type invalide.');return}
  const category=sanitizeStr(document.getElementById('tx-category').value,100);
  const amount=sanitizeNum(document.getElementById('tx-amount').value,0,9999999999,0);
  const description=sanitizeStr(document.getElementById('tx-desc').value,200);
  const date=document.getElementById('tx-date').value;
  const siteName=sanitizeStr(document.getElementById('tx-site').value,100);
  const notes=sanitizeStr(document.getElementById('tx-notes').value,500);

  if(!amount||amount<=0){showToast('Entrez un montant valide.');return}
  if(!description){showToast('Entrez une description.');return}
  if(!date){showToast('Choisissez une date.');return}

  if(!APP.finances)APP.finances={budget:0,entries:[]};
  if(!APP.finances.entries)APP.finances.entries=[];

  const entry={
    id:id||genId(),
    type:type,
    category:category,
    amount:amount,
    description:description,
    date:date,
    siteName:siteName,
    notes:notes,
    createdAt:id?undefined:new Date().toISOString()
  };

  if(id){
    const idx=APP.finances.entries.findIndex(e=>e.id===id);
    if(idx>=0)APP.finances.entries[idx]=entry;
  }else{
    APP.finances.entries.push(entry);
  }

  saveData(APP);
  closeModal('modal-transaction');
  renderAll();
  showToast(id?'Transaction modifiée.':'Transaction enregistrée.');
}

function setFinanceFilter(filter,btn){
  FINANCE_FILTER=filter;
  document.querySelectorAll('#finance-filter button').forEach(b=>b.classList.remove('active'));
  if(btn)btn.classList.add('active');
  renderFinanceList();
}

function setReportSiteFilter(val){
  REPORT_SITE_FILTER=val;
  renderReports();
}

function setSiteFilter(filter,btn){
  SITE_STATUS_FILTER=filter;
  document.querySelectorAll('#site-filter-bar .filter-btn').forEach(b=>b.classList.remove('active'));
  if(btn)btn.classList.add('active');
  renderSites();
}

// ── Project modal ──
// ── Site filtering & search ──
let importFileData=null;
let SITE_STATUS_FILTER='all';
let SITE_SEARCH_TERM='';
let LOGISTICS_SITE_FILTER='all';
let REPORT_SITE_FILTER='all';
let FINANCE_FILTER='all';

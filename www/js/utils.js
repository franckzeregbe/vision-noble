/* =============================================
   VISION NOBLE - UTILITIES
   ============================================= */
'use strict';

function closeModal(id){const el=document.getElementById(id);if(el)el.style.display='none'}

function escapeAttr(text){
  if(!text)return'';
  return String(text).replace(/&/g,'&amp;').replace(/'/g,'&#39;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\//g,'&#x2F;').replace(/`/g,'&#96;');
}

function escapeHtml(text){
  if(text===null||text===undefined)return'';
  const div=document.createElement('div');
  div.textContent=String(text);
  return div.innerHTML;
}

function formatCurrency(n){
  if(n===null||n===undefined)n=0;
  return Number(n).toLocaleString('fr-FR',{minimumFractionDigits:0,maximumFractionDigits:0})+' FCFA';
}

function formatDate(d){if(!d)return'—';const date=new Date(d+'T00:00:00');return date.toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric'})}

function formatNumber(n){
  if(n===Math.floor(n))return n.toLocaleString('fr-FR');
  return n.toLocaleString('fr-FR',{maximumFractionDigits:2});
}

function getAllLatrines(){let all=[];APP.sites.forEach(s=>{(s.latrines||[]).forEach(l=>all.push(Object.assign({},l,{siteId:s.id,siteName:s.name})))});return all}

function getInitials(name){return name.split(' ').filter(Boolean).map(w=>w[0]).join('').toUpperCase().slice(0,2)}

function getSiteLatrines(siteId){return(APP.sites.find(s=>s.id===siteId)||{}).latrines||[]}

function getTotalCompleted(){return getAllLatrines().filter(l=>l.status==='termine').length}

function openModal(id){const el=document.getElementById(id);if(el)el.style.display='flex'}

function sanitizeInt(val,min,max,def){
  const n=parseInt(val,10);
  if(isNaN(n)||n<min||n>max)return def;
  return n;
}

function sanitizeNum(val,min,max,def){
  const n=parseFloat(val);
  if(isNaN(n)||n<min||n>max)return def;
  return n;
}

function sanitizeStr(val,maxLen){
  if(!val||typeof val!=='string')return '';
  return val.trim().slice(0,maxLen||500);
}

function showToast(msg,type){
  const existing=document.querySelector('.toast');
  if(existing)existing.remove();
  const t=document.createElement('div');
  t.className='toast'+(type?' toast-'+type:'');
  t.textContent=String(msg).slice(0,160);
  document.body.appendChild(t);
  requestAnimationFrame(()=>t.classList.add('show'));
  setTimeout(()=>{t.classList.remove('show');setTimeout(()=>t.remove(),400)},3000);
}

document.addEventListener('click',e=>{if(e.target.classList.contains('modal-overlay'))e.target.style.display='none'});

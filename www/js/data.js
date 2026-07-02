/* =============================================
   VISION NOBLE - DATA STORE
   ============================================= */
'use strict';

const PROJS_KEY='vision_noble_projects_list';
const CUR_KEY='vision_noble_current_proj';

function projKey(id){return 'vision_noble_data_'+id}

// ── Project list ──
function getProjectList(){try{const d=localStorage.getItem(PROJS_KEY);if(d){const p=JSON.parse(d);if(Array.isArray(p))return p}return[]}catch{return[]}}
function saveProjectList(list){if(!Array.isArray(list))return;localStorage.setItem(PROJS_KEY,JSON.stringify(list.slice(0,50)))}
function getCurrentProjId(){return localStorage.getItem(CUR_KEY)}
function setCurrentProjId(id){localStorage.setItem(CUR_KEY,id)}

function genId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}

function createDefaultProject(){
  const id=genId();
  saveProjectList([{id,name:'VISION NOBLE',owner:'',totalLatrines:102,months:7,createdAt:new Date().toISOString()}]);
  setCurrentProjId(id);
  saveData(getInitialData(),id);
  return id;
}

function getActiveProjMeta(){
  const list=getProjectList();
  const cur=getCurrentProjId();
  return list.find(p=>p.id===cur)||list[0]||null;
}

// ── Data store (per-project) ──
const LS_MAX_BYTES=4194304; // 4MB — localStorage soft limit
const LS_WARN_BYTES=3145728; // 3MB — warn before hitting limit

function getData(projId){
  const key=projKey(projId||getCurrentProjId());
  try{
    const raw=localStorage.getItem(key);
    if(raw){
      const parsed=JSON.parse(raw);
      if(parsed&&typeof parsed==='object'&&parsed.project&&parsed.project.name){
        return parsed;
      }
    }
  }catch(e){
    console.warn('getData: corrupted data for',key,e.message);
  }
  return getInitialData();
}
function saveData(data,projId){
  if(!data||typeof data!=='object'||!data.project){
    showToast('Erreur interne : données invalides','error');
    return;
  }
  try{
    data.lastModified=new Date().toISOString();
    const key=projKey(projId||getCurrentProjId());
    const json=JSON.stringify(data);
    if(json.length>LS_MAX_BYTES){
      showToast('Stockage plein ('+Math.round(json.length/1024)+' Ko). Supprimez des données.','error');
      return;
    }
    localStorage.setItem(key,json);
    if(json.length>LS_WARN_BYTES){
      showToast('Stockage à '+Math.round(json.length/1024)+' Ko / 4 Mo max','warning');
    }
    if(typeof updateSaveIndicator==='function'){
      updateSaveIndicator();
    }
  }catch(e){
    if(e.name==='QuotaExceededError'||e.code===22){
      showToast('Stockage local saturé. Supprimez d\'anciennes données.','error');
    }else{
      showToast('Erreur de sauvegarde : '+e.message,'error');
    }
  }
}
function deleteProjectData(id){localStorage.removeItem(projKey(id))}

function getInitialData(){
  const meta=getActiveProjMeta();
  const total=meta?meta.totalLatrines:102;
  const months=meta?meta.months:7;
  return{
    project:{
      name:meta?meta.name:'VISION NOBLE',
      startDate:"2026-07",
      totalLatrines:total,
      months:months,
      monthlyTarget:Math.ceil(total/months)
    },
    sites:[],
    members:[],
    reports:[],
    partners:[],
    finances:{budget:0,entries:[]},
    logistics:[],
    materialsPerLatrine:[
      // Fondation
      {name:'Sable (fondation)',unit:'brouette',qty:2,category:'Fondation'},
      {name:'Ciment (fondation)',unit:'sac',qty:1,category:'Fondation'},
      {name:'Parpaing 12 pleins (brique en ciment)',unit:'unité',qty:35,category:'Fondation'},
      {name:'Gravier (béton de propreté)',unit:'brouette',qty:1.5,category:'Fondation'},
      // Interface Satopan
      {name:'Ciment (interface satopan)',unit:'Kg',qty:10,category:'Interface Satopan'},
      {name:'Sable (interface satopan)',unit:'brouette',qty:1,category:'Interface Satopan'},
      {name:'Satopan',unit:'u',qty:1,category:'Interface Satopan'},
      {name:'Revêtement',unit:'u',qty:7,category:'Interface Satopan'},
      // Plomberie
      {name:'Coude 110 mm',unit:'unité',qty:1,category:'Plomberie'},
      {name:'Coude 75 mm',unit:'unité',qty:1,category:'Plomberie'},
      {name:'Tuyau 110mm (barre)',unit:'unité',qty:1,category:'Plomberie'},
      {name:'Ciment blanc',unit:'sac',qty:0.5,category:'Plomberie'},
      {name:'Té 75 mm',unit:'unité',qty:1,category:'Plomberie'},
      {name:'Tuyau 75 mm (barre)',unit:'unité',qty:1,category:'Plomberie'},
      {name:'Collier 75 mm',unit:'unité',qty:2,category:'Plomberie'},
      {name:'Colle tangit (tube)',unit:'unité',qty:1,category:'Plomberie'},
      // Superstructure
      {name:'Ciment (superstructure)',unit:'sac',qty:5,category:'Superstructure'},
      {name:'Sable (superstructure)',unit:'brouette',qty:22,category:'Superstructure'},
      {name:'Parpaing 12 creux (brique en ciment)',unit:'unité',qty:125,category:'Superstructure'},
      {name:'Claustras',unit:'unité',qty:2,category:'Superstructure'},
      // Porte (Porte métallique inchangée)
      {name:'Planche fond 12 épaisseur 4 - bois rouge',unit:'unité',qty:1,category:'Menuiserie'},
      {name:'Porte métallique',unit:'unité',qty:1,category:'Menuiserie'},
      // Charpente et Couverture
      {name:'Tôle ordinaire ondulée (feuille 2m*1m)',unit:'unité',qty:3,category:'Toiture'},
      {name:'Fil de fer d\'attache galva',unit:'rouleau',qty:1,category:'Toiture'},
      {name:'Chevrons 6*4 (4m)',unit:'unité',qty:3,category:'Toiture'},
      {name:'Pointes n°12',unit:'paquet',qty:1,category:'Toiture'},
      {name:'Pointe chapeau - galvanisé torsadé',unit:'paquet',qty:1,category:'Toiture'},
      {name:'Étanchéité par pastillage sur tôle et tirefonds',unit:'m²',qty:3.5,category:'Toiture'},
      // Double Fosses
      {name:'Ciment (double fosses)',unit:'sac',qty:3,category:'Maçonnerie'}
    ],
    devisPerLatrine:{
      depenses:[
        {category:'Fondation',items:[
          {name:'Sable',unit:'m³',qty:3,price:1000},
          {name:'Ciment',unit:'sacs',qty:1,price:6000},
          {name:'Parpaing 12 pleins (brique en ciment)',unit:'u',qty:30,price:350},
          {name:'Gravier (béton de propreté)',unit:'m³',qty:1,price:2500}
        ]},
        {category:'WC',items:[
          {name:'WC à Satopan',unit:'u',qty:1,price:25000}
        ]},
        {category:'Plomberie',items:[
          {name:'Coude 110 mm',unit:'u',qty:1,price:2000},
          {name:'Tuyau 110mm (barre)',unit:'u',qty:1,price:6500},
          {name:'Ciment blanc',unit:'sacs',qty:2,price:0},
          {name:'Té 75 mm',unit:'u',qty:1,price:1500},
          {name:'Tuyau 75 mm (barre)',unit:'u',qty:1,price:5000},
          {name:'Coude 75 mm',unit:'u',qty:1,price:2000},
          {name:'Colle tangite (tube)',unit:'u',qty:1,price:2000}
        ]},
        {category:'Superstructure',items:[
          {name:'Ciment',unit:'sacs',qty:5,price:6000},
          {name:'Sable',unit:'m³',qty:5,price:1000},
          {name:'Parpaing 12 creux (brique en ciment)',unit:'u',qty:120,price:300}
        ]},
        {category:'Charpente & Toiture',items:[
          {name:"Tôle ordinaire ondulée (feuille 2m*1m)",unit:'feuilles',qty:2,price:3000},
          {name:"Fil de fer d'attache galva (rouleau)",unit:'rouleau',qty:1,price:2000},
          {name:'Chevrons 6/8 (4m)',unit:'u',qty:3,price:2500},
          {name:'Produit de traitement du bois',unit:'bidon',qty:1,price:2500},
          {name:'Pointes (paquet)',unit:'paquet',qty:2,price:1000}
        ]},
        {category:'Double Fosses',items:[
          {name:'Buse en Béton non armé',unit:'u',qty:2,price:6000},
          {name:'Dalle de couverture',unit:'u',qty:2,price:7500},
          {name:'Ciment (paquet)',unit:'sacs',qty:0.5,price:6000},
          {name:'Sable seau',unit:'seau',qty:6,price:300},
          {name:'Gravier',unit:'seau',qty:4,price:500}
        ]},
        {category:'Transport',items:[
          {name:'Transport des matériaux',unit:'forfait',qty:1,price:2000}
        ]},
        {category:'Main d\'œuvre',items:[
          {name:'Maçon',unit:'jour',qty:1,price:25000},
          {name:'Plombier',unit:'jour',qty:1,price:5000},
          {name:'Menuisier',unit:'jour',qty:1,price:3500},
          {name:'Puisars',unit:'jour',qty:1,price:16000}
        ]}
      ],
      prixLatrine:325000,
      marge1Base:null
    }
  };
}

let APP=getData();

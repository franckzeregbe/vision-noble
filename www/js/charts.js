/* =============================================
   VISION NOBLE - CHARTS (Chart.js)
   ============================================= */
'use strict';

// ── Charts ──
let chartInstances={};
function destroyChart(key){
  if(chartInstances[key]){chartInstances[key].destroy();delete chartInstances[key]}
}
function themeColors(){
  const dark=document.documentElement.getAttribute('data-theme')==='dark';
  return{
    bg:dark?'#242833':'#EEF1F6',
    text:dark?'#E4E8F0':'#1E2A3A',
    body:dark?'#C8CCD6':'#3A4556',
    muted:dark?'#8A8FA0':'#6B7688',
    border:dark?'#2E3340':'#CDD3DE',
    grid:dark?'#2E3340':'#e8ecf2',
    canvasBg:'transparent'
  };
}
function renderCharts(){
  renderProgressChart();
  renderSiteChart();
  renderFinanceChart();
}
function renderProgressChart(){
  const canvas=document.getElementById('chart-progress');
  if(!canvas)return;
  destroyChart('progress');
  const completed=getTotalCompleted();
  const remaining=APP.project.totalLatrines-completed;
  const pct=APP.project.totalLatrines>0?Math.round((completed/APP.project.totalLatrines)*100):0;
  chartInstances['progress']=new Chart(canvas,{
    type:'doughnut',
    data:{
      labels:['Terminées ('+completed+')','Restantes ('+remaining+')'],
      datasets:[{
        data:[completed,remaining],
        backgroundColor:['#5ABF86','#BCC3D0'],
        borderWidth:0,
        hoverOffset:6
      }]
    },
      options:{
        responsive:true,maintainAspectRatio:false,
        cutout:'60%',
        plugins:{
          legend:{display:false},
          tooltip:{backgroundColor:themeColors().bg,titleColor:themeColors().text,bodyColor:themeColors().body,cornerRadius:8,padding:10,displayColors:true}
        },
        animation:{animateRotate:true,duration:800}
      }
    });
  // Center text
  const container=canvas.parentElement;
  let centerEl=container.querySelector('.chart-center-text');
  if(!centerEl){centerEl=document.createElement('div');centerEl.className='chart-center-text';centerEl.style.cssText='position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);text-align:center;pointer-events:none';container.appendChild(centerEl)}
  centerEl.innerHTML='<div style="font-size:1.4rem;font-weight:600;color:'+themeColors().text+'">'+pct+'%</div><div style="font-size:.65rem;color:'+themeColors().muted+'">terminé</div>';
}
function renderSiteChart(){
  const canvas=document.getElementById('chart-sites');
  if(!canvas)return;
  destroyChart('sites');
  const sites=APP.sites||[];
  if(!sites.length){
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    return;
  }
  const labels=sites.map(s=>s.name.length>12?s.name.slice(0,12)+'…':s.name);
  const data=sites.map(s=>{
    const latrines=s.latrines||[];
    return latrines.filter(l=>l.status==='termine').length;
  });
  const bgColors=sites.map((s,i)=>{
    const colors=['#5A8FC4','#5ABF86','#D4A055','#8B7DB8','#C45B5B','#6DA3D6','#6DCF96','#E0B66A','#A898D0','#D47A7A','#5A8FC4'];
    return colors[i%colors.length];
  });
  chartInstances['sites']=new Chart(canvas,{
    type:'bar',
    data:{
      labels:labels,
      datasets:[{
        label:'Latrines terminées',
        data:data,
        backgroundColor:bgColors.map(c=>c+'80'),
        borderColor:bgColors,
        borderWidth:1.5,
        borderRadius:4
      }]
    },
    options:{
      responsive:true,maintainAspectRatio:false,
      plugins:{
        legend:{display:false},
        tooltip:{backgroundColor:themeColors().bg,titleColor:themeColors().text,bodyColor:themeColors().body,cornerRadius:8,padding:8}
      },
      scales:{
        y:{beginAtZero:true,ticks:{stepSize:1,color:themeColors().muted,font:{size:10}},grid:{color:themeColors().grid}},
        x:{ticks:{color:themeColors().muted,font:{size:9}},grid:{display:false}}
      },
      animation:{duration:600}
    }
  });
}
function renderFinanceChart(){
  const canvas=document.getElementById('chart-finance');
  if(!canvas)return;
  destroyChart('finance');
  const entries=APP.finances?.entries||[];
  const cats={};
  entries.forEach(e=>{
    if(!cats[e.category])cats[e.category]={income:0,expense:0};
    cats[e.category][e.type]+=parseFloat(e.amount||0);
  });
  const labels=Object.keys(cats);
  const income=labels.map(l=>cats[l].income);
  const expense=labels.map(l=>cats[l].expense);
  if(!labels.length){
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    return;
  }
  chartInstances['finance']=new Chart(canvas,{
    type:'bar',
    data:{
      labels:labels.map(l=>l.length>10?l.slice(0,10)+'…':l),
      datasets:[
        {label:'Revenus',data:income,backgroundColor:'rgba(90,191,134,.7)',borderColor:'#5ABF86',borderWidth:1.5,borderRadius:3},
        {label:'Dépenses',data:expense,backgroundColor:'rgba(196,91,91,.7)',borderColor:'#C45B5B',borderWidth:1.5,borderRadius:3}
      ]
    },
    options:{
      responsive:true,maintainAspectRatio:false,
      plugins:{
        legend:{position:'top',labels:{boxWidth:10,padding:8,font:{size:10},color:themeColors().muted}},
        tooltip:{backgroundColor:themeColors().bg,titleColor:themeColors().text,bodyColor:themeColors().body,cornerRadius:8,padding:8,callbacks:{label:function(ctx){return ctx.dataset.label+': '+formatCurrency(ctx.raw)}}}
      },
      scales:{
        y:{beginAtZero:true,ticks:{color:themeColors().muted,font:{size:10},callback:function(v){return formatCurrency(v)}},grid:{color:themeColors().grid}},
        x:{ticks:{color:themeColors().muted,font:{size:9}},grid:{display:false}}
      },
      animation:{duration:600}
    }
  });
}

function renderMarginChart(weekly,target,marginPct){
  const canvas=document.getElementById('marges-chart');
  if(!canvas)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;

  // Destroy existing chart
  if(window.__margesChart){window.__margesChart.destroy();window.__margesChart=null}

  if(!weekly||weekly.length===0){
    canvas.style.display='none';
    return;
  }
  canvas.style.display='block';

  const labels=weekly.map(w=>'S'+w.week);
  const revData=weekly.map(w=>w.revenue);
  const expData=weekly.map(w=>w.expenses);
  const marginData=weekly.map(w=>w.revenue-w.expenses);

  window.__margesChart=new Chart(ctx,{
    type:'bar',
    data:{
      labels,
      datasets:[
        {
          label:'Revenu',
          data:revData,
          backgroundColor:'rgba(45,138,86,.5)',
          borderColor:'rgba(45,138,86,1)',
          borderWidth:1,
          borderRadius:3
        },
        {
          label:'Dépenses',
          data:expData,
          backgroundColor:'rgba(184,78,78,.5)',
          borderColor:'rgba(184,78,78,1)',
          borderWidth:1,
          borderRadius:3
        },
        {
          label:'Marge',
          data:marginData,
          type:'line',
          borderColor:'rgba(90,143,196,1)',
          backgroundColor:'rgba(90,143,196,.1)',
          pointBackgroundColor:'rgba(90,143,196,1)',
          pointRadius:4,
          borderWidth:2,
          fill:false,
          tension:.3
        }
      ]
    },
    options:{
      responsive:true,
      maintainAspectRatio:false,
      plugins:{
        legend:{
          display:true,
          position:'top',
          labels:{boxWidth:12,boxHeight:12,padding:10,font:{size:10}}
        },
        tooltip:{
          callbacks:{
            label:function(ctx){
              return ctx.dataset.label+': '+parseInt(ctx.raw).toLocaleString('fr-FR')+' FCFA';
            }
          }
        }
      },
      scales:{
        x:{grid:{display:false},ticks:{font:{size:9}}},
        y:{grid:{color:'rgba(0,0,0,.06)'},ticks:{callback:v=>v>=1000?(v/1000).toFixed(0)+'k':v,font:{size:9}}}
      }
    }
  });
}

(function(){
"use strict";

const DAY_MS = 86400000;

var CATS={
  streaming:{e:"\uD83C\uDFAC",l:"Streaming"},
  software:{e:"\uD83D\uDCBB",l:"Software"},
  news:{e:"\uD83D\uDCF0",l:"News"},
  fitness:{e:"\uD83D\uDCAA",l:"Fitness"},
  gaming:{e:"\uD83C\uDFAE",l:"Gaming"},
  utilities:{e:"\uD83D\uDD27",l:"Utilities"},
  other:{e:"\uD83D\uDCE6",l:"Other"}
};

function rndDate(days){
  var d=new Date();
  d.setDate(d.getDate()+days);
  return d.toISOString().split("T")[0];
}

var SEED=[
  {id:"s1",name:"Netflix",cost:15.49,interval:"monthly",renewalDate:rndDate(2),category:"streaming",notes:"Standard plan - shared with Sarah",createdAt:Date.now()-DAY_MS*30},
  {id:"s2",name:"Spotify Premium",cost:9.99,interval:"monthly",renewalDate:rndDate(18),category:"streaming",notes:"",createdAt:Date.now()-DAY_MS*60},
  {id:"s3",name:"Adobe Creative Cloud",cost:54.99,interval:"monthly",renewalDate:rndDate(5),category:"software",notes:"Photography plan - Lightroom + Photoshop",createdAt:Date.now()-DAY_MS*90},
  {id:"s4",name:"NYT All Access",cost:17,interval:"monthly",renewalDate:rndDate(1),category:"news",notes:"",createdAt:Date.now()-DAY_MS*45},
  {id:"s5",name:"PlayStation Plus",cost:59.99,interval:"yearly",renewalDate:rndDate(12),category:"gaming",notes:"Essential tier",createdAt:Date.now()-DAY_MS*120},
  {id:"s6",name:"Gym Membership",cost:35,interval:"monthly",renewalDate:rndDate(8),category:"fitness",notes:"Opening Line Fitness",createdAt:Date.now()-DAY_MS*200},
  {id:"s7",name:"iCloud 200GB",cost:2.99,interval:"monthly",renewalDate:rndDate(22),category:"utilities",notes:"Family shared",createdAt:Date.now()-DAY_MS*15}
];

var subs=[];
var sortMode="renewal-asc";

var $=function(s){return document.querySelector(s)};
var showFormBtn=$("#show-form-btn");
var formEl=$("#sub-form");
var formTitle=$("#form-title");
var editId=$("#edit-id");
var fName=$("#sub-name");
var fCost=$("#sub-cost");
var fInterval=$("#sub-interval");
var fRenewal=$("#sub-renewal");
var fCategory=$("#sub-category");
var fNotes=$("#sub-notes");
var fError=$("#form-error");
var saveBtn=$("#save-btn");
var cancelBtn=$("#form-cancel-btn");
var subList=$("#sub-list");
var emptyState=$("#empty-state");
var sortSelect=$("#sort-select");
var toastEl=$("#toast");
var elTotal=$("#total-count");
var elUpcoming=$("#upcoming-count");
var elMonthly=$("#monthly-total");

function esc(s){
  var d=document.createElement("div");
  d.appendChild(document.createTextNode(String(s)));
  return d.innerHTML;
}

function fmtDate(isoStr){
  var parts=isoStr.split("-");
  var d=new Date(parseInt(parts[0]),parseInt(parts[1])-1,parseInt(parts[2]));
  var months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return months[d.getMonth()]+" "+d.getDate();
}

function daysUntil(isoStr){
  var now=new Date();now.setHours(0,0,0,0);
  var parts=isoStr.split("-");
  var rd=new Date(parseInt(parts[0]),parseInt(parts[1])-1,parseInt(parts[2]));
  return Math.ceil((rd.getTime()-now.getTime())/DAY_MS);
}

function sendMsg(msg){
  return new Promise(function(resolve){
    try{
      if(!chrome.runtime){
        resolve(null);
        return;
      }
      chrome.runtime.sendMessage(msg,function(resp){
        if(chrome.runtime.lastError){
          console.warn("SubAware:",chrome.runtime.lastError.message);
        }
        resolve(resp);
      });
    }catch(e){
      console.warn("SubAware send failed:",e);
      resolve(null);
    }
  });
}

async function load(){
  var data=await chrome.storage.sync.get({subscriptions:[],sawSeed:false});
  subs=data.subscriptions||[];
  if(!data.sawSeed&&subs.length===0){
    subs=SEED.slice();
    await chrome.storage.sync.set({subscriptions:subs,sawSeed:true});
    for(var i=0;i<subs.length;i++){
      sendMsg({action:"createAlarm",sub:subs[i]});
    }
  }
  render();
  setupEvents();
  sendMsg({action:"getBadge"});
}

function setupEvents(){
  showFormBtn.addEventListener("click",function(){showForm()});
  cancelBtn.addEventListener("click",function(){hideForm()});
  saveBtn.addEventListener("click",saveSub);
  sortSelect.addEventListener("change",function(e){sortMode=e.target.value;render()});
  formEl.addEventListener("keydown",function(e){
    if(e.key==="Enter"&&e.target.tagName==="INPUT"){e.preventDefault();saveSub()}
    if(e.key==="Escape"){hideForm()}
  });
}

function showForm(existing){
  formEl.classList.add("visible");
  showFormBtn.setAttribute("aria-expanded","true");
  fError.classList.remove("visible");
  fError.textContent="";
  var today=new Date().toISOString().split("T")[0];
  fRenewal.setAttribute("min",today);
  if(existing){
    formTitle.textContent="Edit Subscription";
    saveBtn.textContent="Update Subscription";
    editId.value=existing.id;
    fName.value=existing.name;
    fCost.value=existing.cost;
    fInterval.value=existing.interval;
    fRenewal.value=existing.renewalDate;
    fCategory.value=existing.category||"other";
    fNotes.value=existing.notes||"";
  }else{
    formTitle.textContent="Add Subscription";
    saveBtn.textContent="Save Subscription";
    editId.value="";
    fName.value="";
    fCost.value="";
    fInterval.value="monthly";
    fRenewal.value=rndDate(30);
    fCategory.value="other";
    fNotes.value="";
  }
  setTimeout(function(){fName.focus()},50);
}

function hideForm(){
  formEl.classList.remove("visible");
  showFormBtn.setAttribute("aria-expanded","false");
  setTimeout(function(){showFormBtn.focus()},50);
}

function showErr(msg){
  fError.textContent=msg;
  fError.classList.add("visible");
}

async function saveSub(){
  var name=fName.value.trim();
  var cost=parseFloat(fCost.value);
  var interval=fInterval.value;
  var renewal=fRenewal.value;
  var category=fCategory.value;
  var notes=fNotes.value.trim();
  var editing=editId.value;
  if(!name){showErr("Please enter a service name.");fName.focus();return}
  if(isNaN(cost)){showErr("Please enter a valid cost.");fCost.focus();return}
  if(cost<0){showErr("Cost cannot be negative.");fCost.focus();return}
  if(!renewal){showErr("Please select a renewal date.");fRenewal.focus();return}
  if(cost===0){showErr("Cost should be greater than 0. Use notes to mark free tiers.");fCost.focus();return}
  if(editing){
    var idx=-1;
    for(var i=0;i<subs.length;i++){if(subs[i].id===editing){idx=i;break}}
    if(idx===-1){showErr("Subscription not found.");return}
    var updated={
      id:editing,
      name:name,
      cost:cost,
      interval:interval,
      renewalDate:renewal,
      category:category,
      notes:notes,
      createdAt:subs[idx].createdAt||Date.now()
    };
    subs[idx]=updated;
    await saveToStorage();
    await sendMsg({action:"cancelAlarm",subId:editing});
    await sendMsg({action:"createAlarm",sub:updated});
    toast("Subscription updated!","success");
  }else{
    var newSub={
      id:"sub-"+Date.now()+"-"+Math.random().toString(36).slice(2,8),
      name:name,
      cost:cost,
      interval:interval,
      renewalDate:renewal,
      category:category,
      notes:notes,
      createdAt:Date.now()
    };
    subs.push(newSub);
    await saveToStorage();
    await sendMsg({action:"createAlarm",sub:newSub});
    toast("Subscription added!","success");
  }
  hideForm();
  render();
  await sendMsg({action:"getBadge"});
}

async function saveToStorage(){
  await chrome.storage.sync.set({subscriptions:subs});
}

async function delSub(id){
  var sub=null;
  for(var i=0;i<subs.length;i++){if(subs[i].id===id){sub=subs[i];break}}
  if(!sub)return;
  var safeName=sub.name.replace(/"/g,'\\"');
  if(!confirm('Remove "'+safeName+'" from your subscriptions?'))return;
  var filtered=[];
  for(var j=0;j<subs.length;j++){if(subs[j].id!==id)filtered.push(subs[j])}
  subs=filtered;
  await saveToStorage();
  await sendMsg({action:"cancelAlarm",subId:id});
  toast('"'+sub.name+'" removed.',"success");
  render();
  await sendMsg({action:"getBadge"});
}

function getSorted(){
  var arr=subs.slice();
  switch(sortMode){
    case"renewal-asc":arr.sort(function(a,b){return new Date(a.renewalDate)-new Date(b.renewalDate)});break;
    case"cost-desc":arr.sort(function(a,b){return b.cost-a.cost});break;
    case"name-asc":arr.sort(function(a,b){return a.name.localeCompare(b.name)});break;
    case"added-desc":arr.sort(function(a,b){return(b.createdAt||0)-(a.createdAt||0)});break;
  }
  return arr;
}

function toast(msg,type){
  toastEl.textContent=msg;
  toastEl.className="toast visible"+(type?" "+type:"");
  clearTimeout(toastEl._t);
  toastEl._t=setTimeout(function(){toastEl.classList.remove("visible")},2500);
}

// ── XSS-safe card builder using innerHTML but escaping ALL interpolated values ──
function render(){
  var sorted=getSorted();
  var now=new Date();now.setHours(0,0,0,0);
  var threeDays=new Date(now);threeDays.setDate(threeDays.getDate()+3);
  var upcoming=0;
  var monthlySum=0;
  for(var i=0;i<subs.length;i++){
    var rd=new Date(subs[i].renewalDate);
    if(rd>=now&&rd<=threeDays)upcoming++;
    if(subs[i].interval==="monthly")monthlySum+=subs[i].cost;
    else if(subs[i].interval==="yearly")monthlySum+=subs[i].cost/12;
    else if(subs[i].interval==="weekly")monthlySum+=subs[i].cost*4.33;
  }
  elTotal.textContent=String(subs.length);
  elUpcoming.textContent=String(upcoming);
  elMonthly.textContent="$"+monthlySum.toFixed(2);

  if(subs.length===0){
    subList.innerHTML="";
    emptyState.style.display="";
    return;
  }
  emptyState.style.display="none";

  // Use a document fragment with event delegation for the whole list
  subList.innerHTML="";

  for(var j=0;j<sorted.length;j++){
    var sub=sorted[j];
    var diff=sub.renewalDate?daysUntil(sub.renewalDate):999;
    var statusClass="";
    var dateLabel="";
    var dateClass="";
    var icon="";
    if(diff<0){statusClass="overdue";dateLabel="Overdue by "+Math.abs(diff)+" day"+(Math.abs(diff)!==1?"s":"");dateClass="danger";icon="&#x26A0;&#xFE0F; "}
    else if(diff<=3){statusClass="upcoming";dateLabel=diff===0?"Renews today!":diff+" day"+(diff!==1?"s":"");dateClass=diff<=1?"danger":"warning";icon="&#x1F514; "}
    else{dateLabel=diff+" days";icon="&#x1F4C5; "}
    var cat=CATS[sub.category]||CATS.other;
    var intLabel=sub.interval==="yearly"?"/yr":sub.interval==="weekly"?"/wk":"/mo";
    var notesHtml=sub.notes?'<div class="sub-details" style="margin-top:4px"><span style="font-style:italic">'+esc(sub.notes)+"</span></div>":"";

    // ALL dynamic values are escaped before injection
    var cardHtml=
      '<div class="sub-card '+esc(statusClass)+'" role="listitem" tabindex="0">'+
        '<div class="sub-card-info">'+
          '<div class="sub-card-header">'+
            '<div class="sub-icon" aria-hidden="true">'+esc(cat.e)+'</div>'+
            '<span class="sub-name">'+esc(sub.name)+'</span>'+
          '</div>'+
          '<div class="sub-details">'+
            '<span class="sub-cost">$'+esc(sub.cost.toFixed(2))+esc(intLabel)+'</span>'+
            '<span class="sub-renew-date '+esc(dateClass)+'" aria-label="Renewal: '+esc(dateLabel)+'">'+
              icon+esc(fmtDate(sub.renewalDate))+' &middot; '+esc(dateLabel)+
            '</span>'+
            '<span class="sub-category">'+esc(cat.l)+'</span>'+
          '</div>'+
          notesHtml+
        '</div>'+
        '<div class="sub-card-actions">'+
          '<button class="icon-btn edit-btn" data-id="'+esc(sub.id)+'" aria-label="Edit '+esc(sub.name)+'" title="Edit">&#x270E;</button>'+
          '<button class="icon-btn delete del-btn" data-id="'+esc(sub.id)+'" aria-label="Delete '+esc(sub.name)+'" title="Delete">&#x1F5D1;</button>'+
        '</div>'+
      '</div>';
    subList.insertAdjacentHTML("beforeend",cardHtml);
  }

  // Event delegation via single listeners on subList
  subList.querySelectorAll(".edit-btn").forEach(function(btn){
    btn.addEventListener("click",function(){
      var id=this.getAttribute("data-id");
      for(var k=0;k<subs.length;k++){if(subs[k].id===id){showForm(subs[k]);break}}
    });
  });
  subList.querySelectorAll(".del-btn").forEach(function(btn){
    btn.addEventListener("click",function(){
      delSub(this.getAttribute("data-id"));
    });
  });
}

load();

})();

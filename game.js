const provinces = [
  ["The Pale Wood","Forest","neutral",4,8,1],["Wintermere","Lake","blue",7,11,1],["Frost Peak","Mountain","neutral",5,7,3],["The North March","Tundra","blue",8,10,2],["Dawnspire","Citadel","blue",10,14,4],
  ["Greyfen","Marsh","neutral",3,6,1],["Thorn Valley","Forest","neutral",5,9,1],["Ashenhold","Plains","player",12,18,0],["Redwater","River","red",7,10,1],["Sunward Keep","Hill","neutral",6,12,2],
  ["Mosswall","Forest","neutral",4,8,1],["The Barrowlands","Ruins","neutral",6,7,2],["King's Road","Plains","player",8,14,1],["Scarlet Vale","Vineyard","red",9,13,1],["Ember Coast","Coast","red",8,15,2],
  ["Whispergrove","Forest","neutral",5,9,1],["Silverfield","Plains","player",9,16,0],["Oakheart","Forest","neutral",7,10,2],["Cragmoor","Mountain","red",9,11,3],["Highcliff","Cliffs","neutral",6,12,2],
  ["Southwatch","Coast","neutral",4,11,1],["Golden Downs","Plains","neutral",6,13,0],["Meadowgate","Plains","player",7,15,1],["Dragonford","River","neutral",5,10,1],["The Salt Isles","Islands","neutral",4,9,1]
].map((p,i)=>({id:i,name:p[0],terrain:p[1],owner:p[2],army:p[3],income:p[4],defense:p[5],row:Math.floor(i/5),col:i%5}));

const state={gold:120,food:80,renown:10,turn:1,selected:7,over:false};
const map=document.getElementById("map");

function owned(){return provinces.filter(p=>p.owner==="player")}
function adjacent(a,b){return Math.abs(a.row-b.row)+Math.abs(a.col-b.col)===1}
function season(){return ["Spring","Summer","Autumn","Winter"][Math.floor(((state.turn-1)%20)/5)]}

function renderMap(){
  map.innerHTML="";
  provinces.forEach(p=>{
    const b=document.createElement("button");
    b.className=`province ${p.owner}${p.id===state.selected?" selected":""}`;
    b.style.gridRow=p.row+1;b.style.gridColumn=p.col+1;
    b.setAttribute("aria-label",`${p.name}, army ${p.army}`);
    b.innerHTML=`<span class="province-name">${p.name}</span><span class="province-army">${p.army}</span>`;
    b.onclick=()=>{state.selected=p.id;renderMap();renderDetails()};
    map.appendChild(b);
  });
}

function action(label,handler,enabled,danger=false){
  const b=document.createElement("button");b.className=`action${danger?" danger":""}`;b.textContent=label;b.disabled=!enabled;b.onclick=handler;document.getElementById("actions").appendChild(b);
}

function renderDetails(){
  const p=provinces[state.selected];
  document.getElementById("provinceName").textContent=p.name;
  document.getElementById("provinceTerrain").textContent=p.terrain;
  document.getElementById("provinceArmy").textContent=p.army;
  document.getElementById("provinceIncome").textContent=`+${p.income} gold`;
  document.getElementById("provinceDefense").textContent=p.defense;
  document.getElementById("provinceOwner").textContent=p.owner==="player"?"Your realm":p.owner==="red"?"House Redwyne":p.owner==="blue"?"House Winter":"Unclaimed";
  document.getElementById("ownerDot").className=p.owner;
  document.getElementById("flourish").textContent=["Mountain","Hill","Cliffs"].includes(p.terrain)?"♜":["Forest"].includes(p.terrain)?"♣":p.terrain==="Citadel"?"♛":"♟";
  const actions=document.getElementById("actions");actions.innerHTML="";
  if(p.owner==="player"){
    action("Recruit 3 soldiers · 20 gold",()=>{if(state.gold>=20){state.gold-=20;p.army+=3;toast(`Recruits joined ${p.name}.`)}renderAll()},state.gold>=20);
    action("Fortify province · 15 gold",()=>{if(p.defense<5&&state.gold>=15){state.gold-=15;p.defense++;toast(`${p.name} is more secure.`)}else toast("This province is already strongly fortified.");renderAll()},state.gold>=15);
  }else{
    const border=owned().some(a=>adjacent(a,p));
    action("March on province · 10 food",()=>invade(p),border&&state.food>=10,true);
  }
}

function invade(target){
  const origin=owned().filter(p=>adjacent(p,target)).sort((a,b)=>b.army-a.army)[0];
  if(!origin||origin.army<3){toast("The nearest army is too small to march.");return}
  state.food-=10;
  const won=origin.army-3+Math.floor(Math.random()*5)>=target.army+target.defense*2+Math.floor(Math.random()*3);
  if(won){
    origin.army=Math.max(2,origin.army-Math.max(2,Math.floor(target.army/2)));
    target.owner="player";target.army=Math.max(3,origin.army-2);origin.army=Math.max(2,origin.army-target.army+1);
    state.renown+=4;toast(`Victory at ${target.name}!`);
  }else{
    origin.army=Math.max(2,origin.army-3);target.army=Math.max(2,target.army-1);toast(`The assault on ${target.name} was repelled.`);
  }
  renderAll();check();
}

function enemyTurn(owner){
  const enemies=provinces.filter(p=>p.owner===owner);
  enemies.forEach(p=>{if(Math.random()<.35)p.army++});
  const targets=owned().filter(p=>enemies.some(e=>adjacent(e,p)));
  if(targets.length&&Math.random()>.48){
    const target=targets[Math.floor(Math.random()*targets.length)];
    const attacker=enemies.filter(e=>adjacent(e,target)).sort((a,b)=>b.army-a.army)[0];
    if(attacker&&attacker.army+Math.floor(Math.random()*4)>target.army+target.defense*2+2){
      attacker.army-=3;target.owner=owner;target.army=5;state.renown=Math.max(0,state.renown-2);
      document.getElementById("status").textContent=`${target.name} has fallen to ${owner==="red"?"House Redwyne":"House Winter"}!`;
    }
  }
}

function endTurn(){
  if(state.over)return;
  const o=owned();state.gold+=o.reduce((s,p)=>s+p.income,0);state.food+=o.length*5;
  enemyTurn("red");enemyTurn("blue");state.turn++;
  if(state.turn>20)finish(owned().length>=7);else toast(`Turn ${state.turn}: ${season()} has begun.`);
  renderAll();check();
}

function check(){if(owned().length>=7)finish(true);if(!owned().length)finish(false)}
function finish(won){
  state.over=true;document.getElementById("status").textContent=won?"Victory! Eldermere is united beneath your crown.":"Defeat. The realm has lost its claim.";
  document.getElementById("endTurn").disabled=true;toast(won?"A glorious victory!":"The realm has fallen.");
  setTimeout(()=>{if(confirm(`${won?"Victory!":"Defeat!"}\n\nWould you like to play again?`))location.reload()},400);
}

function renderAll(){
  document.getElementById("gold").textContent=state.gold;document.getElementById("food").textContent=state.food;document.getElementById("renown").textContent=state.renown;
  document.getElementById("turn").textContent=state.turn;document.getElementById("season").textContent=season();
  const o=owned();document.getElementById("provinceCount").textContent=o.length;document.getElementById("armyCount").textContent=o.reduce((s,p)=>s+p.army,0);document.getElementById("income").textContent=`+${o.reduce((s,p)=>s+p.income,0)}`;
  renderMap();renderDetails();
}

let timer;function toast(text){const el=document.getElementById("toast");el.textContent=text;el.classList.add("show");clearTimeout(timer);timer=setTimeout(()=>el.classList.remove("show"),2200)}
document.getElementById("endTurn").onclick=endTurn;
renderAll();

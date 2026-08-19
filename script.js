/* ===================== BERRY POP - GAME DATA ===================== */

const BERRIES = [
  { id: 'strawberry', emoji: '🍓', name: 'Strawberry', unlockLevel: 1, price: 3 },
  { id: 'blueberry',  emoji: '🫐', name: 'Blueberry',  unlockLevel: 1, price: 3 },
  { id: 'raspberry',  emoji: '🔴', name: 'Raspberry',  unlockLevel: 2, price: 5 },
  { id: 'blackberry', emoji: '⚫', name: 'Blackberry', unlockLevel: 3, price: 7 },
  { id: 'cherry',     emoji: '🍒', name: 'Cherry',     unlockLevel: 4, price: 9 },
];

const RECIPES = [
  { id: 'juice',    emoji: '🥤', name: 'Juice',    cost: 2, unlockLevel: 1 },
  { id: 'smoothie', emoji: '🥛', name: 'Smoothie', cost: 3, unlockLevel: 1 },
  { id: 'jam',      emoji: '🍯', name: 'Jam',      cost: 4, unlockLevel: 2 },
  { id: 'pie',      emoji: '🥧', name: 'Pie',      cost: 5, unlockLevel: 3 },
  { id: 'cake',     emoji: '🎂', name: 'Cake',     cost: 6, unlockLevel: 4 },
];

const CHALLENGE_DEFS = [
  { id: 'collect20', desc: 'Mblidh 20 berries', type: 'berries', target: 20, rewardCoins: 30, rewardXp: 10 },
  { id: 'craft5',    desc: 'Krijo 5 produkte',  type: 'crafted', target: 5,  rewardCoins: 25, rewardXp: 10 },
  { id: 'orders5',   desc: 'Plotëso 5 porosi',  type: 'orders',  target: 5,  rewardCoins: 50, rewardXp: 20 },
  { id: 'collect50', desc: 'Mblidh 50 berries', type: 'berries', target: 50, rewardCoins: 60, rewardXp: 25 },
  { id: 'orders15',  desc: 'Plotëso 15 porosi', type: 'orders',  target: 15, rewardCoins: 120, rewardXp: 40 },
];

const SAVE_KEY = 'berryPopSave';

function defaultState(){
  return {
    coins: 30,
    xp: 0,
    level: 1,
    inventory: { strawberry: 2, blueberry: 2, raspberry: 0, blackberry: 0, cherry: 0 },
    shopStock: {},
    currentOrder: null,
    selectedRecipe: 'juice',
    selectedBerry: 'strawberry',
    progress: { berriesCollected: 0, crafted: 0, ordersCompleted: 0 },
    claimedChallenges: []
  };
}

let state = loadState();

function loadState(){
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if(!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return Object.assign(defaultState(), parsed, {
      inventory: Object.assign(defaultState().inventory, parsed.inventory || {}),
      progress: Object.assign(defaultState().progress, parsed.progress || {})
    });
  }catch(e){
    return defaultState();
  }
}

function saveState(){
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

/* ===================== HELPERS ===================== */

function unlockedBerries(){ return BERRIES.filter(b => b.unlockLevel <= state.level); }
function unlockedRecipes(){ return RECIPES.filter(r => r.unlockLevel <= state.level); }
function berryById(id){ return BERRIES.find(b => b.id === id); }
function recipeById(id){ return RECIPES.find(r => r.id === id); }
function xpNeededForLevel(level){ return level * 50; }
function stockKey(berryId, recipeId){ return berryId + '_' + recipeId; }

let toastTimer = null;
function toast(msg){
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

/* ===================== NAVIGATION ===================== */

function showScreen(id){
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + id).classList.add('active');
  document.querySelectorAll('.navBtn').forEach(b => {
    b.classList.toggle('active', b.dataset.screen === id);
  });
  if(id === 'farm') renderFarm();
  if(id === 'shop') renderShop();
  if(id === 'market') renderMarket();
  if(id === 'cafe') renderCafe();
  if(id === 'recipes') renderRecipes();
  if(id === 'challenges') renderChallenges();
}

/* ===================== STATS / LEVEL ===================== */

function renderStats(){
  document.getElementById('statCoins').textContent = state.coins;
  document.getElementById('statLevel').textContent = state.level;
  const needed = xpNeededForLevel(state.level);
  const pct = Math.min(100, (state.xp / needed) * 100);
  document.getElementById('xpFill').style.width = pct + '%';
  document.getElementById('xpText').textContent = `${state.xp}/${needed} XP`;
}

function checkLevelUp(){
  let leveledUp = false;
  let needed = xpNeededForLevel(state.level);
  while(state.xp >= needed){
    state.xp -= needed;
    state.level += 1;
    leveledUp = true;
    needed = xpNeededForLevel(state.level);
  }
  if(leveledUp){
    const newBerry = BERRIES.find(b => b.unlockLevel === state.level);
    const newRecipe = RECIPES.find(r => r.unlockLevel === state.level);
    let msg = `🎉 LEVEL UP! Tani je Level ${state.level}!`;
    if(newBerry) msg += ` Zhbllokove ${newBerry.emoji} ${newBerry.name}!`;
    if(newRecipe) msg += ` Recetë e re: ${newRecipe.emoji} ${newRecipe.name}!`;
    toast(msg);
  }
  renderStats();
}

/* ===================== FARM ===================== */

function renderFarm(){
  const grid = document.getElementById('farmGrid');
  grid.innerHTML = '';
  unlockedBerries().forEach(b => {
    const card = document.createElement('div');
    card.className = 'itemCard';
    card.innerHTML = `
      <div class="itemEmoji" id="farmEmoji-${b.id}">${b.emoji}</div>
      <div class="itemName">${b.name}</div>
      <div class="itemCount">Ke: <span id="farmCount-${b.id}">${state.inventory[b.id]}</span></div>
      <button class="pillBtn" data-berry="${b.id}">➕ Mblidh</button>
    `;
    grid.appendChild(card);
  });
  grid.querySelectorAll('.pillBtn').forEach(btn => {
    btn.addEventListener('click', () => collectBerry(btn.dataset.berry));
  });
}

function collectBerry(berryId){
  state.inventory[berryId] = (state.inventory[berryId] || 0) + 1;
  state.progress.berriesCollected += 1;
  document.getElementById('farmCount-' + berryId).textContent = state.inventory[berryId];
  const emojiEl = document.getElementById('farmEmoji-' + berryId);
  emojiEl.classList.remove('collect-pop');
  void emojiEl.offsetWidth;
  emojiEl.classList.add('collect-pop');
  saveState();
}

/* ===================== SHOP (craft) ===================== */

function renderShop(){
  const grid = document.getElementById('shopGrid');
  grid.innerHTML = '';

  const recipeRow = document.createElement('div');
  recipeRow.className = 'recipeSelectRow';
  unlockedRecipes().forEach(r => {
    const chip = document.createElement('button');
    chip.className = 'miniChip' + (state.selectedRecipe === r.id ? ' selected' : '');
    chip.textContent = `${r.emoji} ${r.name} (${r.cost})`;
    chip.addEventListener('click', () => { state.selectedRecipe = r.id; renderShop(); });
    recipeRow.appendChild(chip);
  });

  const berryRow = document.createElement('div');
  berryRow.className = 'recipeSelectRow';
  unlockedBerries().forEach(b => {
    const chip = document.createElement('button');
    chip.className = 'miniChip' + (state.selectedBerry === b.id ? ' selected' : '');
    chip.textContent = `${b.emoji} ${b.name}`;
    chip.addEventListener('click', () => { state.selectedBerry = b.id; renderShop(); });
    berryRow.appendChild(chip);
  });

  const recipe = recipeById(state.selectedRecipe) || unlockedRecipes()[0];
  const berry = berryById(state.selectedBerry) || unlockedBerries()[0];
  const have = state.inventory[berry.id] || 0;
  const canCraft = have >= recipe.cost;

  const craftCard = document.createElement('div');
  craftCard.className = 'itemCard';
  craftCard.style.gridColumn = '1 / -1';
  craftCard.innerHTML = `
    <div class="itemEmoji">${berry.emoji}${recipe.emoji}</div>
    <div class="itemName">${berry.name} ${recipe.name}</div>
    <div class="itemCount">Kërkon ${recipe.cost}x ${berry.emoji} ${berry.name} — Ke: ${have}</div>
    <button class="pillBtn" id="craftBtn" ${canCraft ? '' : 'disabled'}>🍳 Krijo</button>
  `;

  grid.appendChild(recipeRow);
  grid.appendChild(berryRow);
  grid.appendChild(craftCard);

  const craftBtn = document.getElementById('craftBtn');
  if(craftBtn){
    craftBtn.addEventListener('click', () => craftItem(recipe.id, berry.id));
  }

  renderStock();
}

function craftItem(recipeId, berryId){
  const recipe = recipeById(recipeId);
  const have = state.inventory[berryId] || 0;
  if(have < recipe.cost){
    toast('Nuk ke mjaftueshëm berries! 🍓');
    return;
  }
  state.inventory[berryId] -= recipe.cost;
  const key = stockKey(berryId, recipeId);
  state.shopStock[key] = (state.shopStock[key] || 0) + 1;
  state.progress.crafted += 1;
  saveState();
  toast(`✨ Krijove ${berryById(berryId).name} ${recipe.name}!`);
  renderShop();
}

function renderStock(){
  const row = document.getElementById('stockRow');
  row.innerHTML = '';
  const keys = Object.keys(state.shopStock).filter(k => state.shopStock[k] > 0);
  if(keys.length === 0){
    row.innerHTML = '<div class="stockChip">Ende asgjë e krijuar 🍽️</div>';
    return;
  }
  keys.forEach(key => {
    const [berryId, recipeId] = key.split('_');
    const b = berryById(berryId), r = recipeById(recipeId);
    if(!b || !r) return;
    const chip = document.createElement('div');
    chip.className = 'stockChip';
    chip.textContent = `${b.emoji}${r.emoji} ${b.name} ${r.name} x${state.shopStock[key]}`;
    row.appendChild(chip);
  });
}

/* ===================== MARKET ===================== */

function renderMarket(){
  const grid = document.getElementById('marketGrid');
  grid.innerHTML = '';
  unlockedBerries().forEach(b => {
    const card = document.createElement('div');
    card.className = 'itemCard';
    card.innerHTML = `
      <div class="itemEmoji">${b.emoji}</div>
      <div class="itemName">${b.name}</div>
      <div class="itemCount">🪙 ${b.price} coins</div>
      <button class="pillBtn" data-berry="${b.id}" ${state.coins < b.price ? 'disabled' : ''}>Bli</button>
    `;
    grid.appendChild(card);
  });
  grid.querySelectorAll('.pillBtn').forEach(btn => {
    btn.addEventListener('click', () => buyBerry(btn.dataset.berry));
  });
}

function buyBerry(berryId){
  const b = berryById(berryId);
  if(state.coins < b.price){
    toast('Nuk ke mjaftueshëm coins! 🪙');
    return;
  }
  state.coins -= b.price;
  state.inventory[berryId] = (state.inventory[berryId] || 0) + 1;
  saveState();
  toast(`Ble ${b.emoji} ${b.name}!`);
  renderStats();
  renderMarket();
}

/* ===================== CAFE / ORDERS ===================== */

function generateOrder(){
  const berries = unlockedBerries();
  const recipes = unlockedRecipes();
  const b = berries[Math.floor(Math.random() * berries.length)];
  const r = recipes[Math.floor(Math.random() * recipes.length)];
  state.currentOrder = { berryId: b.id, recipeId: r.id };
  saveState();
}

function renderCafe(){
  if(!state.currentOrder) generateOrder();
  const b = berryById(state.currentOrder.berryId);
  const r = recipeById(state.currentOrder.recipeId);
  const key = stockKey(b.id, r.id);
  const have = state.shopStock[key] || 0;
  const reward = r.cost * 5;

  const card = document.getElementById('orderCard');
  card.innerHTML = `
    <div class="customerEmoji">🧑‍🦰</div>
    <div class="orderText">"I want a ${b.name} ${r.name}!"</div>
    <div class="orderReward">🪙 ${reward} coins &nbsp;•&nbsp; ⭐ 10 XP</div>
    <div class="itemCount">Ke gati: ${have}x ${b.emoji}${r.emoji}</div>
    <button class="bigBtn" id="serveBtn" ${have > 0 ? '' : 'disabled'}>🍽️ Shërbe</button>
    <button class="pillBtn" id="skipBtn" style="margin-top:10px;">🔄 Klient tjetër</button>
  `;

  document.getElementById('serveBtn').addEventListener('click', serveOrder);
  document.getElementById('skipBtn').addEventListener('click', () => {
    generateOrder();
    renderCafe();
  });
}

function serveOrder(){
  const b = berryById(state.currentOrder.berryId);
  const r = recipeById(state.currentOrder.recipeId);
  const key = stockKey(b.id, r.id);
  if((state.shopStock[key] || 0) <= 0){
    toast('Nuk ke produktin gati! Shko në Berry Shop 🍰');
    return;
  }
  state.shopStock[key] -= 1;
  const reward = r.cost * 5;
  state.coins += reward;
  state.xp += 10;
  state.progress.ordersCompleted += 1;
  state.currentOrder = null;
  checkLevelUp();
  saveState();
  toast(`ORDER COMPLETE! 🎉 +${reward} coins`);
  generateOrder();
  renderCafe();
  renderStats();
}

/* ===================== PARK ===================== */

function restPark(){
  const msg = document.getElementById('parkMsg');
  const roll = Math.random();
  if(roll < 0.35){
    const berries = unlockedBerries();
    const b = berries[Math.floor(Math.random() * berries.length)];
    state.inventory[b.id] = (state.inventory[b.id] || 0) + 1;
    msg.textContent = `Gjete ${b.emoji} 1 ${b.name} gjatë shëtitjes! 🌸`;
    saveState();
  } else {
    const flavors = [
      'Era e luleve të kumbullave të bën të buzëqeshësh 🌷',
      'Dëgjove zogj duke kënduar mes pemëve të berries 🐦',
      'Një fllad i lehtë pranveror kalon mes lulesh 🌸',
      'Pushove në bar dhe u ndjeve plot energji ✨'
    ];
    msg.textContent = flavors[Math.floor(Math.random() * flavors.length)];
  }
}

/* ===================== RECIPES SCREEN ===================== */

function renderRecipes(){
  const grid = document.getElementById('recipesGrid');
  grid.innerHTML = '';
  RECIPES.forEach(r => {
    BERRIES.forEach(b => {
      const locked = r.unlockLevel > state.level || b.unlockLevel > state.level;
      const maxUnlock = Math.max(r.unlockLevel, b.unlockLevel);
      const card = document.createElement('div');
      card.className = 'itemCard' + (locked ? ' locked' : '');
      card.innerHTML = `
        <div class="itemEmoji">${b.emoji}${r.emoji}</div>
        <div class="itemName">${b.name} ${r.name}</div>
        <div class="itemCount">Kosto: ${r.cost}x ${b.emoji}</div>
        ${locked ? `<div class="lockTag">🔒 Level ${maxUnlock}</div>` : '<div class="lockTag" style="color:#6fd08c;">✔ Zhbllokuar</div>'}
      `;
      grid.appendChild(card);
    });
  });
}

/* ===================== CHALLENGES ===================== */

function progressValue(type){
  if(type === 'berries') return state.progress.berriesCollected;
  if(type === 'crafted') return state.progress.crafted;
  if(type === 'orders') return state.progress.ordersCompleted;
  return 0;
}

function renderChallenges(){
  const list = document.getElementById('challengeList');
  list.innerHTML = '';
  CHALLENGE_DEFS.forEach(c => {
    const value = progressValue(c.type);
    const pct = Math.min(100, (value / c.target) * 100);
    const done = value >= c.target;
    const claimed = state.claimedChallenges.includes(c.id);
    const card = document.createElement('div');
    card.className = 'challengeCard';
    card.innerHTML = `
      <div class="challengeTop">
        <span>${c.desc}</span>
        <span>${Math.min(value, c.target)}/${c.target}</span>
      </div>
      <div class="challengeBar"><div class="challengeFill" style="width:${pct}%"></div></div>
      <div class="challengeReward">🪙 ${c.rewardCoins} coins • ⭐ ${c.rewardXp} XP</div>
      <button class="pillBtn" style="margin-top:8px;" data-id="${c.id}" ${(!done || claimed) ? 'disabled' : ''}>
        ${claimed ? '✔ Marrë' : done ? '🎁 Merr shpërblimin' : '🔒 Ende jo'}
      </button>
    `;
    list.appendChild(card);
  });
  list.querySelectorAll('.pillBtn').forEach(btn => {
    btn.addEventListener('click', () => claimChallenge(btn.dataset.id));
  });
}

function claimChallenge(id){
  const c = CHALLENGE_DEFS.find(c => c.id === id);
  if(!c) return;
  const value = progressValue(c.type);
  if(value < c.target || state.claimedChallenges.includes(id)) return;
  state.coins += c.rewardCoins;
  state.xp += c.rewardXp;
  state.claimedChallenges.push(id);
  checkLevelUp();
  saveState();
  toast(`🏆 Challenge u përfundua! +${c.rewardCoins} coins`);
  renderStats();
  renderChallenges();
}

/* ===================== INIT ===================== */

function init(){
  document.querySelectorAll('.navBtn').forEach(btn => {
    btn.addEventListener('click', () => showScreen(btn.dataset.screen));
  });
  document.querySelectorAll('.buildingCard, .backBtn').forEach(btn => {
    btn.addEventListener('click', () => showScreen(btn.dataset.screen));
  });
  document.getElementById('restBtn').addEventListener('click', restPark);
  document.getElementById('resetBtn').addEventListener('click', () => {
    if(confirm('Të rifillojmë progresin nga fillimi? Kjo do fshijë gjithçka!')){
      localStorage.removeItem(SAVE_KEY);
      state = defaultState();
      saveState();
      renderStats();
      showScreen('town');
      toast('Progresi u rifillua 🌱');
    }
  });

  renderStats();
  showScreen('town');
}

document.addEventListener('DOMContentLoaded', init);

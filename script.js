// script.js - Version 1
(function(){
  const DEFAULT_HABITS = [
    "reading wird",
    "hifd",
    "formation",
    "reading book",
    "stop scrolling for too long time",
    "sport",
    "adhkar"
  ];

  const STORAGE_KEY = 'habitTrackerData_v1';
  const DAYS = 90;

  // DOM
  const container = document.getElementById('habitsContainer');
  const newHabitInput = document.getElementById('newHabitInput');
  const addHabitBtn = document.getElementById('addHabitBtn');
  const resetAllBtn = document.getElementById('resetAllBtn');
  const restoreDefaultsBtn = document.getElementById('restoreDefaultsBtn');
  const colorPicker = document.getElementById('colorPicker');

  // app state
  let data = loadData();

  // --- initialization ---
  renderAll();

  addHabitBtn.addEventListener('click', () => {
    const name = newHabitInput.value.trim();
    if(!name) return alert('Enter a habit name.');
    addHabit(name);
    newHabitInput.value = '';
  });

  newHabitInput.addEventListener('keydown', e => {
    if(e.key === 'Enter') addHabitBtn.click();
  });

  resetAllBtn.addEventListener('click', () => {
    if(!confirm('Reset progress for all habits? This will uncheck all days.')) return;
    data.habits.forEach(h=> h.days = Array(DAYS).fill(false));
    saveData();
    renderAll();
  });

  restoreDefaultsBtn.addEventListener('click', () => {
    if(!confirm('Restore default habits? This will replace existing set.')) return;
    data = createDefaultData();
    saveData();
    renderAll();
  });

  // --- data helpers ---
  function createDefaultData(){
    return {
      habits: DEFAULT_HABITS.map((h, idx) => ({
        id: 'h' + Date.now() + '_' + idx,
        name: h,
        color: randomPastelColor(),
        days: Array(DAYS).fill(false)
      }))
    };
  }

  function loadData(){
    try{
      const raw = localStorage.getItem(STORAGE_KEY);
      if(!raw) {
        const d = createDefaultData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
        return d;
      }
      return JSON.parse(raw);
    }catch(e){
      console.error('Failed load', e);
      const d = createDefaultData();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
      return d;
    }
  }

  function saveData(){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  // --- rendering ---
  function renderAll(){
    container.innerHTML = '';
    data.habits.forEach(habit => {
      const card = createHabitCard(habit);
      container.appendChild(card);
    });
  }

  function createHabitCard(habit){
    const card = document.createElement('div');
    card.className = 'habit';
    card.dataset.habitId = habit.id;

    // header
    const header = document.createElement('div');
    header.className = 'habit-header';

    const left = document.createElement('div'); left.className = 'habit-left';
    const swatch = document.createElement('div');
    swatch.className = 'color-swatch';
    swatch.title = 'Click to change color';
    swatch.style.background = habit.color;
    swatch.addEventListener('click', () => {
      // open hidden color input, then set color
      colorPicker.value = toHex(habit.color);
      colorPicker.oninput = (e) => {
        habit.color = e.target.value;
        swatch.style.background = habit.color;
        saveData();
        updateDaysColor(card, habit);
      };
      colorPicker.click();
    });

    const meta = document.createElement('div'); meta.className = 'habit-meta';
    const nameEl = document.createElement('div'); nameEl.className='habit-name';
    nameEl.textContent = habit.name;

    // edit name on double click
    nameEl.title = 'Double-click to edit name';
    nameEl.addEventListener('dblclick', () => {
      const input = document.createElement('input');
      input.type = 'text';
      input.value = habit.name;
      input.style.minWidth = '160px';
      input.addEventListener('keydown', (e) => {
        if(e.key === 'Enter') { finishEdit(); }
        if(e.key === 'Escape') { cancelEdit(); }
      });
      input.addEventListener('blur', finishEdit);
      meta.replaceChild(input, nameEl);
      input.focus();

      function finishEdit(){
        const val = input.value.trim();
        if(val) habit.name = val;
        meta.replaceChild(nameEl, input);
        nameEl.textContent = habit.name;
        saveData();
      }
      function cancelEdit(){
        meta.replaceChild(nameEl, input);
      }
    });

    meta.appendChild(nameEl);
    left.appendChild(swatch);
    left.appendChild(meta);

    // controls: edit/delete/reset
    const controls = document.createElement('div'); controls.className='habit-controls';
    const editBtn = document.createElement('button'); editBtn.className='icon-btn'; editBtn.textContent='Edit';
    editBtn.addEventListener('click', ()=> {
      nameEl.dispatchEvent(new Event('dblclick'));
    });

    const resetBtn = document.createElement('button'); resetBtn.className='icon-btn'; resetBtn.textContent='Reset';
    resetBtn.title = 'Clear this habit progress';
    resetBtn.addEventListener('click', () => {
      if(!confirm(`Reset progress for "${habit.name}"?`)) return;
      habit.days = Array(DAYS).fill(false);
      saveData();
      renderAll();
    });

    const delBtn = document.createElement('button'); delBtn.className='icon-btn'; delBtn.textContent='Delete';
    delBtn.title = 'Delete habit';
    delBtn.addEventListener('click', () => {
      if(!confirm(`Delete habit "${habit.name}"? This cannot be undone.`)) return;
      data.habits = data.habits.filter(h => h.id !== habit.id);
      saveData();
      renderAll();
    });

    controls.appendChild(editBtn);
    controls.appendChild(resetBtn);
    controls.appendChild(delBtn);

    header.appendChild(left);
    header.appendChild(controls);

    // days
    const daysWrap = document.createElement('div'); daysWrap.className='days';
    for(let d=1; d<=DAYS; d++){
      const day = document.createElement('div');
      day.className = 'day' + (habit.days[d-1] ? ' done' : '');
      day.textContent = d <= 31 ? d : ''; // show numbers for first month only, keep rest small dots (optional)
      day.dataset.day = d-1;
      if(habit.days[d-1]) {
        day.style.background = habit.color;
      }
      day.addEventListener('click', () => {
        habit.days[d-1] = !habit.days[d-1];
        if(habit.days[d-1]){
          day.classList.add('done');
          day.style.background = habit.color;
        } else {
          day.classList.remove('done');
          day.style.background = 'transparent';
        }
        saveData();
      });
      daysWrap.appendChild(day);
    }

    // small row (progress)
    const small = document.createElement('div'); small.className='small-row';
    const doneCount = habit.days.filter(Boolean).length;
    const progress = document.createElement('div');
    progress.textContent = `${doneCount}/${DAYS} done`;
    small.appendChild(progress);

    header.appendChild(small);

    card.appendChild(header);
    card.appendChild(daysWrap);

    return card;
  }

  function updateDaysColor(card, habit){
    const dayEls = card.querySelectorAll('.day');
    dayEls.forEach((el, idx) => {
      if(habit.days[idx]){
        el.style.background = habit.color;
      }
    });
  }

  // --- actions ---
  function addHabit(name){
    const newHabit = {
      id: 'h' + Date.now(),
      name,
      color: randomPastelColor(),
      days: Array(DAYS).fill(false)
    };
    data.habits.push(newHabit);
    saveData();
    renderAll();
  }

  // --- utils ---
  function randomPastelColor(){
    // generate soft pastel hex
    const r = Math.round((Math.random()*127)+120);
    const g = Math.round((Math.random()*127)+120);
    const b = Math.round((Math.random()*127)+120);
    return rgbToHex(r,g,b);
  }
  function rgbToHex(r,g,b){
    return '#'+ [r,g,b].map(x => x.toString(16).padStart(2,'0')).join('');
  }
  function toHex(color){
    // if already hex return; accept rgb(...)
    if(!color) return '#88a';
    if(color[0] === '#') return color;
    // parse rgb(a)
    const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if(m) return rgbToHex(+m[1], +m[2], +m[3]);
    return color;
  }

})();

const state = {
  cards: [],
  tags: []
};

const deckInput = document.getElementById("deckInput");
const importBtn = document.getElementById("importBtn");
const importStatus = document.getElementById("importStatus");
const mainDeckList = document.getElementById("mainDeckList");
const sideboardList = document.getElementById("sideboardList");
const newTagInput = document.getElementById("newTagInput");
const addTagBtn = document.getElementById("addTagBtn");
const tagList = document.getElementById("tagList");
const simulateBtn = document.getElementById("simulateBtn");
const handSizeInput = document.getElementById("handSize");
const drawCountInput = document.getElementById("drawCount");
const simResult = document.getElementById("simResult");
const mainDeckTotal = document.getElementById("mainDeckTotal");
const sideboardTotal = document.getElementById("sideboardTotal");

const ZERO_WIDTH = /[\u200B-\u200D\uFEFF]/g;

const normalizeLine = (line) => line.replace(ZERO_WIDTH, "").trim();

const parseCardLine = (line) => {
  const base = line.trim();
  const countMatch = base.match(/^(\d+)\s+(.+)$/);
  if (!countMatch) return null;
  const count = Number.parseInt(countMatch[1], 10);
  const rest = countMatch[2];
  const detailMatch = rest.match(/^(.+?)\s+\(([^)]+)\)\s*([^\s]+)?\s*$/);
  if (detailMatch) {
    return {
      count,
      name: detailMatch[1],
      set: detailMatch[2],
      number: detailMatch[3] || ""
    };
  }
  return {
    count,
    name: rest,
    set: "",
    number: ""
  };
};

const renderTagList = () => {
  tagList.innerHTML = "";
  if (state.tags.length === 0) {
    tagList.textContent = "タグがありません";
    return;
  }
  state.tags.forEach((tag) => {
    const pill = document.createElement("span");
    pill.className = "tag-pill";
    const label = document.createElement("span");
    label.textContent = tag;
    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "tag-remove";
    removeBtn.textContent = "×";
    removeBtn.addEventListener("click", () => {
      state.tags = state.tags.filter((t) => t !== tag);
      state.cards.forEach((card) => card.tags.delete(tag));
      renderTagList();
      renderDecks();
    });
    pill.appendChild(label);
    pill.appendChild(removeBtn);
    tagList.appendChild(pill);
  });
};

const updateTotals = () => {
  const mainTotal = state.cards
    .filter((card) => card.location === "main")
    .reduce((sum, card) => sum + (Number.isFinite(card.count) ? card.count : 0), 0);
  const sideTotal = state.cards
    .filter((card) => card.location === "side")
    .reduce((sum, card) => sum + (Number.isFinite(card.count) ? card.count : 0), 0);

  if (mainDeckTotal) mainDeckTotal.textContent = mainTotal;
  if (sideboardTotal) sideboardTotal.textContent = sideTotal;
};

const renderTable = (container, cards) => {
  if (cards.length === 0) {
    container.textContent = "カードがありません";
    return;
  }

  const table = document.createElement("table");
  const thead = document.createElement("thead");
  thead.innerHTML = "<tr><th>枚数</th><th>カード名</th><th>セット</th><th>No</th><th>タグ</th><th>場所</th></tr>";
  table.appendChild(thead);

  const tbody = document.createElement("tbody");

  cards.forEach((card) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td></td>
      <td>${card.name}</td>
      <td>${card.set}</td>
      <td>${card.number}</td>
    `;

    const countCell = row.querySelector("td");
    const countInput = document.createElement("input");
    countInput.type = "number";
    countInput.min = "0";
    countInput.value = card.count;
    countInput.addEventListener("input", () => {
      const nextValue = Number.parseInt(countInput.value, 10);
      card.count = Number.isNaN(nextValue) ? 0 : nextValue;
      updateTotals();
    });
    countCell.appendChild(countInput);

    const tagCell = document.createElement("td");
    if (state.tags.length === 0) {
      tagCell.textContent = "タグを追加してください";
    } else {
      state.tags.forEach((tag) => {
        const label = document.createElement("label");
        label.style.display = "block";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = card.tags.has(tag);
        checkbox.addEventListener("change", () => {
          if (checkbox.checked) {
            card.tags.add(tag);
          } else {
            card.tags.delete(tag);
          }
        });
        label.appendChild(checkbox);
        label.append(` ${tag}`);
        tagCell.appendChild(label);
      });
    }

    const locationCell = document.createElement("td");
    const select = document.createElement("select");
    [
      { value: "main", label: "メイン" },
      { value: "side", label: "サイド" }
    ].forEach((option) => {
      const opt = document.createElement("option");
      opt.value = option.value;
      opt.textContent = option.label;
      if (option.value === card.location) opt.selected = true;
      select.appendChild(opt);
    });
    select.addEventListener("change", () => {
      card.location = select.value;
      renderDecks();
    });
    locationCell.appendChild(select);

    row.appendChild(tagCell);
    row.appendChild(locationCell);
    tbody.appendChild(row);
  });

  table.appendChild(tbody);
  container.innerHTML = "";
  container.appendChild(table);
};

const renderDecks = () => {
  renderTable(
    mainDeckList,
    state.cards.filter((card) => card.location === "main")
  );
  renderTable(
    sideboardList,
    state.cards.filter((card) => card.location === "side")
  );
  updateTotals();
};

const importDeck = () => {
  const rawLines = deckInput.value.split(/\r?\n/);
  let section = "main";
  const cards = [];

  rawLines.forEach((raw) => {
    const line = normalizeLine(raw);
    if (!line) return;
    if (line.startsWith("デッキ")) {
      section = "main";
      return;
    }
    if (line.startsWith("サイドボード")) {
      section = "side";
      return;
    }

    const parsed = parseCardLine(line);
    if (!parsed) return;
    cards.push({
      id: `${section}-${cards.length}`,
      ...parsed,
      location: section,
      tags: new Set()
    });
  });

  state.cards = cards;
  importStatus.textContent = `${cards.length}種類のカードを読み取りました。`;
  renderDecks();
};

const addTag = () => {
  const tag = newTagInput.value.trim();
  if (!tag) return;
  if (!state.tags.includes(tag)) {
    state.tags.push(tag);
    state.cards.forEach((card) => card.tags.delete(tag));
  }
  newTagInput.value = "";
  renderTagList();
  renderDecks();
};

const shuffle = (array) => {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
};

const simulate = () => {
  const handSize = Number.parseInt(handSizeInput.value, 10);
  const drawCount = Number.parseInt(drawCountInput.value, 10);
  const mainCards = state.cards.filter((card) => card.location === "main");

  if (mainCards.length === 0) {
    simResult.textContent = "メインデッキが空です。";
    return;
  }
  if (state.tags.length === 0) {
    simResult.textContent = "タグを追加してから実行してください。";
    return;
  }

  const deck = [];
  mainCards.forEach((card) => {
    for (let i = 0; i < card.count; i += 1) deck.push(card);
  });

  const trials = 1000;
  const tagStats = {};
  state.tags.forEach((tag) => {
    tagStats[tag] = {
      total: 0,
      handHits: 0,
      frequencies: new Map()
    };
  });

  for (let t = 0; t < trials; t += 1) {
    const deckCopy = [...deck];
    shuffle(deckCopy);
    const hand = deckCopy.slice(0, handSize);
    const draws = deckCopy.slice(handSize, handSize + drawCount);
    const totalCards = [...hand, ...draws];

    state.tags.forEach((tag) => {
      const totalCount = totalCards.filter((card) => card.tags.has(tag)).length;
      const handCount = hand.filter((card) => card.tags.has(tag)).length;
      const stats = tagStats[tag];
      stats.total += totalCount;
      if (handCount > 0) stats.handHits += 1;
      stats.frequencies.set(totalCount, (stats.frequencies.get(totalCount) || 0) + 1);
      
    });
    console.log(tagStats)
  }

  simResult.innerHTML = "";

  state.tags.forEach((tag) => {
    const stats = tagStats[tag];
    const average = stats.total / trials;
    const probability = (stats.handHits / trials) * 100;

    const block = document.createElement("div");
    block.className = "result-block";

    const title = document.createElement("h3");
    title.textContent = tag;

    const summary = document.createElement("p");
    summary.textContent = `平均枚数: ${average.toFixed(2)} / 初手に来る確率: ${probability.toFixed(1)}%`;

    const freqContainer = document.createElement("div");
    const freqTitle = document.createElement("p");
    freqTitle.textContent = "枚数の頻度 (1000回中)";
    freqContainer.appendChild(freqTitle);

    const entries = [...stats.frequencies.entries()].sort((a, b) => a[0] - b[0]);
    const maxFreq = Math.max(...entries.map((entry) => entry[1]));

    
    entries.forEach(([count, freq]) => {
      const row = document.createElement("div");
      row.style.display = "grid";
      row.style.gridTemplateColumns = "60px 1fr 50px";
      row.style.alignItems = "center";
      row.style.gap = "8px";

      const label = document.createElement("span");
      label.textContent = `${count}枚`;

      const barWrap = document.createElement("div");
      barWrap.style.background = "#e5e7eb";
      barWrap.style.borderRadius = "6px";
      barWrap.style.overflow = "hidden";

      const bar = document.createElement("div");
      bar.className = "bar";
      bar.style.width = `${(freq / maxFreq) * 100}%`;
      barWrap.appendChild(bar);

      const value = document.createElement("span");
      value.textContent = `${freq}`;

      row.appendChild(label);
      row.appendChild(barWrap);
      row.appendChild(value);
      freqContainer.appendChild(row);
    });

    block.appendChild(title);
    block.appendChild(summary);
    block.appendChild(freqContainer);
    simResult.appendChild(block);
  });
};

importBtn.addEventListener("click", importDeck);
addTagBtn.addEventListener("click", addTag);
simulateBtn.addEventListener("click", simulate);

renderTagList();
renderDecks();

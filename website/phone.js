// The phones on the page are the app: same screens, sample data only (made-up names and amounts).
// Every phone shares ONE store, so a bayad on one phone shows on the others and in the notebooks.
//
// How it works, in four steps:
//  1. "The store": the people, products and money, and the few things that can happen to them.
//  2. "The screens": each one is a function that returns the HTML for what the phone shows now.
//  3. "The taps": every button says what it does with data-do="..." (and data-arg="...").
//     The matching function in `taps` runs, then the phones are drawn again.
//  4. "Starting the phones": each <div class="phone" data-phone="utang"> starts on that screen.
// Without JavaScript the pictures in index.html stay, so nothing is missing.

// ---------- 1. The store ----------

const TODAY = "Dec 13, 2026";

const store = {
  name: "Rosa's Store",
  // The newest line of the history comes first. A bayad has `paid: true`.
  people: [
    {
      name: "Aling Nena", initials: "AN", tint: "purple", since: "Dec 2", days: "11 days",
      history: [
        { text: "Egg, Sugar", amount: 150, day: "Dec 11, 2026", time: "5:20 PM" },
        { text: "Bayad", amount: 275, day: "Dec 9, 2026", time: "10:05 AM", paid: true, method: "Cash" },
        { text: "Tissue, Egg", amount: 200, day: "Dec 6, 2026", time: "6:40 PM" },
        { text: "Egg, Flour, Salt", amount: 340, day: "Dec 2, 2026", time: "4:15 PM" }
      ]
    },
    {
      name: "Mang Ben", initials: "MB", tint: "blue", since: "Dec 10", days: "3 days",
      history: [
        { text: "Egg, Crackers", amount: 280, day: "Dec 10, 2026", time: "7:30 AM" }
      ]
    },
    {
      name: "Ate Joy", initials: "AJ", tint: "green", since: "Dec 8", days: "5 days",
      history: [
        { text: "Bayad", amount: 60, day: "Dec 12, 2026", time: "9:15 AM", paid: true, method: "Cash" },
        { text: "Tissue", amount: 60, day: "Dec 8, 2026", time: "6:10 PM" }
      ]
    }
  ],
  // cost: the puhunan of one piece. alert: "low stock" from here down. restock: what the + button adds.
  goods: [
    { id: "egg", name: "Egg", price: 10, cost: 8, left: 8, alert: 10, restock: 30, days: 2 },
    { id: "flour", name: "Flour", price: 5, cost: 4, left: 18, alert: 5, restock: 10, days: 9 },
    { id: "crackers", name: "Hard Crackers", price: 6, cost: 5, left: 13, alert: 5, restock: 10, days: 8 },
    { id: "salt", name: "Salt", price: 5, cost: 4, left: 12, alert: 4, restock: 10, days: 12 },
    { id: "sugar", name: "Sugar", price: 5, cost: 4, left: 5, alert: 5, restock: 5, days: 4 },
    { id: "tissue", name: "Tissue", price: 12, cost: 10, left: 9, alert: 3, restock: 12, days: 6 }
  ],
  // Today so far
  drawer: 1860.5,
  sales: 2140,
  itemsSold: 38,
  customers: 21,
  tubo: 486,
  paidWith: { Cash: 1240, GCash: 580, Maya: 100, Utang: 220 },
  // The strip above the tabs: the last sale, so it can be undone
  lastSale: { lines: [{ id: "flour", count: 1 }], method: "Cash" },
  buying: [
    { id: "egg", count: 30, each: 8, bought: false },
    { id: "sugar", count: 5, each: 20, bought: false }
  ]
};

// The closing band's phone: a store that just opened
const newStore = {
  name: "Rosa's Store", people: [], goods: [], drawer: 0, sales: 0, itemsSold: 0, customers: 0, tubo: 0,
  paidWith: { Cash: 0, GCash: 0, Maya: 0, Utang: 0 }, lastSale: null, buying: []
};

function findProduct(id) {
  return store.goods.find(function (product) {
    return product.id === id;
  });
}

function findPerson(name) {
  return store.people.find(function (person) {
    return person.name === name;
  });
}

function findBuying(id) {
  return store.buying.find(function (line) {
    return line.id === id;
  });
}

// Add up one kind of line in a person's history: what they paid, or what they took
function addUp(person, paid) {
  let total = 0;
  person.history.forEach(function (line) {
    if (Boolean(line.paid) === paid) {
      total = total + line.amount;
    }
  });
  return total;
}

function owes(person) {
  return addUp(person, false) - addUp(person, true);
}

function totalUtang(which) {
  let total = 0;
  which.people.forEach(function (person) {
    total = total + owes(person);
  });
  return total;
}

function whoOwes(which) {
  return which.people.filter(function (person) {
    return owes(person) > 0;
  });
}

// The biggest utang first, the paid ones last
function biggestFirst(list) {
  return list.slice().sort(function (a, b) {
    return owes(b) - owes(a);
  });
}

function lowStock(which) {
  return which.goods.filter(function (product) {
    return product.left <= product.alert;
  });
}

// `lines` is a list like [{ id: "egg", count: 2 }]
function totalOf(lines) {
  let total = 0;
  lines.forEach(function (line) {
    total = total + findProduct(line.id).price * line.count;
  });
  return total;
}

function countOf(lines) {
  let count = 0;
  lines.forEach(function (line) {
    count = count + line.count;
  });
  return count;
}

// Write a sale in today's numbers. direction: 1 adds it, -1 takes it back (Undo).
function writeSale(lines, method, direction) {
  const total = totalOf(lines);
  store.sales = store.sales + total * direction;
  store.itemsSold = store.itemsSold + countOf(lines) * direction;
  store.customers = store.customers + direction;
  store.paidWith[method] = store.paidWith[method] + total * direction;
  if (method === "Cash") {
    store.drawer = store.drawer + total * direction;
  }
  lines.forEach(function (line) {
    const product = findProduct(line.id);
    store.tubo = store.tubo + (product.price - product.cost) * line.count * direction;
  });
}

function recordBayad(person, amount, method) {
  person.history.unshift({
    text: "Bayad", amount: amount, day: TODAY, time: "2:05 PM", paid: true, method: method
  });
  if (method === "Cash") {
    store.drawer = store.drawer + amount;
  }
}

function recordUtang(person, text, amount) {
  if (owes(person) === 0) {
    person.since = "Dec 13";
    person.days = "today";
  }
  person.history.unshift({ text: text, amount: amount, day: TODAY, time: "2:05 PM" });
}

// ---------- 2. The screens ----------

function peso(amount) {
  return "₱" + amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// The widgets have no room for cents: ₱2,140
function roundPeso(amount) {
  return "₱" + Math.round(amount).toLocaleString("en-US");
}

// Big amounts have small cents, like in the app: ₱1,860.50
function bigPeso(amount) {
  const parts = peso(amount).split(".");
  return `${parts[0]}<span class="cents">.${parts[1]}</span>`;
}

function peopleOwe(count) {
  return count === 1 ? "1 person owes" : count + " people owe";
}

function items(count) {
  return count === 1 ? "1 item" : count + " items";
}

// "2 × Egg, 1 × Salt"
function sayLines(lines) {
  return lines.map(function (line) {
    return line.count + " × " + findProduct(line.id).name;
  }).join(", ");
}

function icon(name, size) {
  return `<img src="icons/${name}.svg" width="${size}" height="${size}" alt="">`;
}

function photo(id) {
  return `<img class="photo" src="images/products/${id}.webp" alt="">`;
}

// The app's small line marks (24 x 24 drawings)
const marks = {
  back: "M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z",
  next: "M8.6 16.6 13.2 12 8.6 7.4 10 6l6 6-6 6z",
  eye: "M12 4.5C7 4.5 2.7 7.6 1 12c1.7 4.4 6 7.5 11 7.5s9.3-3.1 11-7.5c-1.7-4.4-6-7.5-11-7.5zM12 17a5 5 0 110-10 5 5 0 010 10zm0-8a3 3 0 100 6 3 3 0 000-6z",
  undo: "M12.5 8c-2.6 0-5 1-6.9 2.6L2 7v9h9l-3.6-3.6A8 8 0 0120.1 16l2.4-.8A10.5 10.5 0 0012.5 8z",
  close: "M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z",
  share: "M18 16c-.8 0-1.4.3-2 .8l-7.1-4.1c.1-.2.1-.5.1-.7s0-.5-.1-.7L16 7.2c.5.5 1.2.8 2 .8a3 3 0 10-3-3c0 .2 0 .5.1.7L8 9.8A3 3 0 106 15c.8 0 1.5-.3 2-.8l7.1 4.2-.1.6a3 3 0 103-3z",
  search: "M15.5 14h-.8l-.3-.3A6.5 6.5 0 109.5 16a6.5 6.5 0 004.2-1.6l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0a4.5 4.5 0 110-9 4.5 4.5 0 010 9z",
  people: "M16 11a3 3 0 100-6 3 3 0 000 6zm-8 0a3 3 0 100-6 3 3 0 000 6zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13zm8 0h-1c1.2.8 2 2 2 3.5V19h6v-2.5c0-2.3-4.7-3.5-7-3.5z",
  plus: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z",
  minus: "M19 13H5v-2h14z",
  check: "M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z",
  up: "M4 12l1.4 1.4L11 7.8V20h2V7.8l5.6 5.6L20 12l-8-8z",
  down: "M20 12l-1.4-1.4L13 16.2V4h-2v12.2l-5.6-5.6L4 12l8 8z"
};

function mark(name, size) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${marks[name]}" fill="currentColor"/></svg>`;
}

// A button. action: a name in `taps`. arg: which one (a person, a product, an amount).
// label: only for buttons without words.
function button(className, action, arg, inside, label) {
  const spoken = label ? ` aria-label="${label}"` : "";
  return `<button type="button" class="${className}" data-do="${action}" data-arg="${arg}"${spoken}>${inside}</button>`;
}

// A part of the app that isn't in these phones says so when tapped, instead of doing nothing
function appOnly(className, name, inside) {
  return button(className, "appOnly", name, inside);
}

// Choices side by side, like Cash / GCash / Maya. options: [value, words]
function choices(className, action, options, picked) {
  return options.map(function (option) {
    const on = String(option[0]) === String(picked);
    return `<button type="button" class="${className}${on ? " is-on" : ""}" data-do="${action}" data-arg="${option[0]}" aria-pressed="${on}">${option[1]}</button>`;
  }).join("");
}

function says(pose, words) {
  return `<div class="says"><img src="images/sarry/app-${pose}.webp" width="72" height="72" alt=""><p class="bubble">${words}</p></div>`;
}

function backBar(title, right) {
  return `<div class="back-bar">${button("back", "goBack", "", mark("back", 24), "Back")}<p class="t">${title}</p>${right || ""}</div>`;
}

function tabs(lit) {
  const list = [["home", "Home"], ["utang", "Utang"], ["scan", "Scan"], ["report", "Report"], ["more", "More"]];
  const buttons = list.map(function (tab) {
    if (tab[0] === "scan") {
      return button("tab tab-scan", "go", "scan", `<span class="scan-ring"><span>${icon("scan", 28)}</span></span>Scan`);
    }
    return button(tab[0] === lit ? "tab is-lit" : "tab", "go", tab[0], icon(tab[0], 26) + tab[1]);
  });
  return `<div class="tabs">${buttons.join("")}</div>`;
}

function productCard(action, product) {
  const low = product.left <= product.alert ? "is-low" : "";
  return button("product-card", action, product.id, `${photo(product.id)}<b>${product.name}</b><strong>${peso(product.price)}</strong><small class="${low}">${product.left} left</small>`);
}

function productGrid(action) {
  const cards = store.goods.map(function (product) {
    return productCard(action, product);
  });
  return `<div class="grid">${cards.join("")}</div>`;
}

// One row of a list: a picture, words, and something on the right
function listRow(action, arg, picture, title, words, right) {
  return button("wallet", action, arg, `${picture}<span class="grow"><b>${title}</b>${words ? `<small>${words}</small>` : ""}</span>${right}`);
}

// ---------- The widgets: small Sarry cards for the phone's own home screen ----------
// Also used beside the phone at the top of the page, so they always show the same numbers.

const widgetNames = ["today", "utang", "scan", "low", "expiring"]; // their order on the phone

// Which screen a widget opens
const widgetOpens = { today: "home", utang: "utang", scan: "scan", low: "low" };

const widgets = {
  today: function () {
    const percent = Math.min(100, Math.round(store.sales / 3000 * 100));
    // The last seven days; today is the dark bar at the end
    const bars = [["M", 45], ["T", 60], ["W", 30], ["T", 75], ["F", 50], ["S", 68], ["S", 100]].map(function (day) {
      return `<span><i style="height:${day[1] * 0.3}px"></i>${day[0]}</span>`;
    });
    return `<span class="widget-row"><span><small>Today</small><b>${roundPeso(store.sales)}</b><small>${store.itemsSold} sold · ${percent}%</small></span>
      <span class="ring" style="--percent:${percent}%"><img src="images/sarry/app-counting.webp" width="44" height="44" alt=""></span></span>
      <span class="bars" aria-hidden="true">${bars.join("")}</span>`;
  },
  utang: function () {
    const count = whoOwes(store).length;
    return `<span class="widget-row">${icon("utang", 28)}<span><small>Utang owed</small><b class="is-purple">${roundPeso(totalUtang(store))}</b><small>${count === 1 ? "1 customer" : count + " customers"}</small></span></span>`;
  },
  scan: function () {
    return `<span class="widget-row">${round("white", icon("scan", 26))}<b>Scan to sell</b></span>`;
  },
  low: function () {
    const low = lowStock(store);
    const goods = low.slice(0, 3).map(function (product) {
      const left = product.left === 0 ? "Sold out" : product.left + " left";
      return `<span>${photo(product.id)}${product.name}<em>${left}</em></span>`;
    });
    if (low.length === 0) {
      return "<small>Low stock</small><b class=\"is-small\">Stock is fine</b>";
    }
    return `<small>Low stock · ${low.length}</small><span class="widget-goods">${goods.join("")}</span>`;
  },
  expiring: function () {
    return `<span class="widget-row">${icon("calendar", 28)}<span><small>Expiring soon · 1</small><b class="is-small">4 Hard Crackers</b></span><em>Fri, Dec 18</em></span>`;
  }
};

function round(tint, inside) {
  return `<span class="round is-${tint}">${inside}</span>`;
}

const screens = {
  // The phone's own home screen, before any app is open
  desk: function (phone) {
    const cards = widgetNames.filter(function (name) {
      return phone.widgets.includes(name);
    }).map(function (name) {
      const look = "widget is-" + name + "-widget";
      return name === "expiring" ? appOnly(look, "Expiry dates", widgets.expiring()) : button(look, "go", widgetOpens[name], widgets[name]());
    });
    return `<div class="scroll desk"><p class="desk-clock">9:41<small>Sunday, December 13</small></p>
      <div class="desk-cards">${cards.join("")}</div></div>
      <div class="dock"><i></i><i></i>${button("", "go", "home", `<img src="icons/logo/sarry-app-icon-96.webp" width="54" height="54" alt="">`, "Open Sarry")}<i></i></div>`;
  },
  home: function (phone) {
    const shop = phone.store;
    const low = lowStock(shop).length;
    const owing = whoOwes(shop);

    let greeting = "I counted " + items(low) + " running low.";
    if (shop.goods.length === 0) {
      greeting = "Let's add your products.";
    } else if (low === 0) {
      greeting = "Everything is stocked.";
    }

    // "Hide" covers the amounts, for when someone is looking
    function money(text) {
      return phone.hideMoney ? "₱•••" : text;
    }

    const tiles = [
      { action: "go", arg: "load", icon: "phone", words: "GCash &amp; load", tint: "blue" },
      { action: "go", arg: "low", icon: "restock", words: "Restock", tint: "yellow" },
      { action: "go", arg: "low", icon: "low-stock", words: "Low stock", tint: "red", count: low },
      { action: "appOnly", arg: "Expenses", icon: "expenses", words: "Expenses", tint: "red" },
      { action: "go", arg: "shop", icon: "shopping-list", words: "Buy list", tint: "yellow" },
      { action: "go", arg: "more", icon: "more", words: "All tools", tint: "grey" }
    ].map(function (tile) {
      const count = tile.count ? `<span class="count">${tile.count}</span>` : "";
      return button("tile", tile.action, tile.arg, `<span class="tile-icon is-${tile.tint}">${icon(tile.icon, 23)}</span><span>${tile.words}</span>${count}`);
    }).join("");

    const cards = shop.goods.map(function (product) {
      return productCard("sellOne", product);
    }).join("");

    const goal = Math.min(100, Math.round(shop.sales / 3000 * 100));

    let reminder = "";
    if (owing.length > 0) {
      const biggest = biggestFirst(owing)[0];
      reminder = `<div class="card reminder">${round("purple", icon("utang", 26))}
        <div class="grow"><span class="caps">Biggest utang</span><b>${biggest.name} owes ${peso(owes(biggest))}</b><small>since ${biggest.since} · ${biggest.days}</small></div>
        ${button("open", "openPerson", biggest.name, "Open")}</div>`;
    }

    let strip = "";
    if (shop.lastSale) {
      strip = `<div class="strip"><span>${sayLines(shop.lastSale.lines)}</span>${button("undo", "undoSale", "", mark("undo", 16) + "Undo")}</div>`;
    }

    return `<div class="glow"></div>
      <div class="scroll home-scroll">
        <div class="home-top">
          <div><img src="icons/logo/sarry-logo-light.webp" width="122" height="40" alt="Sarry"><p class="store-name">${shop.name}</p></div>
          ${button("bell", "appOnly", "The alerts list", icon("alerts", 24) + `<i></i>`, "Alerts")}
        </div>
        ${says("counting", `<b>Magandang umaga!</b> ${greeting}`)}
        <div class="search">${appOnly("ph", "Search", mark("search", 19) + "Search item or barcode…")}${button("find", "go", "scan", icon("scan", 18) + "Find")}</div>
        <div class="money-card">
          <div class="between"><span class="caps">Today's cash in drawer</span>${button("glass", "hideMoney", "", mark("eye", 15) + (phone.hideMoney ? "Show" : "Hide"))}</div>
          <div class="between"><strong class="big">${money(bigPeso(shop.drawer))}</strong>${appOnly("glass", "The drawer count", "Drawer count" + mark("next", 15))}</div>
          <div class="halves">
            ${button("half", "go", "report", `<small>Total sales today</small><b>${money(peso(shop.sales))}</b><small>${items(shop.itemsSold)} sold</small>`)}
            ${button("half", "go", "utang", `<small>Utang balance ›</small><b>${money(peso(totalUtang(shop)))}</b><small>${peopleOwe(owing.length)}</small>`)}
          </div>
          <div class="goal"><div class="between"><span>${money(peso(shop.sales))} of ₱3,000.00 goal today</span><span>${goal}%</span></div><div class="goal-bar"><i style="width:${goal}%"></i></div></div>
        </div>
        <div class="tiles">${tiles}</div>
        <div class="between inventory"><span class="caps">Inventory</span><small>Tap a product to sell 1</small></div>
        <div class="grid">${cards}</div>
        ${reminder}
      </div>
      ${strip}
      ${tabs("home")}`;
  },

  utang: function (phone) {
    const owing = whoOwes(store).length;
    const paidUp = store.people.length - owing;

    const shown = biggestFirst(store.people).filter(function (person) {
      if (phone.filter === "paid") {
        return owes(person) === 0;
      }
      return phone.filter === "all"; // nobody is overdue by 30 days in the sample store
    });

    const rows = shown.map(function (person) {
      const balance = owes(person);
      const face = round(person.tint, person.initials);
      if (balance === 0) {
        return `<div class="card person">${button("person-open", "openPerson", person.name, `${face}<span class="grow"><b>${person.name}</b></span><span class="paid">✓ paid</span>`)}</div>`;
      }
      const share = Math.round(addUp(person, true) / addUp(person, false) * 100);
      return `<div class="card person">
        ${button("person-open", "openPerson", person.name, `${face}<span class="grow">
          <span class="between"><b>${person.name}</b><strong>${peso(balance)}</strong></span>
          <small>since ${person.since} · ${person.days}</small>
          <span class="share"><i><i style="width:${share}%"></i></i><small>${share}% paid</small></span></span>`)}
        ${button("round is-blue chat", "remind", person.name, icon("remind", 22), "Remind " + person.name)}</div>`;
    }).join("");

    return `<div class="glow is-purple"></div>
      <div class="scroll tab-page">
        <p class="page-title">Utang</p>
        <div class="money-card is-purple"><span class="caps">Utang outside</span><strong class="big">${bigPeso(totalUtang(store))}</strong><span class="with-mark">${mark("people", 16)}${peopleOwe(owing)} the store</span></div>
        <div class="search">${appOnly("ph", "Search", mark("search", 19) + "Search or add a name…")}</div>
        <div class="chips">${choices("chip", "filter", [["all", `All (${store.people.length})`], ["overdue", "Overdue 30d+ (0)"], ["paid", `Paid up (${paidUp})`]], phone.filter)}</div>
        ${rows || `<p class="hint is-empty">Nobody here.</p>`}
        <p class="hint with-mark">${icon("remind", 18)}<span>Tap the chat button on a person to send a polite reminder by SMS or chat.</span></p>
      </div>
      ${tabs("utang")}`;
  },

  person: function (phone) {
    const person = findPerson(phone.person);
    const balance = owes(person);

    // A new day gets its own small title
    let lastDay = "";
    const history = person.history.map(function (line, index) {
      const dayTitle = line.day === lastDay ? "" : `<p class="caps day-title">${line.day}</p>`;
      lastDay = line.day;
      let look = "entry";
      if (line.paid) {
        look = look + " is-paid";
      }
      if (index === 0 && phone.showNew) { // just added: it glows for a moment
        look = look + " is-new";
      }
      return `${dayTitle}<div class="${look}"><span class="arrow">${mark(line.paid ? "down" : "up", 14)}</span>
        <div class="card"><p class="between"><span>${line.text}</span><strong>${line.paid ? "−" : ""}${peso(line.amount)}</strong></p>
        <small>${line.time}${line.method ? `<em>${line.method}</em>` : ""}</small></div></div>`;
    }).join("");

    let main = `<p class="btn is-done">✓ Paid up</p>`;
    let online = "";
    if (balance > 0) {
      main = button("btn is-green is-big", "sheet", "bayad", `<span class="disc">${icon("cash", 20)}</span>Bayad`);
      online = button("btn is-blue-line", "sheet", "online", icon("qr", 22) + "Pay online");
    }

    return `${backBar(person.name)}
      <div class="scroll under-bar">
        <div class="money-card is-purple">
          <span class="caps">${balance > 0 ? "Still owes" : "All paid"}</span><strong class="big">${bigPeso(balance)}</strong>
          <p>took ${peso(addUp(person, false))} · paid ${peso(addUp(person, true))}</p>
          <p>${balance > 0 ? `Owing since ${person.since}, 2026 (${person.days})` : "Nothing owed"}</p>
          ${appOnly("glass is-tall", "Sharing", mark("share", 18) + "Share utang summary")}
        </div>
        ${main}
        <div class="two">${online}${button("btn is-purple-line", "sheet", "take", mark("plus", 20) + "Add utang")}</div>
        <p class="caps history-title">History</p>
        ${history}
      </div>`;
  },

  scan: function (phone) {
    const basket = phone.basket;
    const isPrice = phone.scanMode === "price" && !phone.counter;
    const shownId = isPrice ? phone.lastChecked : phone.lastScanned;

    let camera = `<span class="aim">${icon("scan", 54)}</span><b>Scan the first item.</b><small>Tap here to scan</small>`;
    let note = isPrice ? "Check a price without selling it." : phone.scanNote;
    if (shownId !== "") {
      const product = findProduct(shownId);
      camera = `<span class="found">${photo(product.id)}<i>${mark("check", 16)}</i></span><b>${product.name}</b><small>Tap to scan the next item</small>`;
      if (isPrice) {
        note = `${product.name} · ${peso(product.price)} · ${product.left} left`;
      }
    }

    // The newest item on top
    const lines = basket.slice().reverse().map(function (line) {
      const product = findProduct(line.id);
      return `<div class="basket-line"><span>${line.count} × ${product.name}</span><b>${peso(product.price * line.count)}</b>${button("take-off", "takeOff", line.id, mark("close", 18), "Take " + product.name + " off the list")}</div>`;
    }).join("");

    // Nothing scanned yet: these buttons are grey and say so when tapped
    const off = basket.length === 0 ? " is-off" : "";

    let finish = "";
    let top = "";
    let modes = "";
    if (phone.counter) {
      top = `<div class="back-bar"><p class="t">Counter Mode</p>${button("exit", "sheet", "exit", icon("pin-lock", 20) + "Exit")}</div>`;
      finish = button("btn is-green" + off, "nextCustomer", "", "Next customer");
    } else {
      top = backBar("Scan to Sell");
      modes = `<div class="modes">${choices("mode", "scanMode", [["sell", icon("sell", 20) + "Sell"], ["price", icon("price-check", 20) + "Price check"]], phone.scanMode)}</div>`;
      finish = button("btn is-purple" + off, "sheet", "whose", `<span class="disc">${icon("utang", 18)}</span>Utang`)
        + button("btn is-green" + off, "finishSale", "", `<span class="disc">${icon("receipts", 18)}</span>Done`);
    }

    let list = "";
    if (!isPrice) {
      list = `<div class="card basket">
          <div class="between"><span><small>This customer</small><b>${items(countOf(basket))}</b></span><strong>${peso(totalOf(basket))}</strong></div>
          <div class="basket-lines">${lines || `<p class="hint">What you scan is listed here.</p>`}</div>
          <div class="three">
            ${button("btn is-small is-blue-line", "sheet", "pick", icon("catalogue", 18) + "Pick")}
            ${button("btn is-small is-green-line" + off, "again", "", "+1 again")}
            ${button("btn is-small is-grey-line" + off, "undoScan", "", mark("undo", 16) + "Undo")}
          </div>
          <div class="two">${finish}</div>
        </div>`;
    }

    return `${top}
      <div class="scroll under-bar">
        ${modes}
        ${button("camera", "scanNext", "", camera)}
        <p class="note">${note}</p>
        ${list}
      </div>`;
  },

  sold: function (phone) {
    const receipt = phone.receipt;
    const total = totalOf(receipt.lines);

    const lines = receipt.lines.map(function (line) {
      const product = findProduct(line.id);
      return `<p class="between"><span>${line.count} × ${product.name}</span><span>${peso(product.price * line.count)}</span></p>`;
    }).join("");

    let cashPart = "";
    if (receipt.method === "Cash") {
      // Only bills that are enough
      const bills = [[total, "Sakto"], [50, "₱50"], [100, "₱100"], [200, "₱200"], [500, "₱500"], [1000, "₱1k"]].filter(function (bill) {
        return bill[0] >= total;
      });
      const change = receipt.gave - total;
      // The fewest bills and coins for the sukli
      let rest = change;
      let coins = "";
      [500, 200, 100, 50, 20, 10, 5, 1].forEach(function (coin) {
        while (rest >= coin) {
          coins = coins + `<i>₱${coin}</i>`;
          rest = rest - coin;
        }
      });
      cashPart = `<small class="middle">Customer gave</small>
        <div class="pills">${choices("chip", "gave", bills, receipt.gave)}</div>
        <div class="sukli"><p class="between"><span>Sukli</span><strong>${peso(change)}</strong></p><p class="coins">${coins}</p></div>`;
    }

    return `<div class="scroll sold-page">
      <div class="receipt"><span class="sold-check">${mark("check", 34)}</span>
        <p class="sold-title">Sold</p>
        <div class="receipt-lines">${lines}</div>
        <p class="between total"><span>Total</span><strong>${peso(total)}</strong></p>
        <small class="middle">Paid by</small>
        <div class="pills">${choices("chip", "payWith", [["Cash", "Cash"], ["GCash", "GCash"], ["Maya", "Maya"]], receipt.method)}</div>
        ${cashPart}
      </div>
      <div class="two">${appOnly("btn is-white", "Sharing the receipt", mark("share", 18) + "Share")}${button("btn is-green", "soldDone", "", "Done")}</div>
    </div>`;
  },

  report: function () {
    const colors = { Cash: "#1b7f4b", GCash: "#1e6fd9", Maya: "#a86ce4", Utang: "#e8710a" };
    let bar = "";
    let legend = "";
    Object.keys(colors).forEach(function (way) {
      const share = Math.round(store.paidWith[way] / store.sales * 100);
      bar = bar + `<i style="width:${share}%;background:${colors[way]}"></i>`;
      legend = legend + `<div><small><i style="background:${colors[way]}"></i>${way} · ${share}%</small><b>${peso(store.paidWith[way])}</b></div>`;
    });
    const margin = (store.tubo / store.sales * 100).toFixed(1);

    return `<div class="glow"></div>
      <div class="scroll tab-page">
        <p class="page-title">Sales Report</p>
        <div class="seg"><span class="is-on">Today</span>${appOnly("", "The 7-day report", "7 days")}${appOnly("", "The 30-day report", "30 days")}</div>
        <p class="hint">Sunday, December 13</p>
        ${says("investigating", `I checked today: ${items(store.itemsSold)} sold, ${peso(store.tubo)} tubo so far.`)}
        <div class="money-card">
          <div class="between"><span class="with-mark caps"><span class="disc">${icon("cash", 17)}</span>Net tubo</span><span class="glass">${margin}% margin</span></div>
          <strong class="big">${bigPeso(store.tubo)}</strong><p>after ₱60.00 expenses</p>
          <div class="two">
            <div class="glass-box"><small>Total sales</small><b>${peso(store.sales)}</b><small>${items(store.itemsSold)} · ${store.customers} sales</small></div>
            <div class="glass-box"><small>Cash in drawer</small><b>${peso(store.drawer)}</b><small>Without utang &amp; e-wallet</small></div>
          </div>
        </div>
        <div class="card how-paid"><b>How customers paid</b><div class="paid-bar">${bar}</div><div class="legend">${legend}</div></div>
        ${appOnly("card link-row", "The monthly report", icon("calendar", 24) + `<b class="grow">See the month</b>` + mark("next", 20))}
      </div>
      ${tabs("report")}`;
  },

  low: function () {
    const low = lowStock(store);
    const rows = low.map(function (product) {
      return `<div class="card low-row"><div class="grow"><b>${product.name}</b><small><em>${product.left} left</em> · alert at ${product.alert}</small><small>at this speed, about ${product.days} days left</small></div>
        ${button("btn is-small is-green", "restock", product.id, `<span class="disc">${icon("restock", 18)}</span>+${product.restock}`, `Restock ${product.name}, add ${product.restock}`)}</div>`;
    }).join("");

    let restockAll = "";
    let hint = "";
    if (low.length > 0) {
      restockAll = button("btn is-green is-wide", "restockAll", "", `<span class="disc">${icon("restock", 20)}</span>Restock all low (${low.length})`);
      hint = `<p class="hint">Tap the green + button to add the amount it shows at once.</p>`;
    }

    return `${backBar("Low Stock")}
      <div class="scroll under-bar">
        <div class="side-by-side">${restockAll}${appOnly("btn is-blue-line", "Sharing the list", mark("share", 18) + "Share")}</div>
        ${says("counting", low.length === 0 ? "Everything is stocked." : `I counted ${items(low.length)} running low.`)}
        ${hint}
        ${rows}
        ${button("btn is-green-line", "go", "shop", icon("shopping-list", 20) + "Shopping list")}
      </div>`;
  },

  shop: function () {
    let total = 0;
    let left = 0;
    store.buying.forEach(function (line) {
      total = total + line.count * line.each;
      if (!line.bought) {
        left = left + 1;
      }
    });
    const bought = store.buying.length - left;

    const rows = store.buying.map(function (line) {
      const product = findProduct(line.id);
      return `<div class="card buy-row${line.bought ? " is-bought" : ""}">
        <button type="button" class="tick" data-do="tick" data-arg="${line.id}" aria-pressed="${line.bought}" aria-label="${product.name}, bought"><i>${line.bought ? mark("check", 16) : ""}</i></button>
        ${photo(line.id)}
        <div class="grow"><b>${product.name}</b><small>${product.left} on the shelf</small><small class="each">${peso(line.each)} each</small></div>
        ${button("step", "less", line.id, mark("minus", 20), "Less " + product.name)}<strong>${line.count}</strong>${button("step is-more", "more", line.id, mark("plus", 20), "More " + product.name)}</div>`;
    }).join("");

    let last = appOnly("btn is-blue-line", "Sharing the list", mark("share", 18) + "Share list");
    if (bought > 0) {
      last = button("btn is-green is-big", "stockBought", "", `Add bought items to stock (${bought})`);
    }

    return `${backBar("Shopping list", appOnly("past", "The list of past trips", icon("history", 18) + "Past trips"))}
      <div class="scroll under-bar">
        ${says("shopping", `<b class="is-ink">Your shopping list</b><br>Tick what you bought, then add it to your stock.`)}
        <div class="money-card is-row"><span class="spend-disc">${icon("shopping-list", 30)}</span><div><span class="caps">Total to spend</span><strong class="big">${bigPeso(total)}</strong><p>${items(left)} left to buy</p></div></div>
        <div class="three shop-nav">
          ${appOnly("is-blue", "The list of past trips", icon("history", 22) + "Past trips")}
          ${appOnly("is-green", "The product list", icon("catalogue", 22) + "Products")}
          ${button("is-red", "go", "low", icon("low-stock", 22) + "Low stock")}
        </div>
        ${rows || `<p class="hint is-empty">The list is empty.</p>`}
        ${last}
      </div>`;
  },

  load: function () {
    const next = mark("next", 20);
    function wallet(image, name, amount, tint, low) {
      return listRow("appOnly", "Opening " + name, round(tint, icon(image, 26)), name, low, `<strong class="${low ? "is-low" : ""}">${amount}</strong>${next}`);
    }
    function entry(image, tint, words, small, drawer) {
      return `<div class="wallet">${round(tint, icon(image, 24))}<span class="grow"><b>${words}</b><small>${small}</small></span><strong>${drawer}</strong></div>`;
    }

    return `${backBar("GCash &amp; load")}
      <div class="scroll under-bar">
        <p class="group">Wallets</p>
        <div class="card">
          ${wallet("wallet-gcash", "GCash", "₱2,850.00", "blue", "")}
          ${wallet("wallet-maya", "Maya", "₱600.00", "green", "")}
          ${listRow("appOnly", "Adding a wallet", round("grey", icon("wallet-custom", 26)), "Add a wallet", "GoTyme, ShopeePay, a bank, or your own name", next)}
        </div>
        <p class="group">Load</p>
        <div class="card">
          ${wallet("load-globe", "Globe", "₱420.00", "purple", "")}
          ${wallet("load-smart", "Smart", "₱80.00", "yellow", "Low: under ₱100.00")}
        </div>
        <div class="seg"><span class="is-on">Today</span>${appOnly("", "The 7-day list", "7 days")}${appOnly("", "The 30-day list", "30 days")}</div>
        <div class="card earned"><div><small>You earned</small><b class="is-green">₱45.00</b></div><div><small>Drawer</small><b>+₱1,265.00</b></div></div>
        <div class="card">
          ${entry("wallet-gcash", "blue", "Cash-in · ₱1,000.00", "4:42 PM · You earn ₱20.00", "+₱1,020.00")}
          ${entry("phone", "blue", "Load · ₱100.00", "3:10 PM · You earn ₱5.00", "+₱105.00")}
          ${entry("wallet-gcash", "yellow", "Cash-out · ₱500.00", "11:25 AM · You earn ₱10.00", "+₱140.00")}
        </div>
      </div>`;
  },

  more: function () {
    const next = mark("next", 20);
    function row(action, arg, image, title, words) {
      return listRow(action, arg, icon(image, 28), title, words, next);
    }

    return `<div class="scroll tab-page is-more">
        <div class="card store-card">
          <div class="with-mark"><span class="store-icon">${icon("home", 30)}</span><div><b>${store.name}</b><small>Sarry · offline, on this phone</small></div></div>
          <div class="stats">
            <div><small>Sales today</small><b class="is-green">${peso(store.sales)}</b></div>
            <div><small>Utang</small><b class="is-purple">${peso(totalUtang(store))}</b></div>
            <div><small>Drawer cash</small><b>${peso(store.drawer)}</b></div>
          </div>
          <div class="two">${button("store-button", "sheet", "settings", icon("settings", 20) + "Settings")}${appOnly("store-button", "Lock &amp; PIN", icon("pin-lock", 20) + "Lock &amp; PIN")}</div>
        </div>
        <p class="caps group">Money</p>
        <div class="card">
          ${row("go", "load", "wallet-coins", "Wallets", "What GCash, Maya and the load SIM have now")}
          ${row("appOnly", "Expenses", "expenses", "Expenses", "What the store spent")}
          ${row("appOnly", "The monthly report", "calendar", "Monthly report", "This month vs last month")}
        </div>
        <p class="caps group">Products</p>
        <div class="card">
          ${row("go", "shop", "shopping-list", "Shopping list", "What to buy from the supplier")}
          ${row("appOnly", "Printing labels", "scan", "Print labels", "Barcodes for items without one")}
        </div>
        <p class="caps group">Safety &amp; helpers</p>
        <div class="card">
          ${row("appOnly", "Backup", "backup", "Backup &amp; restore", "Save everything to a file, restore it")}
          ${row("counterMode", "", "counter", "Counter Mode", "Helpers can only sell")}
        </div>
      </div>
      ${tabs("more")}`;
  }
};

// The sheets that slide up from the bottom. Each one gives back its title and what's inside.
const sheets = {
  bayad: function (phone) {
    const balance = owes(findPerson(phone.person));
    const amounts = [50, 100, 200].filter(function (amount) {
      return amount < balance;
    }).map(function (amount) {
      return button("btn is-green-line", "pay", amount, "₱" + amount);
    }).join("");
    return {
      title: "Bayad",
      inside: `<p>Owes <b>${peso(balance)}</b></p>
        <div class="pills is-left">${choices("chip", "bayadWith", [["Cash", "Cash"], ["GCash", "GCash"], ["Maya", "Maya"]], phone.bayadWith)}</div>
        <p class="hint">How much did they pay?</p>
        <div class="amounts">${amounts}${button("btn is-green", "pay", balance, "All ₱" + balance.toLocaleString("en-US"))}</div>`
    };
  },
  received: function (phone) {
    const person = findPerson(phone.person);
    const balance = owes(person);
    const share = Math.round(addUp(person, true) / addUp(person, false) * 100);
    return {
      title: "Bayad received",
      inside: `<span class="big-check">${mark("check", 28)}</span><p class="middle"><b>${person.name}</b></p>
        <p class="between"><span>Before</span><b>${peso(balance + phone.lastBayad)}</b></p>
        <p class="between"><span>Paid · ${phone.bayadWith}</span><b class="is-green">−${peso(phone.lastBayad)}</b></p>
        <p class="between still"><span>Still owes</span><strong>${peso(balance)}</strong></p>
        <div class="share-bar"><i style="width:${share}%"></i></div><p class="hint is-right">${share}% of the utang paid</p>
        ${button("btn is-green is-big", "closeSheet", "", "Done")}`
    };
  },
  online: function (phone) {
    return {
      title: "Pay online",
      inside: `<p class="middle">${icon("qr", 96)}</p>
        <p class="middle">Your own GCash or Maya QR shows here, with <b>${peso(owes(findPerson(phone.person)))}</b> already in it.</p>
        ${button("btn is-green is-big", "payOnline", "", "They paid")}`
    };
  },
  take: function () {
    return { title: "Add utang", inside: `<p class="hint">What did they take?</p>${productGrid("takeOnUtang")}` };
  },
  pick: function () {
    return { title: "What are they buying?", inside: productGrid("pick") };
  },
  whose: function (phone) {
    const rows = store.people.map(function (person) {
      const balance = owes(person) > 0 ? "owes " + peso(owes(person)) : "paid up";
      return listRow("putOnUtang", person.name, round(person.tint, person.initials), person.name, "", `<small>${balance}</small>`);
    }).join("");
    return { title: `Put ${peso(totalOf(phone.basket))} on whose utang?`, inside: rows };
  },
  remind: function (phone) {
    const person = findPerson(phone.person);
    return {
      title: "Remind " + person.name,
      inside: `<p class="sms-text">Hi ${person.name}! Paalala lang po: your utang at the store is ${peso(owes(person))}. You can pay in cash, or by GCash / Maya. Salamat po!</p>
        ${button("btn is-green is-big", "sendReminder", "", "Send")}`
    };
  },
  settings: function (phone) {
    return {
      title: "Settings",
      inside: `<p class="hint">Theme</p><div class="seg">${choices("", "look", [["light", "Light"], ["dark", "Dark"]], phone.look)}</div>
        <p class="hint">Text size</p><div class="seg">${choices("", "textSize", [["0.9", "Small"], ["1", "Normal"], ["1.15", "Large"], ["1.3", "Extra large"]], phone.textSize)}</div>
        ${button("btn is-green is-big", "closeSheet", "", "Done")}`
    };
  },
  exit: function () {
    return {
      title: "Leave Counter Mode?",
      inside: `<p class="middle">${icon("pin-lock", 72)}</p>
        <p class="middle">In the app, leaving needs the owner's PIN, so a helper can't open reports, tubo or utang.</p>
        ${button("btn is-green is-big", "ownerMode", "", "I'm the owner")}`
    };
  }
};

// ---------- 3. The taps ----------

// Take one piece off the shelf. Gives back false (and says so) when there is nothing left.
function takeOneFromStock(phone, product) {
  if (product.left === 0) {
    phone.toast(product.name + " is OUT of stock in the app. Not sold.");
    return false;
  }
  product.left = product.left - 1;
  return true;
}

// A scan sells one piece at once and puts it on this customer's list
function scanProduct(phone, id) {
  const product = findProduct(id);
  if (!takeOneFromStock(phone, product)) {
    return;
  }
  const line = phone.basket.find(function (one) {
    return one.id === id;
  });
  if (line) {
    line.count = line.count + 1;
  } else {
    phone.basket.push({ id: id, count: 1 });
  }
  phone.lastScanned = id;
  phone.scanNote = `Sold 1 × ${product.name} · ${product.left} left`;
}

// Take pieces off this customer's list and put them back on the shelf
function unscan(phone, id, count) {
  const product = findProduct(id);
  product.left = product.left + count;
  phone.basket.forEach(function (line) {
    if (line.id === id) {
      line.count = line.count - count;
    }
  });
  phone.basket = phone.basket.filter(function (line) {
    return line.count > 0;
  });
  // +1 again and Undo work on the last item that's still on the list
  const stillThere = phone.basket.some(function (line) {
    return line.id === phone.lastScanned;
  });
  if (!stillThere) {
    const last = phone.basket[phone.basket.length - 1];
    phone.lastScanned = last ? last.id : "";
  }
  phone.scanNote = "Undone: " + product.name;
}

function emptyBasket(phone) {
  phone.basket = [];
  phone.lastScanned = "";
  phone.scanNote = "Ready for the next customer.";
}

// Every tap. Each one changes the store or the phone; the phones are drawn again after it.
const taps = {
  go: function (phone, where) {
    phone.goTo(where);
  },
  goBack: function (phone) {
    phone.goBack();
  },
  appOnly: function (phone, name) {
    phone.toast(name + " is in the real app, not on this page.");
  },
  sheet: function (phone, name) {
    phone.sheet = name;
  },
  closeSheet: function (phone) {
    phone.sheet = "";
  },

  // Home
  hideMoney: function (phone) {
    phone.hideMoney = !phone.hideMoney;
  },
  sellOne: function (phone, id) {
    const product = findProduct(id);
    if (takeOneFromStock(phone, product)) {
      store.lastSale = { lines: [{ id: id, count: 1 }], method: "Cash" };
      writeSale(store.lastSale.lines, "Cash", 1);
      phone.toast(`Sold 1 × ${product.name} · ${product.left} left`);
    }
  },
  undoSale: function (phone) {
    const sale = store.lastSale;
    sale.lines.forEach(function (line) {
      findProduct(line.id).left = findProduct(line.id).left + line.count;
    });
    writeSale(sale.lines, sale.method, -1);
    store.lastSale = null;
    phone.toast("Undone: " + sayLines(sale.lines));
  },

  // Utang
  filter: function (phone, which) {
    phone.filter = which;
  },
  openPerson: function (phone, name) {
    phone.person = name;
    phone.goTo("person");
  },
  remind: function (phone, name) {
    phone.person = name;
    phone.sheet = "remind";
  },
  sendReminder: function (phone) {
    phone.sheet = "";
    phone.toast("In the app, this opens your SMS or chat with the message ready.");
  },
  bayadWith: function (phone, method) {
    phone.bayadWith = method;
  },
  pay: function (phone, amount) {
    phone.lastBayad = Number(amount);
    recordBayad(findPerson(phone.person), phone.lastBayad, phone.bayadWith);
    phone.sheet = "received";
    phone.showNew = true;
  },
  payOnline: function (phone) {
    phone.bayadWith = "GCash";
    taps.pay(phone, owes(findPerson(phone.person)));
  },
  takeOnUtang: function (phone, id) {
    const product = findProduct(id);
    if (takeOneFromStock(phone, product)) {
      writeSale([{ id: id, count: 1 }], "Utang", 1);
      recordUtang(findPerson(phone.person), product.name, product.price);
      phone.sheet = "";
      phone.showNew = true;
      phone.toast(`${peso(product.price)} added to ${phone.person}'s utang.`);
    }
  },

  // Scan to Sell and Counter Mode
  scanMode: function (phone, mode) {
    phone.scanMode = mode;
  },
  scanNext: function (phone) {
    const order = ["egg", "tissue", "crackers", "flour", "salt", "sugar"];
    const id = order[phone.nextScan % order.length];
    phone.nextScan = phone.nextScan + 1;
    if (phone.scanMode === "price" && !phone.counter) {
      phone.lastChecked = id;
    } else {
      scanProduct(phone, id);
    }
  },
  pick: function (phone, id) {
    phone.sheet = "";
    scanProduct(phone, id);
  },
  again: function (phone) {
    scanProduct(phone, phone.lastScanned);
  },
  undoScan: function (phone) {
    unscan(phone, phone.lastScanned, 1);
  },
  takeOff: function (phone, id) {
    const line = phone.basket.find(function (one) {
      return one.id === id;
    });
    unscan(phone, id, line.count);
  },
  finishSale: function (phone) {
    phone.receipt = { lines: phone.basket, method: "Cash", gave: totalOf(phone.basket), isNew: true };
    emptyBasket(phone);
    phone.goTo("sold");
  },
  payWith: function (phone, method) {
    phone.receipt.method = method;
  },
  gave: function (phone, amount) {
    phone.receipt.gave = Number(amount);
  },
  soldDone: function (phone) {
    if (phone.receipt.isNew) {
      phone.receipt.isNew = false;
      writeSale(phone.receipt.lines, phone.receipt.method, 1);
      store.lastSale = { lines: phone.receipt.lines, method: phone.receipt.method };
    }
    phone.startOver("home");
  },
  putOnUtang: function (phone, name) {
    const total = totalOf(phone.basket);
    writeSale(phone.basket, "Utang", 1);
    recordUtang(findPerson(name), sayLines(phone.basket), total);
    emptyBasket(phone);
    phone.person = name;
    phone.showNew = true;
    phone.startOver("utang");
    phone.goTo("person");
    phone.toast(`${peso(total)} added to ${name}'s utang.`);
  },
  counterMode: function (phone) {
    phone.setCounter(true);
  },
  ownerMode: function (phone) {
    phone.setCounter(false);
  },
  nextCustomer: function (phone) {
    const total = totalOf(phone.basket);
    writeSale(phone.basket, "Cash", 1);
    store.lastSale = { lines: phone.basket, method: "Cash" };
    emptyBasket(phone);
    phone.toast(`Sold, ${peso(total)}`);
  },

  // Low stock and the shopping list
  restock: function (phone, id) {
    const product = findProduct(id);
    product.left = product.left + product.restock;
    phone.toast(`Restocked ${product.name} +${product.restock}`);
  },
  restockAll: function (phone) {
    const low = lowStock(store);
    low.forEach(function (product) {
      product.left = product.left + product.restock;
    });
    phone.toast(`Restocked ${items(low.length)}`);
  },
  tick: function (phone, id) {
    const line = findBuying(id);
    line.bought = !line.bought;
  },
  less: function (phone, id) {
    const line = findBuying(id);
    line.count = Math.max(1, line.count - 1);
  },
  more: function (phone, id) {
    const line = findBuying(id);
    line.count = line.count + 1;
  },
  stockBought: function (phone) {
    const bought = store.buying.filter(function (line) {
      return line.bought;
    });
    bought.forEach(function (line) {
      findProduct(line.id).left = findProduct(line.id).left + line.count;
    });
    store.buying = store.buying.filter(function (line) {
      return !line.bought;
    });
    phone.toast(`${items(bought.length)} added to stock`);
  },

  // Settings
  look: function (phone, look) {
    phone.look = look;
  },
  textSize: function (phone, size) {
    phone.textSize = size;
  }
};

// ---------- 4. Starting the phones ----------

const phones = [];

const screenNames = {
  desk: "its home screen widgets",
  home: "Home", utang: "Utang", person: "Aling Nena's utang", scan: "Scan to Sell", sold: "a finished sale",
  report: "Sales Report", low: "Low Stock", shop: "Shopping list", load: "GCash and load", more: "More"
};

// After any change: every phone and both notebooks show the new numbers
function drawEverything() {
  phones.forEach(function (phone) {
    phone.draw();
  });
  drawNotebooks();
  drawWidgets();
}

function startPhone(frame) {
  const glass = frame.querySelector(".screen");
  const isPreview = frame.dataset.phone === "new";

  glass.innerHTML = `<div class="app"><div class="status" aria-hidden="true">9:41<i></i></div><div class="view"></div><p class="toast"></p></div><p class="for-screen-readers" role="status"></p>`;
  const app = glass.querySelector(".app");
  const view = glass.querySelector(".view");
  const toast = glass.querySelector(".toast");
  const spoken = glass.querySelector("[role='status']");
  let toastTimer = 0;

  // The first phone is ready for the keyboard at once. The others are one stop each until they're
  // used, so the Tab key doesn't have to pass 60 buttons to get down the page.
  let awake = frame.classList.contains("hero-phone");

  const phone = {
    store: isPreview ? newStore : store,
    screen: isPreview ? "home" : frame.dataset.phone,
    trail: [], // the screens "back" goes through
    sheet: "", // the open sheet's name
    drawnSheet: "", // the sheet in the last drawing, so it slides up only once
    move: "", // how the next drawing comes in
    look: "light",
    textSize: "1",
    hideMoney: false,
    filter: "all",
    person: "Aling Nena",
    showNew: false,
    bayadWith: "Cash",
    lastBayad: 0,
    counter: false,
    widgets: ["today", "utang", "scan", "low"], // on the phone's home screen
    scanMode: "sell",
    basket: [],
    lastScanned: "",
    lastChecked: "",
    nextScan: 0,
    scanNote: "Every scan sells 1 and takes it off your stock.",
    // The 10 AM phone starts on a sale that's already in today's numbers
    receipt: {
      lines: [{ id: "egg", count: 2 }, { id: "tissue", count: 2 }, { id: "flour", count: 1 }],
      method: "Cash", gave: 50, isNew: false
    },

    goTo: function (where) {
      phone.sheet = "";
      if (where !== phone.screen) {
        phone.trail.push(phone.screen);
        phone.screen = where;
        phone.move = ["home", "utang", "report", "more"].includes(where) ? "fade" : "from-right";
      }
    },
    goBack: function () {
      phone.screen = phone.trail.pop() || "home";
      phone.move = "from-left";
    },
    startOver: function (where) {
      phone.trail = [];
      phone.sheet = "";
      phone.screen = where;
      phone.move = "fade";
    },
    setCounter: function (on) {
      phone.counter = on;
      phone.startOver(on ? "scan" : "home");
    },

    hideToast: function () {
      clearTimeout(toastTimer);
      toast.classList.remove("is-shown");
    },
    toast: function (words) {
      toast.innerHTML = words;
      spoken.textContent = toast.textContent;
      toast.classList.add("is-shown");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(phone.hideToast, 2600);
    },

    draw: function () {
      // Drawing replaces every button, so remember the one the keyboard was on
      const focused = view.contains(document.activeElement) ? document.activeElement : null;
      const focusedDo = focused ? focused.dataset.do : "";
      const focusedArg = focused ? focused.dataset.arg : "";
      const oldScroll = view.querySelector(".scroll");
      const scrolled = oldScroll && phone.move === "" ? oldScroll.scrollTop : 0;
      const sheetIsNew = phone.sheet !== "" && phone.sheet !== phone.drawnSheet;

      let html = screens[phone.screen](phone);
      if (phone.sheet !== "") {
        const sheet = sheets[phone.sheet](phone);
        html = html + `<button type="button" class="shade" data-do="closeSheet" data-arg="" tabindex="-1" aria-label="Close"></button>
          <div class="sheet${sheetIsNew ? " is-new" : ""}" role="dialog" aria-label="${sheet.title}">
          <div class="sheet-top"><b>${sheet.title}</b>${button("sheet-close", "closeSheet", "", "Close")}</div>${sheet.inside}</div>`;
      }
      view.innerHTML = html;
      view.className = "view " + phone.move;
      app.classList.toggle("is-dark", phone.look === "dark");
      app.classList.toggle("is-desk", phone.screen === "desk");
      app.style.setProperty("--size", phone.textSize);

      const scroll = view.querySelector(".scroll");
      scroll.scrollTop = scrolled;
      phone.move = "";
      phone.drawnSheet = phone.sheet;
      phone.showNew = false;

      const buttons = Array.from(view.querySelectorAll("button"));
      if (!awake) {
        buttons.forEach(function (one) {
          one.tabIndex = -1;
        });
      }
      if (phone.sheet !== "") {
        // The screen behind an open sheet can't be reached
        Array.from(view.children).forEach(function (part) {
          part.inert = !part.matches(".sheet, .shade");
        });
      }
      if (focused) {
        const same = buttons.find(function (one) {
          return one.dataset.do === focusedDo && one.dataset.arg === focusedArg && !one.closest("[inert]");
        });
        const inSheet = view.querySelector(".sheet button:not(.sheet-close)");
        (sheetIsNew ? inSheet : same || inSheet || buttons[0]).focus({ preventScroll: true });
      }
    },

    wake: function () {
      frame.classList.add("is-used");
      if (!awake) {
        awake = true;
        glass.removeAttribute("tabindex");
        view.querySelectorAll("button:not(.shade)").forEach(function (one) {
          one.removeAttribute("tabindex");
        });
      }
    }
  };

  // The app is drawn 360 points wide, like on a real phone, then scaled to fit the frame
  function fit() {
    const scale = glass.clientWidth / 360;
    if (scale > 0) {
      app.style.transform = `scale(${scale})`;
      app.style.height = glass.clientHeight / scale + "px";
    }
  }
  new ResizeObserver(fit).observe(glass);
  fit();

  if (isPreview) {
    // The closing band's phone only shows the name you type; tapping it goes to the name
    glass.setAttribute("aria-hidden", "true");
    glass.addEventListener("click", function () {
      document.querySelector(".store-sign input").focus();
    });
  } else {
    const name = "The Sarry app, showing " + screenNames[phone.screen];
    glass.setAttribute("role", "group");
    glass.setAttribute("aria-label", awake ? name : name + ". Press Enter to use it.");
    if (!awake) {
      glass.tabIndex = 0;
    }
    glass.addEventListener("keydown", function (event) {
      if (event.target === glass && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        phone.wake();
        view.querySelector("button").focus({ preventScroll: true });
      }
      if (event.key === "Escape" && phone.sheet !== "") {
        phone.sheet = "";
        phone.draw();
      }
    });
    view.addEventListener("click", function (event) {
      phone.wake();
      phone.hideToast();
      const tapped = event.target.closest("button");
      if (!tapped) {
        // Nothing there: show for a moment where you can tap
        view.classList.remove("show-taps");
        void view.offsetWidth; // makes the browser start the animation again
        view.classList.add("show-taps");
        return;
      }
      if (tapped.classList.contains("is-off")) {
        phone.toast("Scan the first item.");
        return;
      }
      taps[tapped.dataset.do](phone, tapped.dataset.arg);
      drawEverything();
    });
  }

  frame.sarry = phone; // so the switches further down can reach it
  phones.push(phone);
  phone.draw();
  return phone;
}

// The first phone starts now; the others just before you reach them, so the page opens fast
document.querySelectorAll(".phone[data-phone]").forEach(function (frame) {
  if (frame.classList.contains("hero-phone")) {
    startPhone(frame);
    return;
  }
  function start() {
    if (!frame.sarry) {
      startPhone(frame);
    }
  }
  const near = new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting) {
      near.disconnect();
      start();
    }
  }, { rootMargin: "500px 0px" });
  near.observe(frame);

  // The Tab key can jump here from far above, before the phone has started
  if (frame.dataset.phone !== "new") {
    const glass = frame.querySelector(".screen");
    glass.tabIndex = 0;
    glass.addEventListener("focus", start, { once: true });
  }
});

// ---------- The notebooks: the same people, written by hand ----------

// The first screen's page and the 2 PM listahan. Tap a name: paid in full. Tap again: undo.
const noteRows = document.querySelectorAll(".note-name, .notebook li button");

function drawNotebooks() {
  noteRows.forEach(function (row) {
    const balance = owes(findPerson(row.dataset.name));
    if (balance > 0) {
      // Kept on the row, so a crossed-out name still shows the amount that was paid
      row.dataset.amount = balance;
    }
    // Ate Joy starts crossed out by an animation in styles.css; from the first tap this decides
    row.classList.remove("is-paid");
    row.setAttribute("aria-pressed", balance === 0 ? "true" : "false");
    if (row.classList.contains("note-name")) {
      row.lastElementChild.textContent = Number(row.dataset.amount).toLocaleString("en-US");
    } else {
      row.lastElementChild.textContent = balance === 0 ? "Paid" : peso(balance);
    }
  });
  document.querySelector(".notebook-total strong").textContent = peso(totalUtang(store));
}

noteRows.forEach(function (row) {
  row.addEventListener("click", function () {
    const person = findPerson(row.dataset.name);
    const balance = owes(person);
    if (balance > 0) {
      recordBayad(person, balance, "Cash");
    } else {
      // Take back their newest bayad
      const newest = person.history.findIndex(function (line) {
        return line.paid;
      });
      const bayad = person.history[newest];
      if (bayad.method === "Cash") {
        store.drawer = store.drawer - bayad.amount;
      }
      person.history.splice(newest, 1);
    }
    drawEverything();
    document.querySelector(".hero-spoken").textContent = `${peso(totalUtang(store))} still owed. ${peopleOwe(whoOwes(store).length)} the store.`;
  });
});

document.querySelector(".hero-tap").hidden = false;

// ---------- The widgets ----------

// At the top of the page: the same cards beside the phone. A tap opens that screen on it.
const heroWidgets = document.querySelectorAll(".hero-widget");
const heroPhone = document.querySelector(".hero-phone").sarry;

heroWidgets.forEach(function (card) {
  card.disabled = false;
  card.addEventListener("click", function () {
    heroPhone.wake();
    heroPhone.goTo(card.dataset.screen);
    heroPhone.draw();
  });
});

// "See the store without opening the app": the list puts a widget on the phone or takes it off
const widgetsPhone = document.querySelector(".widgets-phone");
const widgetList = document.querySelector(".widget-list");
const toDesk = document.querySelector(".to-desk");

function drawWidgets() {
  heroWidgets.forEach(function (card) {
    card.innerHTML = widgets[card.dataset.widget]();
  });
  if (widgetsPhone.sarry) {
    toDesk.hidden = widgetsPhone.sarry.screen === "desk";
  }
}

function showDesk() {
  const phone = widgetsPhone.sarry || startPhone(widgetsPhone);
  if (phone.screen !== "desk") {
    phone.startOver("desk");
  }
  return phone;
}

widgetList.hidden = false;
document.querySelector(".widgets-hint").hidden = false;

widgetList.addEventListener("click", function (event) {
  const tapped = event.target.closest("button");
  if (!tapped) {
    return;
  }
  const phone = showDesk();
  const isOn = phone.widgets.includes(tapped.value);
  if (isOn) {
    phone.widgets = phone.widgets.filter(function (name) {
      return name !== tapped.value;
    });
  } else {
    phone.widgets.push(tapped.value);
  }
  tapped.setAttribute("aria-pressed", isOn ? "false" : "true");
  phone.draw();
  drawWidgets();
});

toDesk.addEventListener("click", function () {
  showDesk().draw();
  drawWidgets();
  widgetsPhone.querySelector(".screen button").focus({ preventScroll: true });
});

drawWidgets();

// ---------- "Made behind a real counter": the three switches ----------

const tryPhone = document.querySelector(".try-phone");
const trySwitches = document.querySelectorAll(".switch");

trySwitches.forEach(function (group) {
  group.hidden = false;
  group.addEventListener("click", function (event) {
    const tapped = event.target.closest("button");
    if (!tapped) {
      return;
    }
    const phone = tryPhone.sarry || startPhone(tryPhone);
    if (group.dataset.setting === "who") {
      phone.setCounter(tapped.value === "helper");
    } else {
      phone[group.dataset.setting] = tapped.value;
    }
    phone.draw();
    showSwitches();
  });
});

// The same choices can be made inside the phone (More, then Settings), so the switches follow it
function showSwitches() {
  const phone = tryPhone.sarry;
  const now = { look: phone.look, textSize: phone.textSize, who: phone.counter ? "helper" : "me" };
  trySwitches.forEach(function (group) {
    group.querySelectorAll("button").forEach(function (one) {
      one.setAttribute("aria-pressed", one.value === now[group.dataset.setting] ? "true" : "false");
    });
  });
}

tryPhone.addEventListener("click", showSwitches);

// ---------- The closing band: your store's name on the phone ----------

const storeSign = document.querySelector(".store-sign");

storeSign.hidden = false;
storeSign.querySelector("input").addEventListener("input", function (event) {
  // The name goes into HTML, so first let the browser turn signs like < and & into plain text
  const plain = document.createElement("span");
  plain.textContent = event.target.value.trim() || "Rosa's Store";
  newStore.name = plain.innerHTML;
  const frame = document.querySelector(".phone[data-phone='new']");
  const phone = frame.sarry || startPhone(frame);
  phone.draw();
});

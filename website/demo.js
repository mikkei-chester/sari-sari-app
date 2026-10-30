// The website's small interactive parts. Plain JavaScript, no libraries.
//  1. The "try it" phone in the store window: tap an item to sell it, like in the app.
//  2. The listahan notebook: tap a name to mark it paid.
//  3. The day story: the background follows the time of day, and Sarry pops in.
// Everything still reads fine without this file; it only adds the taps and motion.

// People who turned on "reduce motion" in their phone or computer get no animations
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ₱1,234.50 style, like formatPeso() in the app
function peso(amount) {
  return "₱" + amount.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ---------- 1. Try-it demo ----------

const demo = document.querySelector("#demo");

if (demo) {
  const drawerText = document.querySelector("#demo-drawer");
  const salesText = document.querySelector("#demo-sales");
  const itemsText = document.querySelector("#demo-items");
  const toast = document.querySelector("#demo-toast");
  const toastText = document.querySelector("#demo-toast-text");
  const undoButton = document.querySelector("#demo-undo");
  // The two floating cards next to the window that follow the demo
  const chipLow = document.querySelector("#chip-low");
  const chipSale = document.querySelector("#chip-sale");

  // The sample store's numbers (same as the screenshots)
  let drawer = 845;
  let sales = 868;
  let itemsSold = 95;
  let lastSale = null; // what Undo takes back
  let toastTimer = null;

  // Count the drawer up to the new amount in about 240 ms, like the app's money card
  function showDrawer(from, to) {
    if (reduceMotion) {
      drawerText.textContent = peso(to);
      return;
    }
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / 240);
      // Whole pesos while counting, the exact amount at the end
      const amountNow = t < 1 ? Math.round(from + (to - from) * t) : to;
      drawerText.textContent = peso(amountNow);
      if (t < 1) {
        requestAnimationFrame(step);
      }
    }
    requestAnimationFrame(step);
  }

  // Show the stock on a card, red when it's running low (5 or less)
  function showStock(button) {
    const stock = Number(button.dataset.stock);
    const left = button.querySelector(".app-left");
    left.querySelector("b").textContent = stock;
    left.classList.toggle("low", stock <= 5);
    button.disabled = stock === 0;
  }

  function showToast(message, canUndo) {
    toastText.textContent = message;
    undoButton.hidden = !canUndo;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.hidden = true;
    }, 4000);
  }

  // A floating card gets new text and a short yellow glow
  function changeCard(textElement, text) {
    if (!textElement || textElement.textContent === text) {
      return;
    }
    textElement.textContent = text;
    const card = textElement.closest(".float-card");
    card.classList.remove("changed");
    void card.offsetWidth; // restart the glow
    card.classList.add("changed");
  }

  // "Running low" shows the item with the least stock (5 or less), like the Low stock list
  function updateLowCard() {
    let lowest = null;
    demo.querySelectorAll(".app-grid button").forEach(function (button) {
      const stock = Number(button.dataset.stock);
      if (stock <= 5 && (lowest === null || stock < Number(lowest.dataset.stock))) {
        lowest = button;
      }
    });
    if (lowest === null) {
      changeCard(chipLow, "All stocked");
    } else {
      changeCard(chipLow, lowest.dataset.name + ": " + lowest.dataset.stock + " left");
    }
  }

  function updateTotals(oldDrawer) {
    showDrawer(oldDrawer, drawer);
    salesText.textContent = peso(sales);
    itemsText.textContent = itemsSold;
  }

  function sell(button) {
    const price = Number(button.dataset.price);
    const stock = Number(button.dataset.stock);
    if (stock === 0) {
      return;
    }
    const oldDrawer = drawer;
    button.dataset.stock = stock - 1;
    drawer = drawer + price;
    sales = sales + price;
    itemsSold = itemsSold + 1;
    lastSale = { button: button, price: price };

    showStock(button);
    updateTotals(oldDrawer);

    // A quick ✓ on the card, like Home in the app
    button.classList.remove("sold");
    void button.offsetWidth; // restart the animation if it's tapped again quickly
    button.classList.add("sold");

    const left = Number(button.dataset.stock);
    let message = "Sold " + button.dataset.name + " · " + peso(price);
    if (left === 0) {
      message = button.dataset.name + " is sold out";
    }
    showToast(message, true);
    changeCard(chipSale, button.dataset.name + " · " + peso(price));
    updateLowCard();
  }

  function undo() {
    if (lastSale === null) {
      return;
    }
    const oldDrawer = drawer;
    const button = lastSale.button;
    button.dataset.stock = Number(button.dataset.stock) + 1;
    drawer = drawer - lastSale.price;
    sales = sales - lastSale.price;
    itemsSold = itemsSold - 1;
    lastSale = null;

    showStock(button);
    updateTotals(oldDrawer);
    showToast("Sale taken back", false);
    updateLowCard();
  }

  demo.querySelectorAll(".app-grid button").forEach(function (button) {
    button.addEventListener("click", function () {
      sell(button);
    });
  });
  undoButton.addEventListener("click", undo);
}

// ---------- 2. The listahan notebook ----------

document.querySelectorAll(".notebook button").forEach(function (row) {
  row.addEventListener("click", function () {
    const paid = row.getAttribute("aria-pressed") !== "true";
    row.setAttribute("aria-pressed", paid ? "true" : "false");
    row.querySelector("strong").textContent = paid ? "Paid" : row.dataset.amount;
  });
});

// ---------- 3. The day story ----------

const day = document.querySelector("#day");

// IntersectionObserver tells us when an element scrolls into view,
// without checking the scroll position on every frame.
if (day && "IntersectionObserver" in window) {
  // Background: whichever moment is in the middle of the screen sets the sky
  const middle = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        day.dataset.sky = entry.target.dataset.sky;
      }
    });
  }, { rootMargin: "-45% 0px -45% 0px" });

  // Sarry: pops in once when her moment first shows up
  const appear = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("seen");
        appear.unobserve(entry.target);
      }
    });
  }, { threshold: 0.6 });

  document.querySelectorAll(".moment").forEach(function (moment) {
    middle.observe(moment);
  });
  if (!reduceMotion) {
    document.documentElement.classList.add("motion");
    document.querySelectorAll(".moment-sarry").forEach(function (sarry) {
      appear.observe(sarry);
    });
  }
}

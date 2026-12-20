// The website's small interactive parts. Plain JavaScript, no libraries.
//  1. The day story: a sky that goes from sunrise to night as you scroll.
//  2. Sarry (from Mikkei's video) plays her move when she scrolls into view or is tapped.
//  3. Phones: a "Join the test" button stays at the bottom while you read.
//  4. "How much is it all?": tap a product photo and the notebook slip writes it down.
//  5. "What do I need to buy?": - and + change the total, a tick crosses the item out.
//  6. "How much did I earn today?": tap the ??? and the pen writes the answer.
// The app inside the phones, and the notebooks that follow it, are in phone.js.
// Everything still reads fine without these files; they only add the taps and motion.

// People who turned on "reduce motion" in their phone or computer get no animations
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canObserve = "IntersectionObserver" in window;
// Hover effects only on a mouse; on a phone a tap does the job
const hasMouse = window.matchMedia("(hover: hover)").matches;

if (!reduceMotion) {
  // styles.css only animates things under html.motion
  document.documentElement.classList.add("motion");
}

function clamp01(n) {
  return Math.min(1, Math.max(0, n));
}

// Count a peso amount up or down to its new value, like the app does ("₱695" -> "₱280").
// The old value is kept on the element, so tapping fast carries on from what is shown.
function countPesos(element, newAmount) {
  const oldAmount = Number(element.textContent.replace("₱", "").replace(",", ""));
  const startedAt = performance.now();
  const countId = (Number(element.dataset.countId) || 0) + 1;
  element.dataset.countId = countId;

  function show(amount) {
    element.textContent = "₱" + amount.toLocaleString("en-PH");
  }

  function step(now) {
    if (Number(element.dataset.countId) !== countId) {
      return; // a newer tap took over
    }
    const t = clamp01((now - startedAt) / 280);
    show(Math.round(oldAmount + (newAmount - oldAmount) * t));
    if (t < 1) {
      requestAnimationFrame(step);
    }
  }

  if (reduceMotion) {
    show(newAmount);
  } else {
    requestAnimationFrame(step);
  }
}

// ---------- 1. The day story ----------

const day = document.querySelector("#day");

// The sky's color at points through the section (0 = top, 1 = bottom), in cartoon colors:
// sunrise, morning, noon, afternoon, sunset, night
const skyStops = [
  [0, [246, 227, 200]],
  [0.2, [226, 236, 240]],
  [0.45, [220, 235, 242]],
  [0.62, [243, 226, 190]],
  [0.76, [236, 200, 166]],
  [0.84, [42, 54, 84]],
  [1, [31, 42, 68]]
];

function skyColorAt(p) {
  for (let i = 1; i < skyStops.length; i++) {
    const [endAt, endColor] = skyStops[i];
    if (p <= endAt) {
      const [startAt, startColor] = skyStops[i - 1];
      const t = (p - startAt) / (endAt - startAt);
      return startColor.map(function (start, channel) {
        return Math.round(start + (endColor[channel] - start) * t);
      });
    }
  }
  return skyStops[skyStops.length - 1][1];
}

// How bright a color is, 0 (black) to 1 (white)
function brightness(rgb) {
  return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
}

if (day && canObserve) {
  if (reduceMotion) {
    // No moving sky: one color per moment, whichever is in the middle of the screen
    const middle = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          day.dataset.sky = entry.target.dataset.sky;
        }
      });
    }, { rootMargin: "-45% 0px -45% 0px" });
    document.querySelectorAll(".moment").forEach(function (moment) {
      middle.observe(moment);
    });
  } else {
    day.classList.add("is-scrolling");
    let waiting = false;

    // Each piece gets its own transform. Setting variables on the whole section would make
    // the browser recheck every element in it on every scroll frame, slow on a cheap phone.
    const skyEdge = day.querySelector(".sky-edge");
    const sun = day.querySelector(".sun");
    const sunRays = day.querySelector(".sun-rays");
    const moon = day.querySelector(".moon");
    const stars = day.querySelector(".stars");
    const clouds = Array.from(day.querySelectorAll(".cloud")).map(function (element) {
      return { element: element, speed: 0 };
    });

    function readCloudSpeeds() {
      clouds.forEach(function (cloud) {
        cloud.speed = Number(getComputedStyle(cloud.element).getPropertyValue("--speed")) || 0;
      });
    }

    function paintSky() {
      waiting = false;
      const box = day.getBoundingClientRect();
      const screenHeight = window.innerHeight;
      // Nothing to draw while the section is off screen
      if (box.bottom < 0 || box.top > screenHeight) {
        return;
      }
      const screenWidth = document.documentElement.clientWidth;
      // p: how far through the section the middle of the screen is
      const p = clamp01((screenHeight * 0.5 - box.top) / box.height);
      const clockText = clockAt(screenHeight * 0.5);

      const color = skyColorAt(p);
      const colorText = "rgb(" + color.join(",") + ")";
      day.style.backgroundColor = colorText;
      skyEdge.style.backgroundColor = colorText;
      const isNight = brightness(color) < 0.45;
      if (isNight !== day.classList.contains("is-night")) {
        day.classList.toggle("is-night", isNight);
        day.classList.toggle("clock-night", isNight);
      }

      // The sun climbs up the right edge until noon, then goes back down and sets by 0.8,
      // so it stays beside the content instead of behind the words. Its rays turn slowly.
      const sunT = clamp01(p / 0.8);
      const sunHeight = Math.sin(Math.PI * sunT);
      // The narrower the screen, the less room beside the words, so the more of the sun
      // stays past the edge of the screen
      let sunX = screenWidth - 64 - 24 * sunHeight;
      if (screenWidth < 900) {
        sunX = screenWidth + 26;
      } else if (screenWidth < 1200) {
        sunX = screenWidth + 30;
      } else if (screenWidth < 1400) {
        sunX = screenWidth;
      }
      const sunY = screenHeight * (0.92 - 0.72 * sunHeight);
      sun.style.transform = "translate(" + sunX + "px, " + sunY + "px)";
      sun.style.opacity = Math.min(1, sunT * 8, (1 - sunT) * 8);
      sunRays.style.transform = "rotate(" + sunT * 90 + "deg)";

      // Then the moon comes up on the left edge
      const moonT = clamp01((p - 0.78) / 0.22);
      let moonX = 64;
      if (screenWidth < 900) {
        moonX = -16;
      } else if (screenWidth < 1200) {
        moonX = -20;
      } else if (screenWidth < 1400) {
        moonX = 8;
      }
      const moonY = screenHeight * (0.82 - 0.55 * moonT);
      moon.style.transform = "translate(" + moonX + "px, " + moonY + "px)";
      moon.style.opacity = Math.min(1, moonT * 4);
      stars.style.opacity = Math.min(1, moonT * 4);

      // The clouds drift sideways a little as you scroll
      const drift = (p - 0.5) * 80;
      clouds.forEach(function (cloud) {
        cloud.element.style.transform = "translateX(" + drift * cloud.speed + "px)";
      });

      // The clock: each moment has its time (6 AM, 10 AM, 2 PM, 5 PM, 9 PM); between two moments
      // the time moves along with the scroll, shown to the nearest 15 minutes
      if (clockTime.textContent !== clockText) {
        clockTime.textContent = clockText;
      }
    }

    const clockTime = day.querySelector(".sky-clock-time");
    const momentHours = [6, 10, 14, 17, 21];
    const moments = Array.from(day.querySelectorAll(".moment"));

    function clockAt(screenY) {
      // Where each moment's middle is on the screen right now
      const middles = moments.map(function (moment) {
        const box = moment.getBoundingClientRect();
        return box.top + box.height / 2;
      });
      let hours = momentHours[0];
      if (screenY >= middles[middles.length - 1]) {
        hours = momentHours[momentHours.length - 1];
      } else {
        for (let i = 1; i < middles.length; i++) {
          if (screenY < middles[i]) {
            const t = clamp01((screenY - middles[i - 1]) / (middles[i] - middles[i - 1]));
            hours = momentHours[i - 1] + (momentHours[i] - momentHours[i - 1]) * t;
            break;
          }
        }
      }
      const quarters = Math.round(hours * 4);
      const hour24 = Math.floor(quarters / 4);
      const minutes = (quarters % 4) * 15;
      const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
      const half = hour24 < 12 ? "AM" : "PM";
      return hour12 + ":" + String(minutes).padStart(2, "0") + " " + half;
    }

    // Scroll fires many times per frame; draw at most once per frame
    function onScroll() {
      if (!waiting) {
        waiting = true;
        requestAnimationFrame(paintSky);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", function () {
      readCloudSpeeds();
      onScroll();
    });
    readCloudSpeeds();
    paintSky();
  }
}

// ---------- 2. Sarry plays her move ----------

// Every Sarry comes from Mikkei's video (cut by scripts/key-sarry-video.py) in three files:
// a still of the start, the move itself, and a still of the end.
//  - She plays her move once when she scrolls into view, then the end still takes over.
//  - Tap her (or point at her with a mouse) and she does it again.
//  - The ones marked data-loop="6000" repeat by themselves, resting that many ms
//    in between, but only while they're on screen and the tab is open.
//  - In the day story, only the Sarry of the moment you're reading repeats.
// With "reduce motion" she just shows the end pose and never moves.
const sarrys = document.querySelectorAll(".sarry-pop");

// The move files, downloaded once and kept in memory, so replays cost no data.
// (An animated picture only restarts when it gets a new address, so every replay
// makes a fresh "blob:" address for the same downloaded file.)
const moveFiles = {};

function getMove(url) {
  if (!moveFiles[url]) {
    moveFiles[url] = fetch(url).then(function (response) {
      return response.blob();
    });
  }
  return moveFiles[url];
}

function playSarry(sarry) {
  if (sarry.dataset.playing === "yes") {
    return; // already moving: let her finish first
  }
  sarry.dataset.playing = "yes";
  sarry.classList.add("seen");

  // When the move is over, the end still takes over
  function finish(address) {
    setTimeout(function () {
      sarry.src = sarry.dataset.end;
      if (address) {
        URL.revokeObjectURL(address); // free the memory for this play
      }
      sarry.dataset.playing = "no";
    }, Number(sarry.dataset.ms) + 80);
  }

  getMove(sarry.dataset.anim).then(function (blob) {
    const address = URL.createObjectURL(blob);
    sarry.src = address;
    finish(address);
  }).catch(function () {
    // No fetch (e.g. opened as a file): play straight from the file instead
    sarry.src = sarry.dataset.anim;
    finish(null);
  });
}

if (!reduceMotion && canObserve) {
  const onScreen = new Set(); // the Sarrys that can be seen right now

  const watchSarry = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      const sarry = entry.target;
      if (entry.isIntersecting) {
        onScreen.add(sarry);
        // The first time she shows up, she plays her move
        if (!sarry.classList.contains("seen")) {
          playSarry(sarry);
        }
      } else {
        onScreen.delete(sarry);
      }
    });
  }, { threshold: 0.6 });

  sarrys.forEach(function (sarry) {
    watchSarry.observe(sarry);
    sarry.classList.add("can-replay");
    sarry.addEventListener("click", function () {
      playSarry(sarry);
    });
    if (hasMouse) {
      sarry.addEventListener("mouseenter", function () {
        playSarry(sarry);
      });
    }
    // The looping ones: play again after a rest, if she's on screen and the tab is open
    if (sarry.dataset.loop) {
      setInterval(function () {
        if (onScreen.has(sarry) && !document.hidden) {
          playSarry(sarry);
        }
      }, Number(sarry.dataset.loop));
    }
  });

  // The day story: only the Sarry of the moment in the middle of the screen repeats
  // (every 5.5 s), so just one Sarry moves at a time, next to what you're reading.
  let currentMoment = null;
  const middleMoment = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        currentMoment = entry.target;
      } else if (entry.target === currentMoment) {
        currentMoment = null;
      }
    });
  }, { rootMargin: "-45% 0px -45% 0px" });
  document.querySelectorAll(".moment").forEach(function (moment) {
    middleMoment.observe(moment);
  });

  setInterval(function () {
    if (currentMoment === null || document.hidden) {
      return;
    }
    const sarry = currentMoment.querySelector(".moment-sarry");
    if (sarry && onScreen.has(sarry)) {
      playSarry(sarry);
    }
  }, 5500);
} else {
  sarrys.forEach(function (sarry) {
    sarry.src = sarry.dataset.end;
    sarry.classList.add("seen");
  });
}

// ---------- 3. The bottom button on phones ----------

// Shown after the hero, hidden again once "Try Sarry" or the closing band is on screen,
// so it never sits on top of the same button.
const stickyGet = document.querySelector(".sticky-get");

if (stickyGet && canObserve) {
  const hero = document.querySelector(".hero");
  // Hidden where the same button is already on screen, and over everything you can tap
  const targets = document.querySelectorAll(".shelf-demo, .list-demo, .phone, .try-switches, #get, .section-cta");
  let heroVisible = true;
  let targetVisible = false;
  const visibleTargets = new Set();

  function updateSticky() {
    stickyGet.classList.toggle("is-away", heroVisible || targetVisible);
  }

  new IntersectionObserver(function (entries) {
    heroVisible = entries[0].isIntersecting;
    updateSticky();
  }).observe(hero);

  const watchTargets = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        visibleTargets.add(entry.target);
      } else {
        visibleTargets.delete(entry.target);
      }
    });
    targetVisible = visibleTargets.size > 0;
    updateSticky();
  });
  targets.forEach(function (target) {
    watchTargets.observe(target);
  });
}

// ---------- 4. "How much is it all?": tap a photo, the slip writes it ----------

const slip = document.querySelector(".slip-sale");
const products = document.querySelectorAll(".product");

if (slip && products.length > 0) {
  const spoken = document.querySelector(".shelf-demo [role='status']");

  // What's on the slip, in the order it was written. It starts as the example in index.html.
  let sale = [
    { name: "egg", price: 10, count: 2 },
    { name: "sugar", price: 5, count: 3 },
    { name: "crackers", price: 6, count: 2 }
  ];

  function saleTotal() {
    let total = 0;
    sale.forEach(function (line) {
      total = total + line.price * line.count;
    });
    return total;
  }

  // One line of the slip: the words on the left (if any), the amount on the right
  function addSlipLine(words, amount, isNew) {
    const row = document.createElement("li");
    if (words === "") {
      row.className = "sum";
      row.textContent = amount;
    } else {
      const left = document.createElement("span");
      const right = document.createElement("span");
      left.textContent = words;
      right.textContent = amount;
      row.append(left, right);
    }
    if (isNew) {
      row.classList.add("is-new");
    }
    slip.append(row);
  }

  // Write the whole slip again. Only the tapped line and the total are "new" (they animate).
  function writeSlip(tappedName) {
    slip.replaceChildren();
    sale.forEach(function (line) {
      addSlipLine(line.count + " " + line.name, line.price * line.count, line.name === tappedName);
    });
    if (sale.length > 0) {
      addSlipLine("", saleTotal(), true);
    }
  }

  function showLeft(product, left) {
    const text = product.querySelector(".product-left");
    product.dataset.now = left;
    text.textContent = left === 0 ? "Sold out" : left + " left";
    text.classList.toggle("is-low", left <= 5);
    // aria-disabled, not disabled: a disabled button would drop the keyboard's place on the page
    product.setAttribute("aria-disabled", left === 0 ? "true" : "false");
  }

  products.forEach(function (product) {
    showLeft(product, Number(product.dataset.left));
    product.addEventListener("click", function () {
      const left = Number(product.dataset.now);
      if (left === 0) {
        return;
      }
      const name = product.dataset.name;
      let line = sale.find(function (item) {
        return item.name === name;
      });
      if (!line) {
        line = { name: name, price: Number(product.dataset.price), count: 0 };
        sale.push(line);
      }
      line.count = line.count + 1;
      showLeft(product, left - 1);
      writeSlip(name);
      spoken.textContent = line.count + " " + name + ". Total ₱" + saleTotal();
    });
  });

  // A clean slip, and the shelf is full again
  document.querySelector(".new-slip").addEventListener("click", function () {
    sale = [];
    writeSlip("");
    products.forEach(function (product) {
      showLeft(product, Number(product.dataset.left));
    });
    spoken.textContent = "New slip";
  });

  document.querySelector(".shelf-foot").hidden = false;
}

// ---------- 5. "What do I need to buy?": the shopping list ----------

const listDemo = document.querySelector(".list-demo");

if (listDemo) {
  const buyRows = listDemo.querySelectorAll(".buy");

  function updateSpend() {
    let total = 0;
    let left = 0;
    buyRows.forEach(function (row) {
      if (!row.classList.contains("is-bought")) {
        total = total + Number(row.dataset.price) * Number(row.dataset.count);
        left = left + 1;
      }
    });
    const leftWords = left === 1 ? "1 item left to buy" : left + " items left to buy";
    countPesos(listDemo.querySelector(".spend-pesos"), total);
    listDemo.querySelector(".spend-left").textContent = leftWords;
    listDemo.querySelector("[role='status']").textContent = "₱" + total + " to spend. " + leftWords + ".";
  }

  buyRows.forEach(function (row) {
    const less = row.querySelector(".less");
    const tick = row.querySelector(".buy-tick");

    function changeCount(by) {
      // Never below 1 (like the app) or past 99, so the number always fits
      const count = Math.min(99, Math.max(1, Number(row.dataset.count) + by));
      row.dataset.count = count;
      row.querySelector(".stepper strong").textContent = count;
      row.querySelector(".buy-done").textContent = "× " + count;
      less.setAttribute("aria-disabled", count === 1 ? "true" : "false");
      updateSpend();
    }

    less.addEventListener("click", function () {
      changeCount(-1);
    });
    row.querySelector(".more").addEventListener("click", function () {
      changeCount(1);
    });
    tick.addEventListener("click", function () {
      const bought = tick.getAttribute("aria-pressed") !== "true";
      tick.setAttribute("aria-pressed", bought ? "true" : "false");
      row.classList.toggle("is-bought", bought);
      // The same item in the notebook gets crossed out too
      document.querySelector(".slip [data-name='" + row.dataset.name + "']").classList.toggle("is-bought", bought);
      updateSpend();
    });
  });

  listDemo.querySelector(".shelf-foot").hidden = false;
}

// ---------- 6. "How much did I earn today?": the pen writes the answer ----------

const tubo = document.querySelector(".tubo");

if (tubo) {
  tubo.addEventListener("click", function () {
    const answered = tubo.getAttribute("aria-pressed") !== "true";
    tubo.setAttribute("aria-pressed", answered ? "true" : "false");
    // The puhunan first, then the tubo: 2,140 - 1,594 - 60 = 486. Tap again to hide both.
    tubo.closest(".slip").querySelectorAll(".unknown").forEach(function (amount) {
      amount.textContent = answered ? amount.dataset.answer : "???";
      amount.classList.toggle("is-new", answered);
    });
  });
  document.querySelector(".tubo-hint").hidden = false;
}

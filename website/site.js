// The website's small interactive parts. Plain JavaScript, no libraries.
//  1. The hero: the headline's word changes a few times, and the receipt prints
//     (tap it and the paper tears off and a new one prints).
//  2. The feature fan: pick a feature and its phone slides to the front, and Sarry
//     (under the fan) does a matching move and explains the screen. Back / Next = a short tour.
//  3. The listahan notebook: tap a name to mark it paid.
//  4. The day story: a cartoon sky that goes from sunrise to night as you scroll.
//  5. Sarry (from Mikkei's video) plays her move when she scrolls into view or is tapped;
//     the hero and closing ones repeat after a rest.
//  6. The install steps show what happens: download, allow switch, phone.
//  7. Phones: a "How to get Sarry" button stays at the bottom while you read.
//  8. The store shelf: tap an item to lift it off and read about it.
//  9. The hero phone and stickers follow the mouse, on a small spring.
// 10. Questions: Sarry "types" for a moment before her answer shows.
// Everything still reads fine without this file; it only adds the taps and motion.

// People who turned on "reduce motion" in their phone or computer get no animations
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const canObserve = "IntersectionObserver" in window;
// Hover effects only on a mouse; on a phone a tap does the job
const hasMouse = window.matchMedia("(hover: hover)").matches;

if (!reduceMotion) {
  // styles.css only animates things under html.motion
  document.documentElement.classList.add("motion");
}

// Sarry's move files, downloaded once and kept in memory (used by parts 2 and 5)
const moveFiles = {};

// How long each of Sarry's moves lasts, in ms (printed by scripts/make-sarry-moves.py)
const moveLengths = {
  hello: 913, point: 913, think: 996, magnify: 830, write: 996, celebrate: 996, money: 830, search: 913,
  box: 1079, clipboard: 1079, key: 830, receipt: 996, scanner: 913, sleep: 2075, worried: 996
};

// Give a Sarry a different move: the next play uses it
function setMove(sarry, move) {
  sarry.dataset.anim = "images/sarry/" + move + ".webp";
  sarry.dataset.end = "images/sarry/" + move + "-end.webp";
  sarry.dataset.ms = moveLengths[move];
}

function clamp01(n) {
  return Math.min(1, Math.max(0, n));
}

// ---------- 1. The hero ----------

// The headline's word: counted -> remembered -> restocked -> closed -> counted, then it stops
const swapWord = document.querySelector(".swap-word");

if (swapWord && !reduceMotion) {
  const words = ["remembered", "restocked", "closed", "counted"];
  let next = 0;

  function showNextWord() {
    swapWord.classList.add("is-out");
    setTimeout(function () {
      swapWord.textContent = words[next];
      // jump below without animating, then slide up into place
      swapWord.classList.remove("is-out");
      swapWord.classList.add("is-in");
      void swapWord.offsetWidth;
      swapWord.classList.remove("is-in");
      next = next + 1;
      if (next < words.length) {
        setTimeout(showNextWord, 1800);
      }
    }, 170);
  }

  // Start once the receipt has printed
  setTimeout(showNextWord, 2400);
}

// The receipt prints when the page opens; tapping it prints it again
const receiptSlot = document.querySelector(".receipt-slot");

function printReceipt() {
  receiptSlot.classList.remove("printing");
  void receiptSlot.offsetWidth; // restart the animation
  receiptSlot.classList.add("printing");
}

// Tapped: a copy of the paper tears off and falls, while the real one prints again
function tearReceipt() {
  const receipt = receiptSlot.closest(".receipt");
  if (receipt.querySelector(".receipt-torn")) {
    return; // one piece of paper in the air at a time
  }
  const torn = receiptSlot.querySelector(".receipt-paper").cloneNode(true);
  torn.classList.add("receipt-torn");
  torn.setAttribute("aria-hidden", "true");
  receipt.appendChild(torn);
  const fall = torn.animate(
    [
      { transform: "none", opacity: 1 },
      { transform: "translateY(90px) rotate(7deg)", opacity: 0 }
    ],
    { duration: 280, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
  );
  fall.onfinish = function () {
    torn.remove();
  };
  printReceipt();
}

if (receiptSlot && !reduceMotion) {
  setTimeout(printReceipt, 500);
  receiptSlot.addEventListener("click", tearReceipt);
}

// A small swap for changing words: a soft blur bridges the old text and the new.
// (Web Animations API: it runs like CSS, and a new tap simply starts a new one.)
function softSwap(element) {
  if (reduceMotion) {
    return;
  }
  element.animate(
    [
      { opacity: 0.4, filter: "blur(2px)", transform: "translateY(4px)" },
      { opacity: 1, filter: "blur(0)", transform: "none" }
    ],
    { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
  );
}

// ---------- 2. The feature fan, with Sarry as the guide ----------

// The demo: real screens in the order you'd see them. Sell and Utang are short walk-throughs.
// Each step: the picture in screens/, Sarry's move and what she says.
const guideSteps = {
  sell: [
    { screen: "home-products", move: "point", words: "Tap a product's photo to sell it, or scan it. Tap the phone to see what's next." },
    { screen: "scan-to-sell", move: "scanner", words: "Each item joins this customer's basket, and the stock goes down by itself." },
    { screen: "sold", move: "receipt", words: "Pick how they paid and what they gave. I work out the sukli." }
  ],
  utang: [
    { screen: "utang", move: "write", words: "Every suki who owes is here, with how long they've owed. Tap the phone to see what's next." },
    { screen: "utang-person", move: "magnify", words: "Open a name to see what they took and when, and what they've paid." },
    { screen: "bayad", move: "celebrate", words: "They paid a little? Tap Bayad, and I show what they still owe." }
  ],
  low: [{ screen: "low-stock", move: "box", words: "When something runs low, it shows up here, with a one-tap restock button." }],
  list: [{ screen: "shopping-list", move: "clipboard", words: "Your shopping list: what to buy at the market and how much you'll spend." }],
  report: [{ screen: "sales-report", move: "money", words: "At closing I count it all up: sales, tubo and how customers paid." }]
};

const show = document.querySelector(".show");

if (show) {
  const items = Array.from(show.querySelectorAll(".show-item"));
  const phones = Array.from(show.querySelectorAll(".fan-phone"));
  const count = phones.length;
  const keys = items.map(function (item) {
    return item.dataset.screen;
  });
  const guideSarry = show.querySelector(".guide-sarry");
  const guideText = show.querySelector(".guide-text");
  const tourCount = show.querySelector(".tour-count");
  let currentKey = "sell";
  let currentStep = 0;
  const allSteps = keys.reduce(function (total, key) {
    return total + guideSteps[key].length;
  }, 0);

  function phoneFor(key) {
    return phones.find(function (phone) {
      return phone.dataset.screen === key;
    });
  }

  // Put a screen in a phone. slideFrom: which way it slides in (1 from the right, -1 from the
  // left, 0 no slide), like moving between screens in the real app.
  function showScreen(key, stepIndex, slideFrom) {
    const picture = phoneFor(key).querySelector(".screen img");
    picture.src = "screens/" + guideSteps[key][stepIndex].screen + ".webp";
    if (slideFrom !== 0 && !reduceMotion) {
      picture.animate(
        [
          { opacity: 0, transform: "translateX(" + slideFrom * 18 + "px)" },
          { opacity: 1, transform: "none" }
        ],
        { duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
      );
    }
  }

  // Give every phone a place in the fan: 0 in front, then 1 / -1, 2 / -2 behind
  function placePhones(key) {
    const front = phones.findIndex(function (phone) {
      return phone.dataset.screen === key;
    });
    phones.forEach(function (phone, index) {
      let pos = index - front;
      // Wrap around, so there are always two phones on each side
      if (pos > 2) {
        pos = pos - count;
      }
      if (pos < -2) {
        pos = pos + count;
      }
      phone.dataset.pos = pos;
    });
  }

  // Sarry gets the move and the words for this screen
  function updateGuide(key, play) {
    const { move, words } = guideSteps[key][currentStep];
    guideText.textContent = words;
    if (play) {
      softSwap(guideText);
    }
    // Which step of the whole tour this is: the steps of the features before it, plus this one
    let stepsBefore = 0;
    keys.slice(0, keys.indexOf(key)).forEach(function (earlierKey) {
      stepsBefore = stepsBefore + guideSteps[earlierKey].length;
    });
    tourCount.textContent = stepsBefore + currentStep + 1 + " of " + allSteps;
    setMove(guideSarry, move);
    if (reduceMotion) {
      guideSarry.src = guideSarry.dataset.end;
    } else if (play) {
      playSarry(guideSarry, true);
    }
  }

  // Sarry's lines have different lengths. Keep her bubble tall enough for the longest one at
  // this screen width, so nothing on the page moves when the words change. The measuring is
  // done on a hidden copy, so screen readers don't hear every line.
  function reserveGuideHeight() {
    const ruler = guideText.cloneNode(false);
    ruler.removeAttribute("aria-live");
    ruler.style.position = "absolute";
    ruler.style.visibility = "hidden";
    ruler.style.minHeight = "0";
    ruler.style.width = guideText.offsetWidth + "px";
    guideText.parentElement.appendChild(ruler);
    let tallest = 0;
    keys.forEach(function (key) {
      guideSteps[key].forEach(function (step) {
        ruler.textContent = step.words;
        tallest = Math.max(tallest, ruler.offsetHeight);
      });
    });
    ruler.remove();
    guideText.style.minHeight = tallest + "px";
  }

  reserveGuideHeight();
  window.addEventListener("resize", reserveGuideHeight);
  // The real font changes where the lines wrap, so measure again once it has loaded
  document.fonts.ready.then(reserveGuideHeight);

  // On phones the feature buttons are one row that slides sideways: center the picked one.
  // (On laptops nothing overflows, so this does nothing.)
  function slideListTo(item) {
    const list = item.closest(".show-list");
    const left = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2;
    list.scrollTo({ left: left, behavior: reduceMotion ? "auto" : "smooth" });
  }

  // startStep is only used by Back, which lands on the last step of the feature before
  function activate(key, startStep) {
    if (key === currentKey) {
      return;
    }
    // The phone going to the back starts over next time
    showScreen(currentKey, 0, 0);
    currentKey = key;
    currentStep = startStep || 0;
    if (currentStep > 0) {
      showScreen(key, currentStep, 0);
    }
    placePhones(key);
    items.forEach(function (item) {
      const isThis = item.dataset.screen === key;
      item.classList.toggle("is-active", isThis);
      item.setAttribute("aria-pressed", isThis ? "true" : "false");
      if (isThis) {
        slideListTo(item);
      }
    });
    updateGuide(key, true);
  }

  // Swipes and arrow keys go around the five features in the list's order
  function stepFeature(by) {
    const index = keys.indexOf(currentKey);
    activate(keys[(index + by + keys.length) % keys.length]);
  }

  // Move to another screen of the feature in front
  function goToStep(stepIndex, slideFrom) {
    currentStep = stepIndex;
    showScreen(currentKey, stepIndex, slideFrom);
    updateGuide(currentKey, true);
  }

  // Next / Back walk through every screen: the steps of this feature, then the next feature
  function walk(by) {
    const nextStep = currentStep + by;
    if (nextStep >= 0 && nextStep < guideSteps[currentKey].length) {
      goToStep(nextStep, by);
      return;
    }
    const index = keys.indexOf(currentKey);
    const nextKey = keys[(index + by + keys.length) % keys.length];
    activate(nextKey, by < 0 ? guideSteps[nextKey].length - 1 : 0);
  }

  items.forEach(function (item) {
    item.addEventListener("click", function () {
      activate(item.dataset.screen);
    });
    if (hasMouse) {
      // Wait a moment, so moving the mouse across the list doesn't fire every feature
      let hoverWait = null;
      item.addEventListener("mouseenter", function () {
        hoverWait = setTimeout(function () {
          activate(item.dataset.screen);
        }, 90);
      });
      item.addEventListener("mouseleave", function () {
        clearTimeout(hoverWait);
      });
    }
  });

  // Tapping a phone at the back pulls it to the front too (but not at the end of a swipe)
  let justSwiped = false;
  phones.forEach(function (phone) {
    phone.addEventListener("click", function () {
      if (justSwiped) {
        justSwiped = false;
        return;
      }
      // Tapping the phone in front moves through its screens, then starts over
      if (phone.dataset.screen === currentKey) {
        const stepCount = guideSteps[currentKey].length;
        if (stepCount > 1) {
          goToStep((currentStep + 1) % stepCount, 1);
        }
        return;
      }
      activate(phone.dataset.screen);
    });
  });

  // The walk-through's screens download once the fan is close, so tapping shows them at once
  function loadStepScreens() {
    keys.forEach(function (key) {
      guideSteps[key].forEach(function (step) {
        new Image().src = "screens/" + step.screen + ".webp";
      });
    });
  }

  if (canObserve) {
    const watchFan = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        loadStepScreens();
        watchFan.disconnect();
      }
    }, { rootMargin: "300px" });
    watchFan.observe(show);
  } else {
    loadStepScreens();
  }

  // Swipe the fan left or right with a finger, like a stack of cards
  const fan = show.querySelector(".fan");
  let swipeStartX = null;
  let swipeStartTime = 0;
  fan.addEventListener("pointerdown", function (event) {
    swipeStartX = event.clientX;
    swipeStartTime = performance.now();
    justSwiped = false;
  });
  fan.addEventListener("pointerup", function (event) {
    if (swipeStartX === null) {
      return;
    }
    const moved = event.clientX - swipeStartX;
    swipeStartX = null;
    // A long drag or a quick flick both count as a swipe. Anything else is a tap
    // (handled by the phone's click).
    const speed = Math.abs(moved) / (performance.now() - swipeStartTime);
    const isSwipe = Math.abs(moved) >= 40 || (Math.abs(moved) >= 10 && speed > 0.11);
    if (isSwipe) {
      justSwiped = true;
      stepFeature(moved < 0 ? 1 : -1);
    }
  });
  // Let the page still scroll up and down on a phone, but the fan takes left / right swipes
  fan.style.touchAction = "pan-y";

  // Keyboard: the arrow keys move through the features list
  show.querySelector(".show-list").addEventListener("keydown", function (event) {
    let by = 0;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      by = 1;
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      by = -1;
    }
    if (by === 0) {
      return;
    }
    event.preventDefault(); // don't scroll the page
    stepFeature(by);
    show.querySelector(".show-item.is-active").focus();
  });

  show.querySelector(".tour-next").addEventListener("click", function () {
    walk(1);
  });
  show.querySelector(".tour-back").addEventListener("click", function () {
    walk(-1);
  });

  placePhones("sell");
  // On the first load Sarry plays when she scrolls into view (part 5), not here
  updateGuide("sell", false);
}

// ---------- 3. The listahan notebook ----------

document.querySelectorAll(".notebook button").forEach(function (row) {
  row.addEventListener("click", function () {
    const paid = row.getAttribute("aria-pressed") !== "true";
    row.setAttribute("aria-pressed", paid ? "true" : "false");
    row.querySelector("strong").textContent = paid ? "Paid" : row.dataset.amount;
    updateListahanTotal();
  });
});

// The "Still owed" line adds up the names that aren't paid yet
function updateListahanTotal() {
  const totalText = document.querySelector(".notebook-total strong");
  if (!totalText) {
    return;
  }
  let total = 0;
  document.querySelectorAll(".notebook button").forEach(function (row) {
    if (row.getAttribute("aria-pressed") !== "true") {
      // "₱120.00" -> 120
      total = total + Number(row.dataset.amount.replace("₱", "").replace(",", ""));
    }
  });
  totalText.textContent = "₱" + total.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ---------- 4. The day story ----------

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

// ---------- 5. Sarry plays her move ----------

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

function getMove(url) {
  if (!moveFiles[url]) {
    moveFiles[url] = fetch(url).then(function (response) {
      return response.blob();
    });
  }
  return moveFiles[url];
}

function playSarry(sarry, restart) {
  if (sarry.dataset.playing === "yes" && !restart) {
    return; // already moving: let her finish first
  }
  // restart (the guide switching screens): stop the move she's in and start the new one
  clearTimeout(sarry.endTimer);
  sarry.dataset.playing = "yes";
  sarry.classList.add("seen");
  const playId = (Number(sarry.dataset.playId) || 0) + 1;
  sarry.dataset.playId = playId;

  // When the move is over, the end still takes over
  function finish(address) {
    sarry.endTimer = setTimeout(function () {
      sarry.src = sarry.dataset.end;
      if (address) {
        URL.revokeObjectURL(address); // free the memory for this play
      }
      sarry.dataset.playing = "no";
    }, Number(sarry.dataset.ms) + 80);
  }

  getMove(sarry.dataset.anim).then(function (blob) {
    if (Number(sarry.dataset.playId) !== playId) {
      return; // a newer play started while this file was loading
    }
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

// ---------- 6. The install steps show what happens ----------

// Each step plays once when it comes into view: the download fills up, the "Allow" switch
// turns on, the phone rises. On a wide screen all three show at once, so they take turns.
const stepDemos = {
  download: document.querySelector(".mock-download"),
  toggle: document.querySelector(".mock-toggle"),
  phone: document.querySelector(".step-demo-phone")
};

let downloadTimer = null;

function playDownload() {
  clearTimeout(downloadTimer);
  stepDemos.download.classList.add("is-filling");
  downloadTimer = setTimeout(function () {
    stepDemos.download.classList.add("is-done");
  }, 950);
}

// The tricycle rides the dashed path from number to number (laptops only: on phones the
// steps stack up, there's no path, and styles.css hides it).
const trike = document.querySelector(".trike");
const stepList = Array.from(document.querySelectorAll(".step"));
let trikeStep = 0;
let trikeTimer = null;

function placeTrike() {
  const wrap = trike.parentElement.getBoundingClientRect();
  // Just right of this step's number, with the wheels on the dashed line
  const number = stepList[trikeStep].querySelector(".step-number").getBoundingClientRect();
  const x = number.right - wrap.left + 8;
  const y = number.top - wrap.top + number.height / 2 - trike.offsetHeight + 3;
  trike.style.transform = "translate(" + x + "px, " + y + "px)";
  trike.classList.add("is-placed");
}

function driveTo(index) {
  if (index === trikeStep) {
    return;
  }
  trike.classList.toggle("is-back", index < trikeStep);
  trike.classList.add("is-driving");
  trikeStep = index;
  placeTrike();
  clearTimeout(trikeTimer);
  trikeTimer = setTimeout(function () {
    trike.classList.remove("is-driving");
  }, 700);
}

// Play one step's drawing again, from the start
const stepTimers = [];

function replayStep(index) {
  clearTimeout(stepTimers[index]);
  if (index === 0) {
    stepDemos.download.classList.remove("is-done", "is-filling");
    void stepDemos.download.offsetWidth; // makes the browser notice the bar is empty again
    playDownload();
  } else if (index === 1) {
    stepDemos.toggle.classList.remove("is-on");
    stepTimers[index] = setTimeout(function () {
      stepDemos.toggle.classList.add("is-on");
    }, 300);
  } else {
    stepDemos.phone.classList.remove("is-up");
    stepTimers[index] = setTimeout(function () {
      stepDemos.phone.classList.add("is-up");
    }, 300);
  }
}

if (trike) {
  placeTrike();
  window.addEventListener("resize", placeTrike);
  // The fonts change the height of the text above, so measure again once they're in
  document.fonts.ready.then(placeTrike);

  stepList.forEach(function (step, index) {
    // Tap a step (or its number button): the tricycle goes there and the drawing plays again
    step.addEventListener("click", function () {
      driveTo(index);
      if (!reduceMotion) {
        replayStep(index);
      }
    });
    if (hasMouse) {
      // Wait a moment, so moving the mouse across the steps doesn't fire each one
      let hoverWait = null;
      step.addEventListener("mouseenter", function () {
        hoverWait = setTimeout(function () {
          if (index !== trikeStep) {
            driveTo(index);
            if (!reduceMotion) {
              replayStep(index);
            }
          }
        }, 90);
      });
      step.addEventListener("mouseleave", function () {
        clearTimeout(hoverWait);
      });
    }
  });
}

if (stepDemos.download && stepDemos.toggle && stepDemos.phone) {
  if (reduceMotion || !canObserve) {
    stepDemos.download.classList.add("is-done");
    stepDemos.toggle.classList.add("is-on");
    stepDemos.phone.classList.add("is-up");
    // Nothing plays, so the tricycle has already arrived
    if (trike) {
      driveTo(2);
    }
  } else {
    const wide = window.innerWidth >= 900;
    const plays = [
      { element: stepDemos.download, wait: 200, play: playDownload },
      {
        element: stepDemos.toggle,
        wait: wide ? 1300 : 300,
        play: function () {
          stepDemos.toggle.classList.add("is-on");
          driveTo(1);
        }
      },
      {
        element: stepDemos.phone,
        wait: wide ? 2300 : 200,
        play: function () {
          stepDemos.phone.classList.add("is-up");
          driveTo(2);
        }
      }
    ];
    plays.forEach(function (step) {
      const watch = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          setTimeout(step.play, step.wait);
          watch.disconnect();
        }
      }, { threshold: 0.6 });
      watch.observe(step.element);
    });
  }
}

// ---------- 7. The bottom button on phones ----------

// Shown after the hero, hidden again once the install steps or the closing band are on screen,
// so it never sits on top of the same button.
const stickyGet = document.querySelector(".sticky-get");

if (stickyGet && canObserve) {
  const hero = document.querySelector(".hero");
  // Hidden where it would sit on top of the same button or of Sarry's chat answers
  const targets = [
    document.querySelector("#get"),
    document.querySelector("#questions"),
    document.querySelector(".section-cta"),
    document.querySelector(".guide"),
    document.querySelector(".store-talk")
  ];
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
    if (target) {
      watchTargets.observe(target);
    }
  });
}

// ---------- 8. The store shelf ----------

// Tap a product: it flies off the shelf into Sarry's bubble, the one she was holding flies
// back to its spot, and she does a move while she tells you about it. The bubble's button,
// or tapping the product's empty spot, puts it back.
const store = document.querySelector("[data-shelf]");

// Make an element look like it starts at "fromBox" and glide to where it really is.
// (Works out the difference between the two places, then animates that difference away.)
function flyFrom(element, fromBox) {
  if (reduceMotion) {
    return;
  }
  const toBox = element.getBoundingClientRect();
  const moveX = fromBox.left - toBox.left;
  const moveY = fromBox.top - toBox.top;
  const size = fromBox.width / toBox.width;
  element.classList.add("is-flying");
  const flight = element.animate(
    [
      { transformOrigin: "top left", transform: "translate(" + moveX + "px, " + moveY + "px) scale(" + size + ")" },
      { transformOrigin: "top left", transform: "none" }
    ],
    { duration: 280, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
  );
  flight.onfinish = function () {
    element.classList.remove("is-flying");
  };
}

if (store) {
  const items = store.querySelectorAll(".shelf-item");
  const slot = store.querySelector(".counter-slot");
  const title = store.querySelector(".shelf-note-title");
  const text = store.querySelector(".shelf-note-text");
  const storeSarry = store.querySelector(".store-sarry");
  const putBackButton = store.querySelector(".put-back");
  // What the bubble says when nothing has been taken, kept for when everything is back
  const startTitle = title.textContent;
  const startText = text.textContent;

  function sarryDoes(move) {
    setMove(storeSarry, move);
    if (reduceMotion) {
      storeSarry.src = storeSarry.dataset.end;
    } else {
      playSarry(storeSarry, true);
    }
  }

  // The product goes home from the bubble, and the shelf is full again
  function putBack(item) {
    const slotBox = slot.getBoundingClientRect();
    item.classList.remove("is-picked");
    item.setAttribute("aria-pressed", "false");
    flyFrom(item.querySelector(".item-art"), slotBox);
    slot.replaceChildren();
    putBackButton.hidden = true;
    title.textContent = startTitle;
    text.textContent = startText;
    softSwap(title);
    softSwap(text);
    sarryDoes("hello");
  }

  putBackButton.addEventListener("click", function () {
    const item = store.querySelector(".shelf-item.is-picked");
    // The button is about to disappear, so keyboard users continue from the product
    item.focus();
    putBack(item);
  });

  items.forEach(function (item) {
    item.addEventListener("click", function () {
      // Tapping the product's empty spot or its tag puts it back too
      if (item.classList.contains("is-picked")) {
        putBack(item);
        return;
      }
      const art = item.querySelector(".item-art");
      // Nothing is out on the first pick, so there may be no old product
      const oldItem = store.querySelector(".shelf-item.is-picked");
      // Measure before anything changes
      const shelfBox = art.getBoundingClientRect();
      const slotBox = slot.getBoundingClientRect();

      if (oldItem) {
        oldItem.classList.remove("is-picked");
        oldItem.setAttribute("aria-pressed", "false");
        // It goes home from the bubble
        flyFrom(oldItem.querySelector(".item-art"), slotBox);
      }
      item.classList.add("is-picked");
      item.setAttribute("aria-pressed", "true");

      // The new one lands in the bubble
      const copy = art.cloneNode(true);
      slot.replaceChildren(copy);
      flyFrom(copy, shelfBox);

      title.textContent = item.dataset.title;
      text.textContent = item.dataset.text;
      softSwap(title);
      softSwap(text);
      putBackButton.hidden = false;

      sarryDoes(item.dataset.move);
    });
  });
}

// ---------- 9. The phone and stickers follow the mouse, on a spring ----------

// Tied straight to the mouse, motion feels stiff. A spring gives it weight: each piece is
// pulled toward where it should be and keeps some speed, so it glides and settles.
const heroSection = document.querySelector(".hero");

if (heroSection && hasMouse && !reduceMotion) {
  const STIFFNESS = 120;
  const DAMPING = 16; // high enough that it settles with only a tiny overshoot
  const target = { x: 0, y: 0 }; // the mouse: -1 .. 1 from the middle of the screen
  const now = { x: 0, y: 0, speedX: 0, speedY: 0 };
  let running = false;
  let lastTime = 0;

  const phone = heroSection.querySelector(".hero-phone .phone");
  const stickers = Array.from(heroSection.querySelectorAll(".sticker")).map(function (element) {
    const style = getComputedStyle(element);
    return {
      element: element,
      depth: Number(style.getPropertyValue("--depth")) || 0,
      turn: style.getPropertyValue("--turn").trim() || "0deg"
    };
  });

  function drawHero() {
    phone.style.transform =
      "perspective(900px) rotateX(" + now.y * -6 + "deg) rotateY(" + now.x * 8 + "deg) rotate(-2deg)";
    stickers.forEach(function (sticker) {
      const x = now.x * sticker.depth;
      const y = now.y * sticker.depth;
      sticker.element.style.transform = "translate(" + x + "px, " + y + "px) rotate(" + sticker.turn + ")";
    });
  }

  function stepSpring(time) {
    // Seconds since the last frame (never a huge jump after the tab was hidden)
    const seconds = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;
    now.speedX += ((target.x - now.x) * STIFFNESS - now.speedX * DAMPING) * seconds;
    now.speedY += ((target.y - now.y) * STIFFNESS - now.speedY * DAMPING) * seconds;
    now.x += now.speedX * seconds;
    now.y += now.speedY * seconds;
    drawHero();
    const settled =
      Math.abs(target.x - now.x) < 0.001 && Math.abs(target.y - now.y) < 0.001 &&
      Math.abs(now.speedX) < 0.001 && Math.abs(now.speedY) < 0.001;
    if (settled) {
      running = false; // nothing moves, so nothing runs
    } else {
      requestAnimationFrame(stepSpring);
    }
  }

  function startSpring() {
    if (!running) {
      running = true;
      lastTime = performance.now();
      requestAnimationFrame(stepSpring);
    }
  }

  heroSection.addEventListener("mousemove", function (event) {
    target.x = (event.clientX / window.innerWidth) * 2 - 1;
    target.y = (event.clientY / window.innerHeight) * 2 - 1;
    startSpring();
  });
  heroSection.addEventListener("mouseleave", function () {
    target.x = 0;
    target.y = 0;
    startSpring();
  });
}

// ---------- 9b. The closing band: Sarry celebrates with the button ----------

// She stands still, pointing at the words, and scrolling doesn't move her. She only celebrates
// when someone reaches for the button: mouse on it, keyboard on it, or a finger pressing it.
const ctaButton = document.querySelector(".cta .pill");
const ctaSarry = document.querySelector(".cta-sarry");

if (ctaButton && ctaSarry && !reduceMotion) {
  function celebrate() {
    setMove(ctaSarry, "celebrate");
    playSarry(ctaSarry, true);
  }

  function backToPointing() {
    setMove(ctaSarry, "point");
    // If she's still jumping, the end of the jump picks up the pointing pose by itself
    if (ctaSarry.dataset.playing !== "yes") {
      ctaSarry.src = ctaSarry.dataset.end;
    }
  }

  ctaButton.addEventListener("mouseenter", celebrate);
  ctaButton.addEventListener("mouseleave", backToPointing);
  ctaButton.addEventListener("focus", function () {
    // Only the keyboard: a mouse click or a tap also "focuses" the button
    if (ctaButton.matches(":focus-visible")) {
      celebrate();
    }
  });
  ctaButton.addEventListener("blur", backToPointing);
  ctaButton.addEventListener("pointerdown", function (event) {
    if (event.pointerType === "touch") {
      celebrate();
    }
  });
}

// ---------- 10. Questions: Sarry "types" for a moment, then answers ----------

// While an answer is open she points at the chat (some questions have their own move, in the
// question's data-move); when they're all closed she goes back to thinking.
const faqItems = document.querySelectorAll(".faq.chat details");
const faqSarry = document.querySelector(".faq-sarry img");

faqItems.forEach(function (item) {
  const bubble = item.querySelector(".a-bubble");
  item.addEventListener("toggle", function () {
    const anyOpen = document.querySelector(".faq.chat details[open]") !== null;
    let nextMove = anyOpen ? "point" : "think";
    if (item.open && item.dataset.move) {
      nextMove = item.dataset.move;
    }
    if (faqSarry.dataset.anim.indexOf(nextMove) === -1) {
      setMove(faqSarry, nextMove);
      if (reduceMotion) {
        faqSarry.src = faqSarry.dataset.end;
      } else {
        playSarry(faqSarry, true);
      }
    }
    if (!item.open || reduceMotion) {
      return;
    }
    bubble.classList.add("is-typing");
    setTimeout(function () {
      bubble.classList.remove("is-typing");
    }, 400);
  });
});

// The website's small interactive parts. Plain JavaScript, no libraries.
//  1. The listahan notebook (2 PM): tap a name to mark it paid.
//  2. The day story: a sky that goes from sunrise to night as you scroll.
//  3. Sarry (from Mikkei's video) plays her move when she scrolls into view or is tapped.
//  4. Phones: a "Join the test" button stays at the bottom while you read.
//  5. The closing band: Sarry celebrates when you reach for the button.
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

// Sarry's move files, downloaded once and kept in memory (used by parts 3 and 5)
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

// ---------- 1. The listahan notebook ----------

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

// ---------- 2. The day story ----------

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

// ---------- 3. Sarry plays her move ----------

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
  // restart (the closing band's button): stop the move she's in and start the new one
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

// ---------- 4. The bottom button on phones ----------

// Shown after the hero, hidden again once "Try Sarry" or the closing band is on screen,
// so it never sits on top of the same button.
const stickyGet = document.querySelector(".sticky-get");

if (stickyGet && canObserve) {
  const hero = document.querySelector(".hero");
  // Hidden where the same button is already on screen
  const targets = [
    document.querySelector("#get"),
    document.querySelector(".section-cta")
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

// ---------- 5. The closing band: Sarry celebrates with the button ----------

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


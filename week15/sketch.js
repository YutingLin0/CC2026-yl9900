
/*
  LULU'S LITTLE ROOM — Creative Coding Final Project

  Interactions:
  - Pinch and drag objects to care for Lulu
  - Drag Lulu to bed to sleep
  - Use two hands around Lulu to pet her

  Room lighting follows the computer's local time

  Libraries and references:
  p5.js: https://p5js.org/
  ml5.js HandPose: https://ml5js.org/

  AI acknowledgement:
  I used an LLM to assist with coding, debugging, and code organization
*/

// Variables

let video;
let handPose;
let hands = [];
let scene;

// Smaller drawing surface for pixel art
const W = 560;
const H = 390;

// Shared colors
const ink = "#4b4850";
const cream = "#fff2df";
const pink = "#f3a5b4";
const green = "#83dc67";

// Lulu's status values
let food = 60;
let water = 60;
let happy = 50;
let fatigue = 20;

// Record when each full bar's 5-second hold ends
let foodFullUntil = 0;
let waterFullUntil = 0;
let happyFullUntil = 0;

// Lulu's position and flower state
let pet = { x: 300, y: 255 };
let bloomed = false;

// Feedback messages and animations
let message = "Welcome home, Lulu!";
let action = "";
let actionStart = 0;
let sleepUntil = 0;

// Local computer time
let localHour = 12;
let localMinute = 0;
let timeOfDay = "Day";

// Objects on the table
// homeX and homeY are the positions objects return to
let items = [
  { type: "orange", x: 110, y: 268, homeX: 110, homeY: 268 },
  { type: "bottle", x: 165, y: 266, homeX: 165, homeY: 266 },
  { type: "ball", x: 218, y: 267, homeX: 218, homeY: 267 }
];

// Store information about the two tracked hands
let fingers = [
  { down: false, held: "", x: -100, y: -100 },
  { down: false, held: "", x: -100, y: -100 }
];
// Prevent repeated petting every frame
let lastPet = 0;

async function setup() {
  createCanvas(1120, 780);
  noSmooth();

  // Create a smaller drawing layer for pixel art
  scene = createGraphics(W, H);
  scene.textFont("monospace");

  // Read the computer's local time
  getLocalTime();

  // Start the webcam
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  // Load ml5 HandPose to track up to two hands
  handPose = await ml5.handPose({ maxHands: 2 });
  handPose.detectStart(video, gotHands);
}

// Receive updated hand positions from the model
function gotHands(results) {
  hands = results;
}

// Use p5.js to get the computer's local hour and minute
function getLocalTime() {
  localHour = hour();
  localMinute = minute();

  // Choose the room's appearance based on the hour
  if (localHour >= 6 && localHour < 11) {
    timeOfDay = "Morning";
  } else if (localHour >= 11 && localHour < 17) {
    timeOfDay = "Day";
  } else if (localHour >= 17 && localHour < 20) {
    timeOfDay = "Evening";
  } else {
    timeOfDay = "Night";
  }
}

function draw() {
  scene.background("#fffaf5");

  // Refresh the computer's time approximately once per second
  if (frameCount % 60 === 0) {
    getLocalTime();
  }

  // Hold a full status bar for five seconds
  if (food === 100 && foodFullUntil === 0) {
    foodFullUntil = millis() + 5000;
  }
  if (water === 100 && waterFullUntil === 0) {
    waterFullUntil = millis() + 5000;
  }
  if (happy === 100 && happyFullUntil === 0) {
    happyFullUntil = millis() + 5000;
  }

  // Slowly decrease status values every 300 frames
  if (frameCount % 300 === 0) {
    if (millis() >= foodFullUntil) {
      food = max(0, food - 1);
    }
    if (millis() >= waterFullUntil) {
      water = max(0, water - 1);
    }
    if (millis() >= happyFullUntil) {
      happy = max(0, happy - 1);
    }

    // Fatigue level increases over time
    fatigue = min(100, fatigue + 2);
  }

  // Reset timers after the bars decrease below 100
  if (food < 100) foodFullUntil = 0;
  if (water < 100) waterFullUntil = 0;
  if (happy < 100) happyFullUntil = 0;

  // Sleeping decreases fatigue
  if (sleepUntil > frameCount) {
    if (frameCount % 10 === 0) {
      fatigue = max(0, fatigue - 2);
    }

  } else if (sleepUntil !== 0) {
    // Return Lulu to the center when sleeping ends
    sleepUntil = 0;
    pet.x = 300;
    pet.y = 255;
    message = "Lulu woke up refreshed!";
  }

  // Flower blooms when all positive stats are full and fatigue is below 10
  if (
    food === 100 &&
    water === 100 &&
    happy === 100 &&
    fatigue < 10 &&
    !bloomed
  ) {
    bloomed = true;
    message = "Lulu's flower has bloomed!";
  }

  // Stop the current reaction animation after 95 frames
  if (action !== "" && frameCount - actionStart > 95) {
    action = "";
  }

  // Draw room elements in layers
  drawTop();
  drawLocalTime();
  drawRoom();
  drawFurniture();
  drawStory();
  drawLulu();
  drawItems();
  drawCamera();

  // Process gestures and draw fingertip cursors
  checkHands();
  drawCursors();

  // Enlarge the smaller drawing layer without blurring
  image(scene, 0, 0, width, height);
}

// Start a reaction and update Lulu's message
function startAction(name, words) {
  action = name;
  actionStart = frameCount;
  message = words;
}

// Top status bars
function drawTop() {
  scene.noStroke();
  scene.fill(ink);
  scene.textAlign(LEFT);

  // Game title
  scene.textSize(20);
  scene.text("LULU'S LITTLE ROOM", 16, 28);

  // Four status bars
  drawBar("FOOD", food, 18, 62, "#f4a039", false);
  drawBar("WATER", water, 146, 62, "#85b3dc", false);
  drawBar("HAPPY", happy, 274, 62, "#f36e62", false);
  drawBar("FATIGUE", fatigue, 402, 62, "#baa7de", true);
}

// Draw a status bar and change its color based on value
function drawBar(name, value, x, y, barColor, reverse) {
  scene.fill(ink);
  scene.textSize(10);
  scene.textAlign(LEFT);
  scene.text(name, x, y);

  if (reverse) {
    // High fatigue is bad
    if (value > 75) {
      scene.fill("#e45d59");
    } else if (value > 50) {
      scene.fill("#f3ca52");
    } else {
      scene.fill(barColor);
    }
  } else {
    // Low food, water, and happiness are bad
    if (value < 25) {
      scene.fill("#e45d59");
    } else if (value < 50) {
      scene.fill("#f3ca52");
    } else {
      scene.fill(barColor);
    }
  }
  // Filled portion of bar
  scene.rect(x, y + 7, value * 0.97, 9);

  // Bar outline
  scene.noFill();
  scene.stroke(ink);
  scene.strokeWeight(2);
  scene.rect(x, y + 7, 97, 9);
  scene.noStroke();
}

// Display the computer's time in a 12-hour format
function drawLocalTime() {
  let hour = localHour % 12;
  if (hour === 0) {
    hour = 12;
  }
  let ampm = "AM";
  if (localHour >= 12) {
    ampm = "PM";
  }

  scene.fill("#8b7787");
  scene.textAlign(LEFT);
  scene.textSize(9);

  // nf() adds a leading zero to single-digit minutes
  scene.text(
    "LOCAL TIME  " +
    hour + ":" +
    nf(localMinute, 2) + " " +
    ampm + "  |  " +
    timeOfDay,
    18,
    89
  );
}

// Room aesthetic based on time
function drawRoom() {
  // Default daytime colors
  let wallColor = "#fff8ed";
  let floorColor = "#f6e9dc";
  let skyColor = "#d4eaf5";

  // Change wall, floor, and sky based on time
  if (timeOfDay === "Morning") {
    wallColor = "#fff1df";
    floorColor = "#f3dfce";
    skyColor = "#f9d5bd";

  } else if (timeOfDay === "Evening") {
    wallColor = "#f5e6e4";
    floorColor = "#e8d6df";
    skyColor = "#dcabc5";

  } else if (timeOfDay === "Night") {
    wallColor = "#b9b5ce";
    floorColor = "#aaa1bd";
    skyColor = "#465d8b";
  }

  // Main room walls
  scene.stroke("#c5b9b1");
  scene.strokeWeight(2);
  scene.fill(wallColor);
  scene.rect(12, 95, 536, 228);

  // Floor
  scene.noStroke();
  scene.fill(floorColor);
  scene.rect(14, 265, 532, 58);

  scene.fill("#dfcebf");
  scene.rect(14, 261, 532, 4);

  // Window frame
  scene.fill("#c5b9b1");
  scene.rect(44, 116, 94, 72);

  // Sky
  scene.fill(skyColor);
  scene.rect(50, 121, 82, 60);

  if (timeOfDay === "Night") {
    // Moon
    scene.fill("#fff2c1");
    scene.rect(105, 130, 13, 13);

    // Stars
    scene.fill("#fff8d8");
    scene.rect(66, 133, 3, 3);
    scene.rect(81, 145, 2, 2);
    scene.rect(119, 160, 3, 3);
    scene.rect(65, 159, 2, 2);

  } else {
    // Sun
    scene.fill("#f7d56b");
    scene.rect(108, 132, 12, 12);
  }

  // Landscape changes at night and evening
  if (timeOfDay === "Night") {
    scene.fill("#35496a");
  } else if (timeOfDay === "Evening") {
    scene.fill("#9fa6a5");
  } else {
    scene.fill("#aed7a6");
  }
  scene.rect(50, 165, 82, 16);

  // Window dividers
  scene.fill("#c5b9b1");
  scene.rect(88, 116, 3, 72);
  scene.rect(44, 151, 94, 3);
  scene.rect(38, 188, 106, 5);

  // Wall picture
  scene.fill("#d8b7b8");
  scene.rect(212, 122, 52, 49);

  scene.fill("#fff7e9");
  scene.rect(217, 127, 42, 39);

  scene.fill(pink);
  scene.textSize(21);
  scene.text("♥", 226, 154);

  // Rug
  scene.fill("#e9cddd");
  scene.ellipse(308, 289, 190, 40);

  scene.fill("#f8e7ee");
  scene.ellipse(308, 289, 154, 26);
}

// Room furniture
function drawFurniture() {

  // Wall shelf
  scene.fill("#ae8e79");
  scene.rect(156, 194, 76, 5);

  // Shelf decorations
  scene.fill("#9bc6aa");
  scene.rect(169, 181, 11, 13);

  scene.fill("#8daed2");
  scene.rect(184, 184, 9, 10);

  scene.fill(pink);
  scene.rect(197, 178, 10, 16);

  scene.fill("#f0d57a");
  scene.rect(210, 182, 8, 12);

  // Wooden table
  scene.fill("#b58d75");
  scene.rect(67, 286, 180, 7);
  scene.rect(73, 293, 7, 30);
  scene.rect(234, 293, 7, 30);

  // Tabletop
  scene.fill("#fff3dc");
  scene.rect(71, 282, 176, 4);

  // Lamp stand
  scene.fill("#a77c82");
  scene.rect(373, 224, 3, 38);
  scene.rect(365, 262, 19, 4);

  // Lamp glows at night
  if (timeOfDay === "Night") {
    scene.fill(255, 218, 138, 65);
    scene.ellipse(375, 227, 110, 110);

    scene.fill(255, 226, 159, 85);
    scene.ellipse(375, 227, 60, 60);
  }

  // Lamp shade changes color at night
  if (timeOfDay === "Night") {
    scene.fill("#ffe5a6");
  } else {
    scene.fill("#e7bb6a");
  }

  // Lamp light
  scene.rect(360, 206, 30, 18);
  scene.fill("#b58b76");
  scene.rect(360, 223, 30, 2);

  // Bookshelf
  scene.fill("#b79a86");
  scene.rect(480, 182, 42, 88);

  scene.fill("#fbebd7");
  scene.rect(486, 188, 30, 72);

  scene.fill("#b79a86");
  scene.rect(486, 230, 30, 4);

  // Books
  scene.fill("#88b6c5");
  scene.rect(489, 205, 7, 24);

  scene.fill(pink);
  scene.rect(498, 209, 6, 20);

  scene.fill("#c7b4e0");
  scene.rect(506, 201, 7, 28);

  // Plant pot
  scene.fill("#cfa38c");
  scene.rect(22, 246, 30, 19);

  // Plant stems and leaves
  scene.fill("#6fb26c");
  scene.rect(35, 216, 5, 30);
  scene.rect(22, 221, 14, 9);
  scene.rect(40, 210, 12, 9);

  // Bed frame
  scene.fill("#9e7a74");
  scene.rect(405, 272, 122, 15);
  scene.rect(413, 287, 8, 28);
  scene.rect(513, 287, 8, 28);

  // Mattress
  scene.fill("#f9e7e0");
  scene.rect(409, 250, 110, 22);

  // Blanket
  scene.fill("#dbbcd6");
  scene.rect(423, 256, 90, 16);

  // Pillow
  scene.fill("#fffaf8");
  scene.rect(413, 250, 24, 13);

  scene.fill(ink);
  scene.textSize(9);
  scene.textAlign(CENTER);
  scene.text("BED", 466, 308);
}

// Show a small mirrored webcam in the upper right
function drawCamera() {
  let x = 492;
  let y = 7;

  // Camera frame
  scene.fill(255);
  scene.stroke(ink);
  scene.rect(x, y, 56, 40);

  // Mirrored webcam image
  scene.push();
  scene.translate(x + 53, y + 3);
  scene.scale(-1, 1);
  scene.image(video, 0, 0, 50, 34);
  scene.pop();
}

// Draw the orange, water bottle, and soccer ball
function drawItems() {
  for (let i = 0; i < items.length; i++) {
    let item = items[i];
    // Move drawing origin to the item's position
    scene.push();
    scene.translate(item.x, item.y);

    if (item.type === "orange") {
      drawOrange();
    } else if (item.type === "bottle") {
      drawBottle();
    } else if (item.type === "ball") {
      drawBall();
    }
    scene.pop();
  }

  // Labels for the items
  scene.fill(ink);
  scene.textSize(9);
  scene.text("ORANGE", items[0].x, items[0].y + 28);
  scene.text("WATER", items[1].x, items[1].y + 30);
  scene.text("BALL", items[2].x, items[2].y + 29);
}

// Orange
function drawOrange() {
  // Dark outline
  scene.fill(ink);
  scene.rect(-13, -13, 26, 27);
  scene.rect(-16, -7, 32, 16);

  // Orange interior
  scene.fill("#f4a039");
  scene.rect(-11, -11, 22, 23);
  scene.rect(-14, -5, 28, 12);

  // Stem and leaf
  scene.fill("#73c967");
  scene.rect(0, -20, 4, 8);
  scene.rect(3, -19, 10, 5);

  // Highlight
  scene.fill("#ffcb74");
  scene.rect(-8, -5, 4, 7);
}

// Water bottle
function drawBottle() {
  // Dark outline
  scene.fill(ink);
  scene.rect(-10, -18, 20, 34);

  // Bottle body
  scene.fill("#8ab9d9");
  scene.rect(-8, -16, 16, 30);

  // Cap
  scene.fill("#e8f4fc");
  scene.rect(-11, -21, 22, 6);

  scene.fill("#7299b5");
  scene.rect(-6, -24, 12, 4);

  // Label
  scene.fill("#f7fcff");
  scene.rect(-8, -4, 16, 9);
}

// Soccer ball
function drawBall() {
  // Dark outline
  scene.fill(ink);
  scene.ellipse(0, 0, 29, 29);

  // White center
  scene.fill("#fffefa");
  scene.ellipse(0, 0, 25, 25);

  // Soccer ball patches
  scene.fill(ink);
  scene.rect(-5, -4, 10, 10);
  scene.rect(-10, 7, 6, 4);
  scene.rect(5, -10, 5, 6);
  scene.rect(-11, -10, 7, 6);
  scene.rect(8, 2, 5, 5);
}

function drawLulu() {
  // Check whether Lulu is unhappy or tired
  let droopy =
    food < 25 ||
    water < 25 ||
    happy < 25 ||
    fatigue > 75;

  let sleeping = sleepUntil > frameCount;

  // Bounce during positive interactions
  let bounce = 0;
  if (
    action === "play" ||
    action === "feed" ||
    action === "pet"
  ) {
    bounce = sin(frameCount * 0.3) * 2;
  }

  scene.push();
  // Position and scale Lulu
  scene.translate(pet.x, pet.y + bounce);
  scene.scale(2.35);

  // Shadow
  scene.noStroke();
  scene.fill("#e9c9cc");
  scene.ellipse(0, 9, 43, 8);

  // Pixelated body outline
  scene.fill(ink);
  scene.rect(-11, -24, 22, 4);
  scene.rect(-16, -20, 32, 5);
  scene.rect(-20, -15, 40, 16);
  scene.rect(-16, 2, 32, 7);
  scene.rect(-13, 8, 10, 5);
  scene.rect(4, 8, 9, 5);

  // Cream body
  scene.fill(cream);
  scene.rect(-10, -22, 20, 5);
  scene.rect(-15, -18, 30, 6);
  scene.rect(-18, -13, 36, 15);
  scene.rect(-14, 1, 28, 6);
  scene.rect(-11, 6, 7, 4);
  scene.rect(4, 6, 7, 4);

  // Pink cheeks
  scene.fill("#f6bac2");
  scene.rect(-15, -7, 7, 3);
  scene.rect(8, -7, 7, 3);

  // Expression changes with Lulu's condition
  drawFace(sleeping, droopy);

  // Flower stem
  scene.fill("#68b85a");
  scene.rect(-2, -42, 4, 21);

  // Leaf outlines
  scene.fill(ink);
  scene.rect(-17, -39, 15, 7);
  scene.rect(2, -39, 15, 7);

  // Green leaves
  scene.fill(green);
  scene.rect(-16, -38, 13, 4);
  scene.rect(3, -38, 13, 4);

  // Flower changes based on Lulu's status
  drawFlower(sleeping, droopy);
  scene.pop();

  // Show reaction animations
  drawAnimations();
}

// Lulu's expressions
function drawFace(sleeping, droopy) {
  scene.fill(ink);

  if (sleeping) {
    // Closed eyes
    scene.rect(-10, -11, 6, 2);
    scene.rect(4, -11, 6, 2);
    scene.rect(-1, -4, 2, 2);

  } else if (action === "pet" || action === "play") {
    // Happy expression
    drawHappyFace();

  } else if (action === "feed") {
    // Winking while eating
    scene.rect(-10, -11, 6, 2);
    scene.rect(5, -13, 3, 7);

    // Mouth opens and closes
    if (frameCount % 16 < 8) {
      scene.rect(-4, -5, 8, 5);
    } else {
      scene.rect(-3, -3, 6, 2);
    }

  } else if (action === "drink") {
    // Drinking expression
    scene.rect(-10, -11, 6, 2);
    scene.rect(4, -11, 6, 2);
    scene.rect(-2, -5, 4, 4);

  } else if (droopy) {
    // Sad expression
    scene.rect(-10, -10, 6, 1);
    scene.rect(4, -10, 6, 1);
    scene.rect(-3, -2, 6, 1);

  } else if (bloomed) {
    drawHappyFace();

  } else {
    // Normal expression
    scene.rect(-8, -13, 3, 7);
    scene.rect(5, -13, 3, 7);
    scene.rect(-3, -6, 6, 2);
    scene.rect(-1, -4, 2, 2);
  }
}

// Happy expression
function drawHappyFace() {
  scene.fill(ink);

  // Eyes
  scene.rect(-8, -13, 3, 7);
  scene.rect(5, -13, 3, 7);

  // Open mouth
  scene.rect(-5, -6, 10, 6);

  // Tongue
  scene.fill(pink);
  scene.rect(-2, -3, 4, 2);
}

// Flower
function drawFlower(sleeping, droopy) {
  scene.fill(ink);

  if (sleeping || droopy) {
    // Drooping flower
    scene.rect(0, -51, 9, 11);

    scene.fill(pink);
    scene.rect(1, -50, 7, 9);

  } else if (bloomed) {
    // Fully opened flower
    scene.rect(-7, -58, 14, 20);
    scene.rect(-13, -52, 26, 9);

    scene.fill(pink);
    scene.rect(-6, -57, 12, 18);
    scene.rect(-12, -51, 24, 7);

    // Yellow center
    scene.fill("#fbd96b");
    scene.rect(-3, -49, 6, 6);

  } else {
    // Small flower bud
    scene.rect(-7, -52, 14, 13);
    scene.fill(pink);
    scene.rect(-6, -51, 12, 11);
    scene.rect(-3, -55, 6, 4);
  }
}

// Animagions when interacting
function drawAnimations() {
  scene.textAlign(CENTER);

  // Frames since an action started
  let t = frameCount - actionStart;

  // Petting: floating hearts
  if (action === "pet") {
    scene.fill("#df7292");
    scene.textSize(23);
    scene.text("♥", pet.x + 48, pet.y - 90 - t * 0.3);
    
    scene.textSize(16);
    scene.text("♥", pet.x - 45, pet.y - 70 - t * 0.4);
  }

  // Feeding: orange travels toward Lulu
  if (action === "feed") {
    let bite = t % 30;
    // Move orange closer to mouth
    let orangeX = map(bite, 0, 30, pet.x + 88, pet.x + 15);

    // Orange gradually shrinks
    let size = map(bite, 0, 30, 0.75, 0.15);

    scene.push();
    scene.translate(orangeX, pet.y - 18);
    scene.scale(size);
    drawOrange();
    scene.pop();

    // Crumbs appear after each bite
    if (bite > 15) {
      scene.fill("#f4a039");
      scene.rect(pet.x + 23 + sin(t * 0.3) * 6, pet.y - 25 - bite * 0.4, 4, 4);
      scene.rect(pet.x + 10 - sin(t * 0.4) * 7, pet.y - 17 - bite * 0.3, 3, 3);
    }
  }

  // Drinking: bottle tilts and water falls
  if (action === "drink") {
    scene.push();
    scene.translate(pet.x + 38, pet.y - 24);
    scene.rotate(sin(t * 0.15) * 0.25 - 0.35);
    scene.scale(0.55);
    drawBottle();
    scene.pop();

    // Animated water drops
    scene.fill("#85b3dc");
    let drop = t % 24;

    scene.rect(pet.x + 18, pet.y - 34 + drop, 4, 6);
    scene.rect(pet.x + 26, pet.y - 44 + ((drop + 12) % 24), 3, 5);

    // Sparkle
    if (t > 35) {
      scene.fill("#a7d8f0");
      scene.textSize(18);
      scene.text("*", pet.x - 40, pet.y - 45);
    }
  }

  // Playing: bouncing soccer ball
  if (action === "play") {
    let ballX = pet.x + 35 + t * 1.25;

    // Sine wave creates the bouncing path
    let ballY =
      pet.y + 8 - abs(sin(t * 0.16)) * 24;

    scene.push();
    scene.translate(ballX, ballY);
    scene.scale(0.8);
    drawBall();
    scene.pop();

    // Motion lines
    scene.stroke("#9c8c9c");
    scene.strokeWeight(2);

    scene.line(ballX - 25, ballY, ballX - 15, ballY);
    scene.line(ballX - 30, ballY + 8, ballX - 20, ballY + 8);
    scene.noStroke();
  }

  // Sleeping: floating Zzz
  if (sleepUntil > frameCount) {
    scene.textStyle(BOLD);
    scene.textSize(19);

    scene.stroke(255);
    scene.strokeWeight(4);
    scene.fill("#66527e");

    scene.text(
      "Zzz",
      pet.x + 40,
      pet.y - 98 + sin(frameCount * 0.08) * 3
    );

    scene.noStroke();
    scene.textStyle(NORMAL);
  }

  // Bloom: sparkles around Lulu
  if (bloomed) {
    scene.fill("#f0c84e");
    scene.textSize(16);
    scene.text("*", pet.x - 42, pet.y - 58);
    scene.text("*", pet.x + 42, pet.y - 54);
  }
}

// Bottom message box
function drawStory() {
  scene.fill("#fffdf8");
  scene.stroke("#d6c5bd");
  scene.strokeWeight(1);
  scene.rect(12, 333, 536, 41);

  scene.noStroke();

  // Display Lulu's current reaction
  scene.fill(ink);
  scene.textAlign(LEFT);
  scene.textSize(12);
  scene.text(message, 22, 350);

  // Gesture instructions
  scene.fill("#967c8a");
  scene.textSize(9);
  scene.text("PINCH + DRAG OBJECTS    |    TWO HANDS = PET", 22, 365);
}

// Hand tracking
function checkHands() {
  // Check both possible hands
  for (let i = 0; i < 2; i++) {
    let f = fingers[i];
    let hand = hands[i];
    // Reset when a hand disappears
    if (
      !hand ||
      !hand.index_finger_tip ||
      !hand.thumb_tip
    ) {
      if (f.down) {
        releaseObject(f.held, f.x, f.y);
      }
      f.down = false;
      f.held = "";
      f.x = -100;
      f.y = -100;
      continue;
    }

    // Get thumb and index fingertip positions
    let index = hand.index_finger_tip;
    let thumb = hand.thumb_tip;

    // Map webcam coordinates to the game
    // Reverse X so movement feels mirrored
    f.x = map(index.x, 640, 0, 0, W);
    f.y = map(index.y, 0, 480, 0, H);

    // Measure distance between thumb and index finger
    let gap = dist(
      index.x, index.y,
      thumb.x, thumb.y
    );

    // Pinch to select an object
    if (gap < 35 && !f.down) {f.down = true; f.held = pickObject(f.x, f.y);}

    // Open fingers to release the object
    if (gap > 55 && f.down) {
      releaseObject(f.held, f.x, f.y);
      f.down = false;
      f.held = "";
    }

    // Move selected object while pinching
    if (f.down) {moveObject(f.held, f.x, f.y);}
  }

  // Two-hand petting
  if (
    hands.length >= 2 &&
    !fingers[0].down &&
    !fingers[1].down &&
    sleepUntil === 0 &&
    frameCount - lastPet > 180
  ) {
    let a = fingers[0];
    let b = fingers[1];

    // Find which hand is on the left and right
    let left = min(a.x, b.x);
    let right = max(a.x, b.x);

    // Both hands must be close to Lulu
    if (
      left > pet.x - 135 &&
      left < pet.x - 35 &&
      right > pet.x + 35 &&
      right < pet.x + 135 &&
      abs(a.y - pet.y) < 70 &&
      abs(b.y - pet.y) < 70
    ) {
      happy = min(100, happy + 15);
      startAction("pet", "Lulu loves your two-hand pats!");

      // Start petting cooldown
      lastPet = frameCount;
    }
  }
}

// Pick up objects
function pickObject(x, y) {
  // Check whether the fingertip is near an object
  for (let i = 0; i < items.length; i++) {
    if (dist(x, y, items[i].x, items[i].y) < 24) {
      return items[i].type;
    }
  }
  // Check whether the fingertip is near Lulu
  if (dist(x, y, pet.x, pet.y - 28) < 52 && sleepUntil === 0) {
    return "pet";
  }
  // No object selected
  return "";
}

// Drag objects
function moveObject(name, x, y) {
  if (name === "pet") {
    // Move Lulu but keep her inside the room
    pet.x = constrain(x, 60, 500);
    pet.y = constrain(y + 28, 185, 276);

  } else {
    // Move whichever item is currently being held
    for (let item of items) {
      if (item.type === name) {
        item.x = constrain(x, 30, 520);
        item.y = constrain(y, 130, 312);
      }
    }
  }
}

// Release objects
function releaseObject(name, x, y) {
  // Dragging Lulu onto the bed makes her sleep
  if (name === "pet") {
    if (pet.x > 398 && pet.y > 224) {
      pet.x = 455;
      pet.y = 256;

      // Sleep for 220 frames
      sleepUntil = frameCount + 220;
      startAction("sleep", "Shhh... Lulu is resting.");

    } else {
      // Return Lulu to the center
      pet.x = 300;
      pet.y = 255;
    }
  }

  // Check whether an item is released onto Lulu
  for (let item of items) {
    if (item.type === name) {
      if (
        dist(item.x, item.y, pet.x, pet.y - 25) < 70 &&
        sleepUntil === 0
      ) {
        if (name === "orange") {
          // Increase food
          food = min(100, food + 25);
          startAction("feed", "Yummy! Lulu enjoyed her orange.");

        } else if (name === "bottle") {
          // Increase water
          water = min(100, water + 25);
          startAction("drink", "Lulu feels refreshed!");

        } else if (name === "ball") {
          // Increase happiness and fatigue
          happy = min(100, happy + 22);
          fatigue = min(100, fatigue + 7);
          startAction("play", "GOAL! Lulu kicked the soccer ball!");
        }
      }
      // Return the object to its home position on the table
      item.x = item.homeX;
      item.y = item.homeY;
    }
  }
}

// Hand cursors
function drawCursors() {
  for (let f of fingers) {
    // Hide cursor when no hand is detected
    if (f.x < 0) {
      continue;
    }
    // Cursor turns pink while pinching
    scene.stroke(f.down ? "#ed789b" : ink);
    scene.strokeWeight(2);
    scene.noFill();

    // Pinching makes the cursor smaller
    if (f.down) {
      scene.ellipse(f.x, f.y, 12);
    } else {
      scene.ellipse(f.x, f.y, 19);
    }

    // Small dot at the fingertip
    scene.noStroke();
    scene.fill(pink);
    scene.ellipse(f.x, f.y, 5);
  }
}

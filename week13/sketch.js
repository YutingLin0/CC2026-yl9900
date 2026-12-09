
/*
MY LITTLE PET

Teachable Machine:
Class 1 = Orange
Class 2 = Water
Class 3 = No Object

Model:
https://teachablemachine.withgoogle.com/models/0S5j2zLxF/
*/

let model;
let video;
let petCanvas;

let modelURL = "https://teachablemachine.withgoogle.com/models/0S5j2zLxF/";

let food = 50;
let water = 50;

let label = "Loading...";
let message = "Hello!";
let confidence = 0;

let ready = true;
let checking = false;

let animation = "";
let animationStart = 0;

async function setup() {
  createCanvas(500, 600);
  textFont("monospace");

  // Webcam
  video = createCapture(VIDEO);
  video.size(160, 120);
  video.hide();

  // Pixel art canvas
  petCanvas = createGraphics(50, 50);
  petCanvas.noSmooth();

  // Load model
  model = await tmImage.load(
    modelURL + "model.json",
    modelURL + "metadata.json"
  );

  label = "Ready!";
}

function draw() {
  background(255);

  // Check webcam every 12 frames
  if (
    model &&
    !checking &&
    video.elt.readyState >= 2 &&
    frameCount % 12 === 0
  ) {
    classifyObject();
  }

  // Food and water slowly decrease
  if (frameCount % 180 === 0) {
    food = max(0, food - 2);
    water = max(0, water - 2);
  }

  // Stop animation after 2 seconds
  if (frameCount - animationStart > 120) {
    animation = "";
  }

  drawStatus();
  drawPet();
  drawObjects();

  // Webcam preview
  image(video, 20, 490, 100, 75);

  fill(0);
  noStroke();
  textAlign(LEFT);
  textSize(12);

  text("Camera: " + label, 135, 520);
  text("Confidence: " + confidence + "%", 135, 540);
}

// Recognize objects using Teachable Machine
async function classifyObject() {
  checking = true;

  try {
    let results = await model.predict(video.elt);

    // Find highest confidence prediction
    let best = results[0];

    for (let i = 1; i < results.length; i++) {
      if (results[i].probability > best.probability) {
        best = results[i];
      }
    }

    label = best.className;
    confidence = round(best.probability * 100);

    let name = label.toLowerCase();

    if (best.probability > 0.85) {

      // No object: reset interaction
      if (
        name.includes("background") ||
        name.includes("no object") ||
        name.includes("face") ||
        name.includes("empty") ||
        name === "class 3"
      ) {
        ready = true;
      }

      // Orange: feed pet
      else if (
        (name.includes("orange") || name === "class 1") &&
        ready
      ) {
        food = min(100, food + 20);
        message = "Yummy!";
        animation = "eat";
        animationStart = frameCount;
        ready = false;
      }

      // Water bottle: give water
      else if (
        (name.includes("water") ||
         name.includes("bottle") ||
         name === "class 2") &&
        ready
      ) {
        water = min(100, water + 20);
        message = "Refreshing!";
        animation = "drink";
        animationStart = frameCount;
        ready = false;
      }
    }

  } catch (error) {
    console.log(error);
  }

  checking = false;
}

// Food and water status bars
function drawStatus() {
  fill(0);
  noStroke();
  textAlign(CENTER);

  textSize(23);
  text("MY LITTLE PET", width / 2, 45);

  textSize(16);
  text("FOOD", 135, 90);
  text("WATER", 365, 90);

  // Food bar color
  if (food < 25) {
    fill("red");
  } else if (food < 50) {
    fill("yellow");
  } else {
    fill(0);
  }

  noStroke();
  rect(55, 105, food * 1.6, 18);

  // Water bar color
  if (water < 25) {
    fill("red");
  } else if (water < 50) {
    fill("yellow");
  } else {
    fill(0);
  }

  rect(285, 105, water * 1.6, 18);

  // Black outlines drawn on top
  noFill();
  stroke(0);
  strokeWeight(2);

  rect(55, 105, 160, 18);
  rect(285, 105, 160, 18);
}

// Pixelated virtual pet
function drawPet() {
  petCanvas.background(255);
  petCanvas.noStroke();
  petCanvas.fill(0);

  let happy = food > 40 && water > 40;

  // Bounce while eating or drinking
  let bounce = 0;

  if (animation !== "") {
    bounce = sin(frameCount * 0.3) * 2;
  }

  petCanvas.push();
  petCanvas.translate(0, bounce);

  // Pet body
  petCanvas.rect(16, 8, 18, 2);
  petCanvas.rect(12, 10, 4, 3);
  petCanvas.rect(34, 10, 4, 3);

  petCanvas.rect(9, 13, 3, 5);
  petCanvas.rect(38, 13, 3, 5);

  petCanvas.rect(7, 18, 2, 16);
  petCanvas.rect(41, 18, 2, 16);

  petCanvas.rect(9, 34, 3, 5);
  petCanvas.rect(38, 34, 3, 5);

  petCanvas.rect(12, 39, 5, 3);
  petCanvas.rect(33, 39, 5, 3);

  petCanvas.rect(17, 42, 16, 2);

  // Eyes
  petCanvas.rect(18, 23, 3, 4);
  petCanvas.rect(29, 23, 3, 4);

  // Mouth
  if (animation === "eat" || animation === "drink") {

    // Mouth opens and closes
    if (frameCount % 16 < 8) {
      petCanvas.rect(23, 29, 5, 5);
    } else {
      petCanvas.rect(23, 30, 5, 1);
    }

  } else if (happy) {
    // Happy expression
    petCanvas.rect(23, 30, 4, 2);
    petCanvas.rect(22, 29, 1, 1);
    petCanvas.rect(27, 29, 1, 1);

  } else {
    // Sad expression
    petCanvas.rect(23, 30, 4, 2);
    petCanvas.rect(22, 31, 1, 1);
    petCanvas.rect(27, 31, 1, 1);
  }

  petCanvas.pop();

  // Eating animation
  if (animation === "eat") {
    petCanvas.fill("orange");

    let x = 44 - (frameCount - animationStart) % 30;
    petCanvas.rect(x, 25, 5, 5);
  }

  // Drinking animation
  if (animation === "drink") {
    petCanvas.fill("skyblue");

    let y = (frameCount - animationStart) % 35;
    petCanvas.rect(24, y, 3, 5);
    petCanvas.rect(28, y - 8, 3, 5);
  }

  // Heart during animation
  if (animation !== "") {
    petCanvas.fill("pink");

    petCanvas.rect(10, 5, 2, 2);
    petCanvas.rect(14, 5, 2, 2);
    petCanvas.rect(10, 7, 6, 3);
    petCanvas.rect(12, 10, 2, 2);
  }

  // Enlarge pet without smoothing pixels
  drawingContext.imageSmoothingEnabled = false;
  image(petCanvas, 125, 155, 250, 250);

  // Pet message
  noStroke();
  fill(0);
  textAlign(CENTER);
  textSize(23);
  text(message, width / 2, 435);
}

// Orange and water labels
function drawObjects() {
  stroke(0);
  strokeWeight(2);
  noFill();

  rect(55, 455, 160, 28);
  rect(285, 455, 160, 28);

  noStroke();
  fill(0);
  textAlign(CENTER, CENTER);
  textSize(14);

  text("ORANGE", 135, 469);
  text("WATER BOTTLE", 365, 469);
}

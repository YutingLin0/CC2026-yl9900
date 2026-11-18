
let video;
let handPose;
let hands = [];

// Flower properties
let bloom = 0.4;
let sway = 0;
let wave = 0;
let glitch = 0;
let flowerHue = 280;

// Hand skeleton connections
let connections = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17], [17, 0]
];

async function setup() {
  let canvas = createCanvas(640, 480);
  canvas.parent("week10-sketch");

  colorMode(HSB, 360, 100, 100, 100);
  angleMode(DEGREES);

  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide();

  handPose = await ml5.handPose({ maxHands: 2 });
  handPose.detectStart(video, gotHands);
}

function draw() {
  background(0);

  // Mirrored webcam
  push();
  translate(width, 0);
  scale(-1, 1);
  image(video, 0, 0, width, height);
  pop();

  // Dark overlay
  noStroke();
  fill(0, 0, 0, 80);
  rect(0, 0, width, height);

  // Default flower values
  let newBloom = 0.4;
  let newSway = 0;
  let newWave = 0;
  let newGlitch = 0;

  // One Hand
  if (hands.length > 0) {
    let hand = hands[0];
    let thumb = hand.keypoints[4];
    let index = hand.keypoints[8];

    // Hand movement changes petal direction and curves
    newSway = map(index.x, 0, width, 35, -35);
    newWave = map(index.y, 0, height, 25, -25);

    // Pinching creates ripple effect
    let fingerDistance = dist(
      thumb.x, thumb.y, index.x, index.y
    );

    let handSize = dist(
      hand.keypoints[0].x, hand.keypoints[0].y,
      hand.keypoints[9].x, hand.keypoints[9].y
    );

    if (fingerDistance < handSize * 0.4) {
      newGlitch = 1;
    }
  }

  // Two Hands
  if (hands.length > 1) {
    let finger1 = hands[0].keypoints[8];
    let finger2 = hands[1].keypoints[8];

    // Fingers apart = petals open
    // Fingers together = petals close
    let distance = dist(
      finger1.x, finger1.y,
      finger2.x, finger2.y
    );

    newBloom = constrain(map(distance, 40, 450, 0, 1), 0, 1);

    // Hand height changes petal curves
    let averageY = (finger1.y + finger2.y) / 2;
    newWave = map(averageY, 0, height, 25, -25);
  }

  // Smooth movement
  bloom = lerp(bloom, newBloom, 0.12);
  sway = lerp(sway, newSway, 0.1);
  wave = lerp(wave, newWave, 0.1);
  glitch = lerp(glitch, newGlitch, 0.15);

  flowerHue = 280 + glitch * 40;

  drawFlower();
  drawHands();
}

// Drawing the flower
function drawFlower() {
  push();
  translate(width / 2, 255);

  // Glowing stem
  noFill();
  stroke(flowerHue, 40, 100, 35);
  strokeWeight(7);
  bezier(0, 0, -10, 70, 12, 130, 0, 195);

  stroke(flowerHue, 25, 100, 90);
  strokeWeight(2);
  bezier(0, 0, -10, 70, 12, 130, 0, 195);

  // Leaves
  drawLeaf(-1, 85);
  drawLeaf(1, 120);

  // Five wireframe petals
  for (let i = -2; i <= 2; i++) {
    push();

    // Open, close, and twist
    rotate(i * (3 + bloom * 45) + sway * i / 2);

    // Width changes, but length stays the same
    drawPetal(120, 5 + bloom * 38);

    pop();
  }

  // Flower center
  noStroke();
  fill(flowerHue, 25, 100, 90);
  circle(0, 0, 7);

  pop();
}

// Flower petals
function drawPetal(length, w) {
  noFill();
  strokeWeight(0.8);

  // Repeated outlines create wireframe effect
  for (let i = 0; i < 9; i++) {
    let widthValue = w * (1 - i * 0.09);

    // Petals bend with hand height
    let bend = wave * (1 - i * 0.07);

    // Pinching creates movement in the lines
    let ripple = sin(frameCount * 8 + i * 35) * glitch * 20;

    stroke(flowerHue, 20 + i * 4, 100, 75);

    // Left side
    bezier(
      0, 0,
      -widthValue * 1.5 + bend, -length * 0.35,
      -widthValue * 1.6 + ripple + bend, -length * 0.9,
      bend * 0.5, -length
    );
    // Right side
    bezier(
      0, 0,
      widthValue * 1.5 + bend, -length * 0.35,
      widthValue * 1.6 - ripple + bend, -length * 0.9,
      bend * 0.5, -length
    );
  }
  // Curved center line
  stroke(flowerHue, 20, 100, 70);
  strokeWeight(1);

  bezier(
    0, 0,
    wave * 0.5, -length * 0.3,
    wave, -length * 0.7,
    wave * 0.5, -length
  );
}

// Flower leaves
function drawLeaf(direction, y) {
  push();
  translate(0, y);

  noFill();
  stroke(flowerHue, 35, 100, 80);
  strokeWeight(1);

  for (let i = 0; i < 5; i++) {
    let size = 1 - i * 0.12;

    bezier(
      0, 0,
      direction * 10, -30 * size,
      direction * 65, -55 * size,
      direction * 75, -70 * size
    );

    bezier(
      0, 0,
      direction * 45, -5 * size,
      direction * 75, -35 * size,
      direction * 75, -70 * size
    );
  }

  pop();
}

// Hand tracking visuals
function drawHands() {
  for (let i = 0; i < hands.length; i++) {
    let hand = hands[i];

    // Soft purple skeleton lines
    stroke(flowerHue, 25, 100, 45);
    strokeWeight(1);

    for (let j = 0; j < connections.length; j++) {
      let a = hand.keypoints[connections[j][0]];
      let b = hand.keypoints[connections[j][1]];

      line(width - a.x, a.y, width - b.x, b.y);
    }

    // Glowing landmark points
    for (let j = 0; j < hand.keypoints.length; j++) {
      let p = hand.keypoints[j];
      let x = width - p.x;
      let y = p.y;

      noStroke();
      fill(flowerHue, 30, 100, 18);
      circle(x, y, 16);

      fill(flowerHue, 20, 100, 35);
      circle(x, y, 9);

      fill(flowerHue, 10, 100, 90);
      circle(x, y, 4);
    }

    // Larger glowing circle on index fingertip
    let index = hand.keypoints[8];
    let x = width - index.x;
    let y = index.y;

    noStroke();
    fill(flowerHue, 30, 100, 20);
    circle(x, y, 34);

    noFill();
    stroke(flowerHue, 25, 100, 70);
    strokeWeight(1);
    circle(x, y, 24);

    noStroke();
    fill(flowerHue, 10, 100, 90);
    circle(x, y, 7);
  }
}

function gotHands(results) {
  hands = results;
}

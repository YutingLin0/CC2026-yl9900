
/*
The Rhythm of the NYC Subway

Question:
How does subway ridership change throughout 2024?

Data: MTA Daily Ridership Data 2020–2025

Each circle = one month
Circle size = average daily subway entries
Colors = seasons
*/

let mta;
let totals = [];
let counts = [];
let averages = [];

let minRiders;
let maxRiders;

let monthNames = [
  "JAN", "FEB", "MAR", "APR",
  "MAY", "JUN", "JUL", "AUG",
  "SEP", "OCT", "NOV", "DEC"
];

// Winter, spring, summer, fall
let colors = [
  "#F3A8C2", "#F3A8C2",
  "#81BAA6", "#81BAA6", "#81BAA6",
  "#7EB5E0", "#7EB5E0", "#7EB5E0",
  "#F36E47", "#F36E47", "#F36E47",
  "#F3A8C2"
];

// Layout for the circle and lines
let x = [
  130, 280, 440, 610,
  610, 450, 290, 130,
  130, 290, 450, 610
];

let y = [
  270, 330, 260, 340,
  480, 435, 520, 470,
  655, 720, 655, 725
];

async function setup() {
  mta = await loadTable(
    "data/MTA_Daily_Ridership_Data__2020_-_2025_20261128.csv",
    ",",
    "header"
  );

  createCanvas(760, 880);

  for (let i = 0; i < 12; i++) {
    totals[i] = 0;
    counts[i] = 0;
  }

  // Read CSV
  for (let i = 0; i < mta.getRowCount(); i++) {
    let row = mta.getRow(i);

    let date = row.getString("Date").split("/");
    let month = Number(date[0]) - 1;
    let year = Number(date[2]);

    let riders = row.getString(
      "Subways: Total Estimated Ridership"
    );

    riders = Number(riders.replaceAll(",", ""));

    if (year === 2024 && !isNaN(riders)) {
      totals[month] += riders;
      counts[month]++;
    }
  }

  // Average daily entries for each month
  for (let i = 0; i < 12; i++) {
    averages[i] = totals[i] / counts[i];
  }

  minRiders = min(averages);
  maxRiders = max(averages);
  console.log(averages);
}

function draw() {
  background(238);
  let selected = getHoveredMonth();

  drawGrid();
  drawConnections(selected);
  drawCircles(selected);
  drawLabels();
  drawHeader();
  drawFooter();

  if (selected !== -1) {
    drawTooltip(selected);
  }
}

// Circle diameter based on ridership
function circleSize(i) {
  return map(
    averages[i],
    minRiders,
    maxRiders,
    38,
    106
  );
}

// Background grid
function drawGrid() {
  stroke(207);
  strokeWeight(1);

  for (let i = 60; i <= 700; i += 80) {
    line(i, 215, i, 800);
  }
  for (let i = 215; i <= 800; i += 80) {
    line(60, i, 700, i);
  }
}

// Connect months in chronological order
function drawConnections(selected) {
  stroke(40);
  strokeWeight(1.5);
  for (let i = 0; i < 11; i++) {
    line(x[i], y[i], x[i + 1], y[i + 1]);
  }

  // Highlight neighboring lines on hover
  if (selected !== -1) {
    stroke("#F36E47");
    strokeWeight(3);

    if (selected > 0) {
      line(x[selected - 1], y[selected - 1], x[selected], y[selected]);
    }
    if (selected < 11) {
      line(x[selected], y[selected], x[selected + 1], y[selected + 1]);
    }
  }
}

// Draw colored circles
function drawCircles(selected) {
  for (let i = 0; i < 12; i++) {
    let size = circleSize(i);

    noStroke();
    fill(colors[i]);
    circle(x[i], y[i], size);

    // Outline hovered circle
    if (i === selected) {
      noFill();
      stroke(30);
      strokeWeight(1.5);
      circle(x[i], y[i], size + 12);
    }
  }
}

// Month labels
function drawLabels() {
  textAlign(CENTER, CENTER);
  textSize(15);
  for (let i = 0; i < 12; i++) {
    let size = circleSize(i);
    let labelY = y[i] + size / 2 + 22;

    // Background for APR and AUG
    // APR = index 3, AUG = index 7
    if (i === 3 || i === 7) {
      noStroke();
      fill(238); // Same color as background

      rectMode(CENTER);
      rect(x[i], labelY, 52, 24);
      rectMode(CORNER);
    }
    // Month text
    noStroke();
    fill(30);
    text(monthNames[i], x[i], labelY);
  }
}

// Main title and season key
function drawHeader() {
  fill(25);
  noStroke();
  textAlign(LEFT);

  textSize(30);
  text("HOW DOES NYC SUBWAY RIDERSHIP", 60, 65);
  text("CHANGE THROUGHOUT 2024?", 60, 105);

  // Winter
  noStroke();
  fill("#F3A8C2");
  circle(75, 178, 14);

  fill(50);
  textSize(15);
  text("Winter", 89, 183);

  // Spring
  fill("#81BAA6");
  circle(190, 178, 14);

  fill(50);
  text("Spring", 204, 183);

  // Summer
  fill("#7EB5E0");
  circle(305, 178, 14);

  fill(50);
  text("Summer", 319, 183);

  // Fall
  fill("#F36E47");
  circle(440, 178, 14);

  fill(50);
  text("Fall", 454, 183);
}

// Source footer
function drawFooter() {
  noStroke();
  fill(110);
  textAlign(LEFT);
  textSize(11);

  text(
    "Source: MTA Daily Ridership Data 2020–2025 | Hover over circles for details",
    60,
    851
  );
}

// Find hovered month
function getHoveredMonth() {
  for (let i = 0; i < 12; i++) {
    let d = dist(mouseX, mouseY, x[i], y[i]);

    if (d < circleSize(i) / 2) {
      return i;
    }
  }
  return -1;
}

// Show information when hovering
function drawTooltip(i) {

  // Convert average daily entries into millions
  let value = (averages[i] / 1000000).toFixed(2);

  let boxX = mouseX + 15;
  let boxY = mouseY - 65;

  // Keep tooltip inside canvas
  boxX = constrain(boxX, 5, width - 205);
  boxY = constrain(boxY, 5, height - 75);

  noStroke();
  fill(25);
  rect(boxX, boxY, 200, 65, 5);

  fill(255);
  textAlign(LEFT);

  textSize(17);
  text(monthNames[i] + " 2024", boxX + 12, boxY + 23);

  textSize(12.5);
  text(
    value + " million average daily entries",
    boxX + 12,
    boxY + 46
  );
}

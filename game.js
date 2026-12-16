// =========================================
// PART B — UNITS, CIVILIANS, ZOMBIES ENGINE
// =========================================

// ===============================
// ENTITY ARRAYS
// ===============================
let civilians = [];
let zombies = [];
let units = [];

// ===============================
// HELPER FUNCTIONS
// ===============================

function rand(min, max) {
    return Math.random() * (max - min) + min;
}

function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

// ===============================
// CIVILIAN CLASS
// ===============================
class Civilian {
    constructor() {
        this.x = rand(100, gameCanvas.width - 100);
        this.y = rand(100, gameCanvas.height - 100);
        this.speed = 1.2;
        this.health = 100;
        this.target = { x: rand(0, gameCanvas.width), y: rand(0, gameCanvas.height) };
    }

    update() {
        // Move toward target
        let dx = this.target.x - this.x;
        let dy = this.target.y - this.y;
        let dist = Math.hypot(dx, dy);

        if (dist < 10) {
            this.target = { x: rand(0, gameCanvas.width), y: rand(0, gameCanvas.height) };
        } else {
            this.x += (dx / dist) * this.speed;
            this.y += (dy / dist) * this.speed;
        }

        // Check zombie collision
        zombies.forEach(z => {
            if (distance(this, z) < 20) {
                this.health -= 0.5;
            }
        });

        // Death
        if (this.health <= 0) {
            civilians.splice(civilians.indexOf(this), 1);
        }
    }

    draw() {
        gameCtx.fillStyle = "white";
        gameCtx.beginPath();
        gameCtx.arc(this.x, this.y, 6, 0, Math.PI * 2);
        gameCtx.fill();
    }
}

// ===============================
// ZOMBIE CLASS
// ===============================
class Zombie {
    constructor() {
        this.x = rand(100, gameCanvas.width - 100);
        this.y = rand(100, gameCanvas.height - 100);
        this.speed = 0.9;
        this.health = 80;
    }

    update() {
        // Find nearest civilian
        let target = civilians[0];
        let bestDist = Infinity;

        civilians.forEach(c => {
            let d = distance(this, c);
            if (d < bestDist) {
                bestDist = d;
                target = c;
            }
        });

        // Chase civilian
        if (target) {
            let dx = target.x - this.x;
            let dy = target.y - this.y;
            let dist = Math.hypot(dx, dy);

            if (dist > 1) {
                this.x += (dx / dist) * this.speed;
                this.y += (dy / dist) * this.speed;
            }
        }

        // Check unit bullets
        units.forEach(u => {
            u.bullets.forEach(b => {
                if (distance(this, b) < 10) {
                    this.health -= 20;
                    u.bullets.splice(u.bullets.indexOf(b), 1);
                }
            });
        });

        // Death
        if (this.health <= 0) {
            zombies.splice(zombies.indexOf(this), 1);
        }
    }

    draw() {
        gameCtx.fillStyle = "red";
        gameCtx.beginPath();
        gameCtx.arc(this.x, this.y, 10, 0, Math.PI * 2);
        gameCtx.fill();
    }
}

// ===============================
// UNIT (SOLDIER) CLASS
// ===============================
class Unit {
    constructor() {
        this.x = rand(100, gameCanvas.width - 100);
        this.y = rand(100, gameCanvas.height - 100);
        this.range = 200;
        this.fireRate = 20;
        this.cooldown = 0;
        this.bullets = [];
    }

    update() {
        // Find nearest zombie
        let target = zombies[0];
        let bestDist = Infinity;

        zombies.forEach(z => {
            let d = distance(this, z);
            if (d < bestDist) {
                bestDist = d;
                target = z;
            }
        });

        // Shoot zombie
        if (target && bestDist < this.range) {
            if (this.cooldown <= 0) {
                this.shoot(target);
                this.cooldown = this.fireRate;
            }
        }

        if (this.cooldown > 0) this.cooldown--;

        // Update bullets
        this.bullets.forEach(b => b.update());
    }

    shoot(target) {
        this.bullets.push(new Bullet(this.x, this.y, target));
    }

    draw() {
        gameCtx.fillStyle = "cyan";
        gameCtx.beginPath();
        gameCtx.arc(this.x, this.y, 8, 0, Math.PI * 2);
        gameCtx.fill();

        this.bullets.forEach(b => b.draw());
    }
}

// ===============================
// BULLET CLASS
// ===============================
class Bullet {
    constructor(x, y, target) {
        this.x = x;
        this.y = y;
        this.speed = 6;
        this.target = target;
    }

    update() {
        let dx = this.target.x - this.x;
        let dy = this.target.y - this.y;
        let dist = Math.hypot(dx, dy);

        if (dist < 5) return;

        this.x += (dx / dist) * this.speed;
        this.y += (dy / dist) * this.speed;
    }

    draw() {
        gameCtx.fillStyle = "yellow";
        gameCtx.beginPath();
        gameCtx.arc(this.x, this.y, 3, 0, Math.PI * 2);
        gameCtx.fill();
    }
}

// ===============================
// SPAWN FUNCTIONS
// ===============================
function spawnCivilian() {
    civilians.push(new Civilian());
}

function spawnZombie() {
    zombies.push(new Zombie());
}

function spawnUnit() {
    units.push(new Unit());
}

// Spawn some test entities
for (let i = 0; i < 10; i++) spawnCivilian();
for (let i = 0; i < 5; i++) spawnZombie();
for (let i = 0; i < 3; i++) spawnUnit();

// ===============================
// EXTEND GAME LOOP
// ===============================
const oldGameLoop = gameLoop;

function gameLoop() {
    gameCtx.clearRect(0, 0, gameCanvas.width, gameCanvas.height);

    civilians.forEach(c => { c.update(); c.draw(); });
    zombies.forEach(z => { z.update(); z.draw(); });
    units.forEach(u => { u.update(); u.draw(); });

    requestAnimationFrame(gameLoop);
}

// =========================================
// PART C — WAVES + DIFFICULTY SCALING
// =========================================

let currentWave = 0;
let waveActive = false;
let zombiesToSpawn = 0;
let spawnInterval = 0;

const startWaveBtn = document.getElementById("startWaveBtn");

let money = 0;
let skillPoints = 0;

const moneyDisplay = document.getElementById("money");
const skillDisplay = document.getElementById("skillPoints");
const zombiesKilledDisplay = document.getElementById("zombiesKilled");

let zombiesKilled = 0;

// Override zombie death to count kills
const oldZombieUpdate = Zombie.prototype.update;
Zombie.prototype.update = function () {
    oldZombieUpdate.call(this);

    if (this.health <= 0) {
        zombiesKilled++;
        zombiesKilledDisplay.textContent = zombiesKilled;
        money += 5;
        moneyDisplay.textContent = money;
    }
};

// ===============================
// START WAVE BUTTON
// ===============================
startWaveBtn.addEventListener("click", () => {
    if (!waveActive) {
        startWave();
    }
});

// ===============================
// WAVE LOGIC
// ===============================
function startWave() {
    currentWave++;
    waveActive = true;
    waveDisplay.textContent = currentWave;

    zombiesToSpawn = 10 + currentWave * 5;
    spawnInterval = 60; // frames between spawns

    console.log("Wave " + currentWave + " started!");
}

function updateWaveSystem() {
    if (!waveActive) return;

    // Spawn zombies gradually
    if (zombiesToSpawn > 0) {
        spawnInterval--;
        if (spawnInterval <= 0) {
            spawnZombie();
            zombiesToSpawn--;
            spawnInterval = 40 - currentWave; // faster spawns each wave
            if (spawnInterval < 10) spawnInterval = 10;
        }
    }

    // Check if wave is finished
    if (zombiesToSpawn === 0 && zombies.length === 0) {
        waveActive = false;
        endWave();
    }
}

function endWave() {
    console.log("Wave " + currentWave + " complete!");

    // Rewards
    money += currentWave * 20;
    skillPoints += 1;

    moneyDisplay.textContent = money;
    skillDisplay.textContent = skillPoints;
}

// ===============================
// EXTEND GAME LOOP AGAIN
// ===============================
const oldGameLoopC = gameLoop;

function gameLoop() {
    gameCtx.clearRect(0, 0, gameCanvas.width, gameCanvas.height);

    updateWaveSystem();

    civilians.forEach(c => { c.update(); c.draw(); });
    zombies.forEach(z => { z.update(); z.draw(); });
    units.forEach(u => { u.update(); u.draw(); });

    requestAnimationFrame(gameLoop);
}

// =========================================
// PART D — BATTLE CARDS SYSTEM
// =========================================

const cardButtons = {
    airstrike: document.getElementById("cardAirstrike"),
    artillery: document.getElementById("cardArtillery"),
    drone: document.getElementById("cardDrone"),
    firebomb: document.getElementById("cardFirebomb"),
    barricade: document.getElementById("cardBarricade")
};

let cardCooldowns = {
    airstrike: 0,
    artillery: 0,
    drone: 0,
    firebomb: 0,
    barricade: 0
};

function updateCardUI() {
    for (let card in cardButtons) {
        const btn = cardButtons[card];
        const cd = cardCooldowns[card];

        if (cd > 0) {
            btn.textContent = `${card} (${cd})`;
            btn.style.opacity = 0.5;
        } else {
            btn.textContent = card;
            btn.style.opacity = 1;
        }
    }
}

// ===============================
// CARD EFFECTS
// ===============================

// AIRSTRIKE — kills zombies in a line
function useAirstrike() {
    zombies.forEach(z => {
        if (z.y > gameCanvas.height / 2 - 50 && z.y < gameCanvas.height / 2 + 50) {
            z.health = 0;
        }
    });
}

// ARTILLERY — kills zombies in a radius
function useArtillery() {
    zombies.forEach(z => {
        if (distance(z, { x: gameCanvas.width / 2, y: gameCanvas.height / 2 }) < 200) {
            z.health = 0;
        }
    });
}

// DRONE SCAN — highlights zombies
function useDroneScan() {
    zombies.forEach(z => {
        z.scanGlow = 200;
    });
}

// FIREBOMB — burns zombies over time
function useFirebomb() {
    zombies.forEach(z => {
        if (distance(z, { x: gameCanvas.width / 2, y: gameCanvas.height / 2 }) < 250) {
            z.onFire = 300;
        }
    });
}

// BARRICADE — spawns a temporary wall
let barricades = [];

class Barricade {
    constructor() {
        this.x = gameCanvas.width / 2 - 100;
        this.y = gameCanvas.height / 2;
        this.width = 200;
        this.height = 20;
        this.health = 300;
    }

    update() {
        zombies.forEach(z => {
            if (
                z.x > this.x &&
                z.x < this.x + this.width &&
                z.y > this.y - this.height &&
                z.y < this.y + this.height
            ) {
                this.health -= 0.5;
                z.x -= 1;
            }
        });

        if (this.health <= 0) {
            barricades.splice(barricades.indexOf(this), 1);
        }
    }

    draw() {
        gameCtx.fillStyle = "orange";
        gameCtx.fillRect(this.x, this.y - 10, this.width, 20);
    }
}

// ===============================
// CARD BUTTON HANDLERS
// ===============================
function tryUseCard(cardName, cost, cooldown, action) {
    if (money < cost) return;
    if (cardCooldowns[cardName] > 0) return;

    money -= cost;
    moneyDisplay.textContent = money;

    cardCooldowns[cardName] = cooldown;
    action();
}

cardButtons.airstrike.addEventListener("click", () =>
    tryUseCard("airstrike", 50, 300, useAirstrike)
);

cardButtons.artillery.addEventListener("click", () =>
    tryUseCard("artillery", 40, 250, useArtillery)
);

cardButtons.drone.addEventListener("click", () =>
    tryUseCard("drone", 20, 200, useDroneScan)
);

cardButtons.firebomb.addEventListener("click", () =>
    tryUseCard("firebomb", 35, 300, useFirebomb)
);

cardButtons.barricade.addEventListener("click", () =>
    tryUseCard("barricade", 30, 400, () => barricades.push(new Barricade()))
);

// ===============================
// EXTEND GAME LOOP AGAIN
// ===============================
const oldGameLoopD = gameLoop;

function gameLoop() {
    gameCtx.clearRect(0, 0, gameCanvas.width, gameCanvas.height);

    updateWaveSystem();

    // Update cooldowns
    for (let card in cardCooldowns) {
        if (cardCooldowns[card] > 0) cardCooldowns[card]--;
    }
    updateCardUI();

    // Update firebomb burn
    zombies.forEach(z => {
        if (z.onFire > 0) {
            z.onFire--;
            z.health -= 0.3;
        }
        if (z.scanGlow > 0) z.scanGlow--;
    });

    barricades.forEach(b => { b.update(); b.draw(); });

    civilians.forEach(c => { c.update(); c.draw(); });
    zombies.forEach(z => { z.update(); z.draw(); });
    units.forEach(u => { u.update(); u.draw(); });

    requestAnimationFrame(gameLoop);
}

// =========================================
// PART E — UPGRADES SYSTEM
// =========================================

const upgradeButtons = {
    unitDamage: document.getElementById("upgradeUnitDamage"),
    unitFireRate: document.getElementById("upgradeUnitFireRate"),
    unitRange: document.getElementById("upgradeUnitRange"),

    civSpeed: document.getElementById("upgradeCivSpeed"),
    civHealth: document.getElementById("upgradeCivHealth"),

    airstrikeWidth: document.getElementById("upgradeAirstrikeWidth"),
    barricadeHealth: document.getElementById("upgradeBarricadeHealth"),

    economy: document.getElementById("upgradeEconomy")
};

let upgradeLevels = {
    unitDamage: 0,
    unitFireRate: 0,
    unitRange: 0,

    civSpeed: 0,
    civHealth: 0,

    airstrikeWidth: 0,
    barricadeHealth: 0,

    economy: 0
};

function upgradeCost(level) {
    return 50 + level * 50;
}

// ===============================
// APPLY UPGRADES
// ===============================

function applyUpgrades() {
    // Units
    units.forEach(u => {
        u.damage = 20 + upgradeLevels.unitDamage * 5;
        u.fireRate = Math.max(5, 20 - upgradeLevels.unitFireRate * 2);
        u.range = 200 + upgradeLevels.unitRange * 30;
    });

    // Civilians
    civilians.forEach(c => {
        c.speed = 1.2 + upgradeLevels.civSpeed * 0.2;
        c.healthMax = 100 + upgradeLevels.civHealth * 20;
        if (c.health > c.healthMax) c.health = c.healthMax;
    });

    // Airstrike
    airstrikeWidth = 100 + upgradeLevels.airstrikeWidth * 40;

    // Barricade
    barricadeBaseHealth = 300 + upgradeLevels.barricadeHealth * 100;

    // Economy
    moneyMultiplier = 1 + upgradeLevels.economy * 0.25;
}

// Defaults
let airstrikeWidth = 100;
let barricadeBaseHealth = 300;
let moneyMultiplier = 1;

// Modify money gain
const oldZombieDeath = Zombie.prototype.update;
Zombie.prototype.update = function () {
    oldZombieDeath.call(this);

    if (this.health <= 0) {
        zombiesKilled++;
        zombiesKilledDisplay.textContent = zombiesKilled;

        money += 5 * moneyMultiplier;
        moneyDisplay.textContent = Math.floor(money);
    }
};

// ===============================
// UPGRADE BUTTON HANDLERS
// ===============================

function tryUpgrade(name) {
    const level = upgradeLevels[name];
    const cost = upgradeCost(level);

    if (money < cost) return;

    money -= cost;
    moneyDisplay.textContent = Math.floor(money);

    upgradeLevels[name]++;
    applyUpgrades();
    updateUpgradeUI();
}

for (let key in upgradeButtons) {
    upgradeButtons[key].addEventListener("click", () => tryUpgrade(key));
}

// ===============================
// UPDATE UPGRADE UI
// ===============================
function updateUpgradeUI() {
    for (let key in upgradeButtons) {
        const btn = upgradeButtons[key];
        const level = upgradeLevels[key];
        const cost = upgradeCost(level);

        btn.textContent = `${key} (Lv ${level}) — $${cost}`;
    }
}

updateUpgradeUI();

// ===============================
// EXTEND GAME LOOP AGAIN
// ===============================
const oldGameLoopE = gameLoop;

function gameLoop() {
    gameCtx.clearRect(0, 0, gameCanvas.width, gameCanvas.height);

    updateWaveSystem();

    // Update cooldowns
    for (let card in cardCooldowns) {
        if (cardCooldowns[card] > 0) cardCooldowns[card]--;
    }
    updateCardUI();

    // Firebomb burn
    zombies.forEach(z => {
        if (z.onFire > 0) {
            z.onFire--;
            z.health -= 0.3;
        }
        if (z.scanGlow > 0) z.scanGlow--;
    });

    // Barricades
    barricades.forEach(b => {
        b.update();
        b.draw();
    });

    civilians.forEach(c => { c.update(); c.draw(); });
    zombies.forEach(z => { z.update(); z.draw(); });
    units.forEach(u => { u.update(); u.draw(); });

    requestAnimationFrame(gameLoop);
}

// =========================================
// PART F — GLOBE INFECTION SIMULATION
// =========================================

// Canvas for globe
const globeCanvas = document.getElementById("globeCanvas");
const globeCtx = globeCanvas.getContext("2d");

// Infection data for simplified world map
let countries = [
    { name: "USA", angle: 0, infection: 0 },
    { name: "Canada", angle: 20, infection: 0 },
    { name: "Mexico", angle: 40, infection: 0 },
    { name: "Brazil", angle: 80, infection: 0 },
    { name: "UK", angle: 120, infection: 0 },
    { name: "France", angle: 140, infection: 0 },
    { name: "Germany", angle: 160, infection: 0 },
    { name: "Russia", angle: 200, infection: 0 },
    { name: "India", angle: 240, infection: 0 },
    { name: "China", angle: 260, infection: 0 },
    { name: "Japan", angle: 280, infection: 0 },
    { name: "Australia", angle: 320, infection: 0 }
];

let globeRotation = 0;
let globalInfection = 0;
let containmentScore = 100;

const infectionDisplay = document.getElementById("infectionLevel");
const containmentDisplay = document.getElementById("containmentScore");

// ===============================
// INFECTION SPREAD LOGIC
// ===============================
function updateInfection() {
    // Waves increase global infection
    if (waveActive) {
        globalInfection += 0.05 * currentWave;
    }

    // Countries gradually get infected
    countries.forEach(c => {
        c.infection += globalInfection * 0.0005;
        if (c.infection > 100) c.infection = 100;
    });

    // Containment score drops as infection rises
    containmentScore = Math.max(0, 100 - globalInfection * 0.5);

    infectionDisplay.textContent = Math.floor(globalInfection);
    containmentDisplay.textContent = Math.floor(containmentScore);
}

// ===============================
// DRAW GLOBE
// ===============================
function drawGlobe() {
    globeCtx.clearRect(0, 0, globeCanvas.width, globeCanvas.height);

    const cx = globeCanvas.width / 2;
    const cy = globeCanvas.height / 2;
    const radius = 120;

    // Globe circle
    globeCtx.fillStyle = "#1e90ff";
    globeCtx.beginPath();
    globeCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    globeCtx.fill();

    // Rotate globe
    globeRotation += 0.01;

    // Draw countries as dots on the rotating globe
    countries.forEach(c => {
        const angle = c.angle * Math.PI / 180 + globeRotation;

        const x = cx + Math.cos(angle) * radius * 0.8;
        const y = cy + Math.sin(angle) * radius * 0.8;

        // Infection color
        const red = Math.floor(c.infection * 2.55);
        const green = 255 - red;

        globeCtx.fillStyle = `rgb(${red},${green},0)`;
        globeCtx.beginPath();
        globeCtx.arc(x, y, 8, 0, Math.PI * 2);
        globeCtx.fill();
    });
}

// ===============================
// EXTEND GAME LOOP AGAIN
// ===============================
const oldGameLoopF = gameLoop;

function gameLoop() {
    gameCtx.clearRect(0, 0, gameCanvas.width, gameCanvas.height);

    updateWaveSystem();

    // Update cooldowns
    for (let card in cardCooldowns) {
        if (cardCooldowns[card] > 0) cardCooldowns[card]--;
    }
    updateCardUI();

    // Firebomb burn
    zombies.forEach(z => {
        if (z.onFire > 0) {
            z.onFire--;
            z.health -= 0.3;
        }
        if (z.scanGlow > 0) z.scanGlow--;
    });

    // Barricades
    barricades.forEach(b => {
        b.update();
        b.draw();
    });

    civilians.forEach(c => { c.update(); c.draw(); });
    zombies.forEach(z => { z.update(); z.draw(); });
    units.forEach(u => { u.update(); u.draw(); });

    // Globe infection system
    updateInfection();
    drawGlobe();

    requestAnimationFrame(gameLoop);
}


// =========================================
// PART G — TOOLS SYSTEM (BUILD MODE)
// =========================================

const buildButtons = {
    safezone: document.getElementById("buildSafezone"),
    corridor: document.getElementById("buildCorridor"),
    gate: document.getElementById("buildGate"),
    turret: document.getElementById("buildTurret")
};

let buildMode = null;
let structures = [];

// ===============================
// STRUCTURE CLASSES
// ===============================

// SAFEZONE — civilians inside cannot be attacked
class Safezone {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 80;
    }

    update() {
        civilians.forEach(c => {
            const d = distance(c, this);
            if (d < this.radius) {
                c.safe = true;
            }
        });
    }

    draw() {
        gameCtx.strokeStyle = "cyan";
        gameCtx.lineWidth = 3;
        gameCtx.beginPath();
        gameCtx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        gameCtx.stroke();
    }
}

// CORRIDOR — zombies move slower inside
class Corridor {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 200;
        this.height = 40;
    }

    update() {
        zombies.forEach(z => {
            if (
                z.x > this.x &&
                z.x < this.x + this.width &&
                z.y > this.y &&
                z.y < this.y + this.height
            ) {
                z.speed = 0.5;
            }
        });
    }

    draw() {
        gameCtx.fillStyle = "rgba(255,255,0,0.3)";
        gameCtx.fillRect(this.x, this.y, this.width, this.height);
    }
}

// GATE — can be opened/closed
class Gate {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 120;
        this.height = 20;
        this.open = false;
    }

    toggle() {
        this.open = !this.open;
    }

    update() {
        if (!this.open) {
            zombies.forEach(z => {
                if (
                    z.x > this.x &&
                    z.x < this.x + this.width &&
                    z.y > this.y - this.height &&
                    z.y < this.y + this.height
                ) {
                    z.x -= 1;
                }
            });
        }
    }

    draw() {
        gameCtx.fillStyle = this.open ? "green" : "red";
        gameCtx.fillRect(this.x, this.y - 10, this.width, 20);
    }
}

// TURRET — auto‑fires at zombies
class Turret {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.range = 250;
        this.fireRate = 30;
        this.cooldown = 0;
    }

    update() {
        if (this.cooldown > 0) {
            this.cooldown--;
            return;
        }

        let target = null;
        let closest = Infinity;

        zombies.forEach(z => {
            const d = distance(z, this);
            if (d < this.range && d < closest) {
                closest = d;
                target = z;
            }
        });

        if (target) {
            target.health -= 10;
            this.cooldown = this.fireRate;
        }
    }

    draw() {
        gameCtx.fillStyle = "gray";
        gameCtx.fillRect(this.x - 10, this.y - 10, 20, 20);

        gameCtx.strokeStyle = "white";
        gameCtx.beginPath();
        gameCtx.arc(this.x, this.y, this.range, 0, Math.PI * 2);
        gameCtx.stroke();
    }
}

// ===============================
// BUILD MODE HANDLERS
// ===============================

for (let key in buildButtons) {
    buildButtons[key].addEventListener("click", () => {
        buildMode = key;
    });
}

gameCanvas.addEventListener("click", e => {
    if (!buildMode) return;

    const rect = gameCanvas.getBoundingClientRect();
    const scaleX = gameCanvas.width / rect.width;
    const scaleY = gameCanvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    let cost = 0;
    let structure = null;

    if (buildMode === "safezone") {
        cost = 100;
        structure = new Safezone(x, y);
    }
    if (buildMode === "corridor") {
        cost = 80;
        structure = new Corridor(x - 100, y - 20);
    }
    if (buildMode === "gate") {
        cost = 60;
        structure = new Gate(x - 60, y);
    }
    if (buildMode === "turret") {
        cost = 120;
        structure = new Turret(x, y);
    }

    if (money >= cost) {
        money -= cost;
        moneyDisplay.textContent = Math.floor(money);
        structures.push(structure);
    }

    buildMode = null;
});

// ===============================
// EXTEND GAME LOOP AGAIN
// ===============================
const oldGameLoopG = gameLoop;

function gameLoop() {
    gameCtx.clearRect(0, 0, gameCanvas.width, gameCanvas.height);

    updateWaveSystem();

    // Cooldowns
    for (let card in cardCooldowns) {
        if (cardCooldowns[card] > 0) cardCooldowns[card]--;
    }
    updateCardUI();

    // Firebomb burn
    zombies.forEach(z => {
        if (z.onFire > 0) {
            z.onFire--;
            z.health -= 0.3;
        }
        if (z.scanGlow > 0) z.scanGlow--;
    });

    // Structures
    structures.forEach(s => {
        s.update();
        s.draw();
    });

    // Barricades
    barricades.forEach(b => {
        b.update();
        b.draw();
    });

    civilians.forEach(c => { c.update(); c.draw(); });
    zombies.forEach(z => { z.update(); z.draw(); });
    units.forEach(u => { u.update(); u.draw(); });

    // Globe
    updateInfection();
    drawGlobe();

    requestAnimationFrame(gameLoop);
}

// =========================================
// PART H — SOUND SYSTEM + UI ANIMATIONS
// =========================================

// ===============================
// SOUND ENGINE
// ===============================

const soundFiles = {
    shoot: new Audio("sounds/shoot.mp3"),
    explosion: new Audio("sounds/explosion.mp3"),
    zombieHit: new Audio("sounds/zombieHit.mp3"),
    waveStart: new Audio("sounds/waveStart.mp3"),
    uiClick: new Audio("sounds/uiClick.mp3"),
    alert: new Audio("sounds/alert.mp3")
};

let soundVolume = 0.6;
for (let key in soundFiles) {
    soundFiles[key].volume = soundVolume;
}

function playSound(name) {
    if (!soundFiles[name]) return;
    soundFiles[name].currentTime = 0;
    soundFiles[name].play().catch(() => {});
}

// Volume slider
const volumeSlider = document.getElementById("volumeSlider");
volumeSlider.addEventListener("input", () => {
    soundVolume = volumeSlider.value / 100;
    for (let key in soundFiles) {
        soundFiles[key].volume = soundVolume;
    }
});

// ===============================
// UI ANIMATIONS
// ===============================

// Button pulse animation
function pulseButton(btn) {
    btn.style.transform = "scale(1.1)";
    setTimeout(() => {
        btn.style.transform = "scale(1)";
    }, 150);
}

// Apply pulse to all UI buttons
document.querySelectorAll("button").forEach(btn => {
    btn.addEventListener("click", () => {
        pulseButton(btn);
        playSound("uiClick");
    });
});

// ===============================
// WAVE START ANIMATION
// ===============================

const waveBanner = document.getElementById("waveBanner");

function showWaveBanner(wave) {
    waveBanner.textContent = `Wave ${wave} Incoming`;
    waveBanner.style.opacity = 1;
    waveBanner.style.transform = "translateY(0px)";

    playSound("waveStart");

    setTimeout(() => {
        waveBanner.style.opacity = 0;
        waveBanner.style.transform = "translateY(-40px)";
    }, 2000);
}

// Hook into wave system
const oldStartWave = startWave;
startWave = function () {
    oldStartWave();
    showWaveBanner(currentWave);
};

// ===============================
// HIT EFFECTS
// ===============================

function spawnHitEffect(x, y) {
    hitEffects.push({ x, y, life: 20 });
}

let hitEffects = [];

function updateHitEffects() {
    hitEffects = hitEffects.filter(e => e.life > 0);
    hitEffects.forEach(e => {
        e.life--;
    });
}

function drawHitEffects() {
    hitEffects.forEach(e => {
        gameCtx.fillStyle = `rgba(255,0,0,${e.life / 20})`;
        gameCtx.beginPath();
        gameCtx.arc(e.x, e.y, 10, 0, Math.PI * 2);
        gameCtx.fill();
    });
}

// Modify zombie hit logic
const oldZombieUpdateH = Zombie.prototype.update;
Zombie.prototype.update = function () {
    const prevHealth = this.health;

    oldZombieUpdateH.call(this);

    if (this.health < prevHealth) {
        spawnHitEffect(this.x, this.y);
        playSound("zombieHit");
    }
};

// ===============================
// EXPLOSION EFFECTS
// ===============================

let explosions = [];

function spawnExplosion(x, y) {
    explosions.push({ x, y, frame: 0 });
    playSound("explosion");
}

function updateExplosions() {
    explosions = explosions.filter(e => e.frame < 20);
    explosions.forEach(e => e.frame++);
}

function drawExplosions() {
    explosions.forEach(e => {
        const size = e.frame * 4;
        const alpha = 1 - e.frame / 20;

        gameCtx.fillStyle = `rgba(255,165,0,${alpha})`;
        gameCtx.beginPath();
        gameCtx.arc(e.x, e.y, size, 0, Math.PI * 2);
        gameCtx.fill();
    });
}

// Hook explosions into airstrike & artillery
const oldAirstrike = useAirstrike;
useAirstrike = function () {
    oldAirstrike();
    spawnExplosion(gameCanvas.width / 2, gameCanvas.height / 2);
};

const oldArtillery = useArtillery;
useArtillery = function () {
    oldArtillery();
    spawnExplosion(gameCanvas.width / 2, gameCanvas.height / 2);
};

// ===============================
// EXTEND GAME LOOP AGAIN
// ===============================
const oldGameLoopH = gameLoop;

function gameLoop() {
    gameCtx.clearRect(0, 0, gameCanvas.width, gameCanvas.height);

    updateWaveSystem();

    // Cooldowns
    for (let card in cardCooldowns) {
        if (cardCooldowns[card] > 0) cardCooldowns[card]--;
    }
    updateCardUI();

    // Firebomb burn
    zombies.forEach(z => {
        if (z.onFire > 0) {
            z.onFire--;
            z.health -= 0.3;
        }
        if (z.scanGlow > 0) z.scanGlow--;
    });

    // Structures
    structures.forEach(s => {
        s.update();
        s.draw();
    });

    // Barricades
    barricades.forEach(b => {
        b.update();
        b.draw();
    });

    civilians.forEach(c => { c.update(); c.draw(); });
    zombies.forEach(z => { z.update(); z.draw(); });
    units.forEach(u => { u.update(); u.draw(); });

    // Effects
    updateHitEffects();
    drawHitEffects();

    updateExplosions();
    drawExplosions();

    // Globe
    updateInfection();
    drawGlobe();

    requestAnimationFrame(gameLoop);
}

// =========================================
// PART I — SAVE / LOAD SYSTEM
// =========================================

const SAVE_KEY = "ZombieGameSave_v1";

// ===============================
// SAVE GAME
// ===============================
function saveGame() {
    const saveData = {
        version: 1,

        money,
        currentWave,
        globalInfection,
        containmentScore,

        units: units.map(u => ({
            type: u.type,
            x: u.x,
            y: u.y,
            health: u.health
        })),

        barricades: barricades.map(b => ({
            x: b.x,
            y: b.y,
            health: b.health
        })),

        structures: structures.map(s => {
            if (s instanceof Safezone) {
                return { kind: "safezone", x: s.x, y: s.y };
            }
            if (s instanceof Corridor) {
                return { kind: "corridor", x: s.x, y: s.y };
            }
            if (s instanceof Gate) {
                return { kind: "gate", x: s.x, y: s.y, open: s.open };
            }
            if (s instanceof Turret) {
                return { kind: "turret", x: s.x, y: s.y };
            }
        })
    };

    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    console.log("Game saved.");
}

// ===============================
// LOAD GAME
// ===============================
function loadGame() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
        console.log("No save found.");
        return;
    }

    const data = JSON.parse(raw);

    // Basic stats
    money = data.money;
    currentWave = data.currentWave;
    globalInfection = data.globalInfection;
    containmentScore = data.containmentScore;

    moneyDisplay.textContent = Math.floor(money);
    waveDisplay.textContent = currentWave;
    infectionDisplay.textContent = Math.floor(globalInfection);
    containmentDisplay.textContent = Math.floor(containmentScore);

    // Restore units
    units.length = 0;
    data.units.forEach(u => {
        const unit = new Unit(u.type, u.x, u.y);
        unit.health = u.health;
        units.push(unit);
    });

    // Restore barricades
    barricades.length = 0;
    data.barricades.forEach(b => {
        const bar = new Barricade(b.x, b.y);
        bar.health = b.health;
        barricades.push(bar);
    });

    // Restore structures
    structures.length = 0;
    data.structures.forEach(s => {
        let obj = null;

        if (s.kind === "safezone") obj = new Safezone(s.x, s.y);
        if (s.kind === "corridor") obj = new Corridor(s.x, s.y);
        if (s.kind === "gate") {
            obj = new Gate(s.x, s.y);
            obj.open = s.open;
        }
        if (s.kind === "turret") obj = new Turret(s.x, s.y);

        if (obj) structures.push(obj);
    });

    console.log("Game loaded.");
}

// ===============================
// CLEAR SAVE
// ===============================
function clearSave() {
    localStorage.removeItem(SAVE_KEY);
    console.log("Save cleared.");
}

// ===============================
// HOOK UP UI BUTTONS
// ===============================
const saveBtn = document.getElementById("saveGame");
const loadBtn = document.getElementById("loadGame");
const clearBtn = document.getElementById("clearSave");

if (saveBtn) saveBtn.addEventListener("click", saveGame);
if (loadBtn) loadBtn.addEventListener("click", loadGame);
if (clearBtn) clearBtn.addEventListener("click", clearSave);

// ===============================
// AUTO-LOAD ON START
// ===============================
window.addEventListener("load", () => {
    loadGame();
});
// =========================================
// PART J — HARDCORE MODE + SPECIAL ZOMBIES
// =========================================

let hardcoreMode = false;

// ===============================
// HARDCORE MODE TOGGLE
// ===============================
const hardcoreBtn = document.getElementById("hardcoreMode");
if (hardcoreBtn) {
    hardcoreBtn.addEventListener("click", () => {
        hardcoreMode = !hardcoreMode;
        hardcoreBtn.textContent = hardcoreMode ? "Hardcore: ON" : "Hardcore: OFF";
    });
}

// ===============================
// SPECIAL ZOMBIE CLASSES
// ===============================

// RUNNER — fast, low health
class RunnerZombie extends Zombie {
    constructor(x, y) {
        super(x, y);
        this.speed = 3;
        this.health = 40;
    }

    draw() {
        gameCtx.fillStyle = "orange";
        gameCtx.beginPath();
        gameCtx.arc(this.x, this.y, 12, 0, Math.PI * 2);
        gameCtx.fill();
    }
}

// BRUTE — slow, huge health
class BruteZombie extends Zombie {
    constructor(x, y) {
        super(x, y);
        this.speed = 0.8;
        this.health = 300;
    }

    draw() {
        gameCtx.fillStyle = "purple";
        gameCtx.beginPath();
        gameCtx.arc(this.x, this.y, 22, 0, Math.PI * 2);
        gameCtx.fill();
    }
}

// SPITTER — ranged acid attack
class SpitterZombie extends Zombie {
    constructor(x, y) {
        super(x, y);
        this.speed = 1.2;
        this.health = 120;
        this.cooldown = 0;
    }

    update() {
        super.update();

        if (this.cooldown > 0) {
            this.cooldown--;
            return;
        }

        let target = null;
        let closest = Infinity;

        units.forEach(u => {
            const d = distance(u, this);
            if (d < 200 && d < closest) {
                closest = d;
                target = u;
            }
        });

        if (target) {
            target.health -= 5;
            this.cooldown = 60;
        }
    }

    draw() {
        gameCtx.fillStyle = "lime";
        gameCtx.beginPath();
        gameCtx.arc(this.x, this.y, 14, 0, Math.PI * 2);
        gameCtx.fill();
    }
}

// STALKER — invisible until close
class StalkerZombie extends Zombie {
    constructor(x, y) {
        super(x, y);
        this.speed = 2;
        this.health = 80;
        this.visible = false;
    }

    update() {
        super.update();

        // Become visible near units or civilians
        let reveal = false;

        units.forEach(u => {
            if (distance(u, this) < 120) reveal = true;
        });
        civilians.forEach(c => {
            if (distance(c, this) < 120) reveal = true;
        });

        this.visible = reveal;
    }

    draw() {
        if (!this.visible) return;

        gameCtx.fillStyle = "rgba(255,255,255,0.5)";
        gameCtx.beginPath();
        gameCtx.arc(this.x, this.y, 12, 0, Math.PI * 2);
        gameCtx.fill();
    }
}

// ===============================
// HARDCORE MODE EFFECTS
// ===============================

function applyHardcoreModifiers() {
    if (!hardcoreMode) return;

    // Faster waves
    waveInterval = 3000;

    // Infection spikes
    globalInfection += 0.05;

    // Units die permanently (no auto-heal)
    units.forEach(u => {
        if (u.health <= 0) {
            units.splice(units.indexOf(u), 1);
        }
    });

    // Barricades cannot be repaired
    barricades.forEach(b => {
        if (b.health > 100) b.health = 100;
    });
}

// ===============================
// SPECIAL ZOMBIES IN WAVES
// ===============================

const oldSpawnWaveZombies = spawnWaveZombies;

function spawnWaveZombies(wave) {
    oldSpawnWaveZombies(wave);

    // Add special zombies based on wave number
    const extra = Math.floor(wave / 2);

    for (let i = 0; i < extra; i++) {
        const x = Math.random() * gameCanvas.width;
        const y = Math.random() * gameCanvas.height;

        const type = Math.random();

        if (type < 0.25) zombies.push(new RunnerZombie(x, y));
        else if (type < 0.5) zombies.push(new BruteZombie(x, y));
        else if (type < 0.75) zombies.push(new SpitterZombie(x, y));
        else zombies.push(new StalkerZombie(x, y));
    }
}

// ===============================
// EXTEND GAME LOOP AGAIN
// ===============================
const oldGameLoopJ = gameLoop;

function gameLoop() {
    gameCtx.clearRect(0, 0, gameCanvas.width, gameCanvas.height);

    updateWaveSystem();
    applyHardcoreModifiers();

    // Cooldowns
    for (let card in cardCooldowns) {
        if (cardCooldowns[card] > 0) cardCooldowns[card]--;
    }
    updateCardUI();

    // Firebomb burn
    zombies.forEach(z => {
        if (z.onFire > 0) {
            z.onFire--;
            z.health -= 0.3;
        }
        if (z.scanGlow > 0) z.scanGlow--;
    });

    // Structures
    structures.forEach(s => {
        s.update();
        s.draw();
    });

    // Barricades
    barricades.forEach(b => {
        b.update();
        b.draw();
    });

    civilians.forEach(c => { c.update(); c.draw(); });
    zombies.forEach(z => { z.update(); z.draw(); });
    units.forEach(u => { u.update(); u.draw(); });

    // Effects
    updateHitEffects();
    drawHitEffects();

    updateExplosions();
    drawExplosions();

    // Globe
    updateInfection();
    drawGlobe();

    requestAnimationFrame(gameLoop);
}

gameLoop();

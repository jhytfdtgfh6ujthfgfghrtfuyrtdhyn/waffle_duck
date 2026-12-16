// =========================================
// PART A — CANVAS SETUP + MENU WIRING
// =========================================

const gameCanvas = document.getElementById("gameCanvas");
const gameCtx = gameCanvas.getContext("2d");

// Base loop — the later parts in game.js replace it
function gameLoop() {}

// Used by the save/load system in game.js
const waveDisplay = document.getElementById("waveDisplay");

// ===============================
// MENU NAVIGATION
// ===============================
const mainMenu = document.getElementById("mainMenu");
const settingsMenu = document.getElementById("settingsMenu");
const gameUI = document.getElementById("gameUI");

function showScreen(screen) {
    [mainMenu, settingsMenu, gameUI].forEach(el => {
        el.style.display = el === screen ? "flex" : "none";
    });
}

document.getElementById("startCampaignBtn").addEventListener("click", () => {
    showScreen(gameUI);
});

document.getElementById("settingsBtn").addEventListener("click", () => {
    showScreen(settingsMenu);
});

document.getElementById("backToMenuBtn").addEventListener("click", () => {
    showScreen(mainMenu);
});

// ===============================
// UPGRADE PANEL
// ===============================
const upgradePanel = document.getElementById("upgradePanel");

document.getElementById("openUpgradePanel").addEventListener("click", () => {
    upgradePanel.style.display = "flex";
});

document.getElementById("closeUpgradePanel").addEventListener("click", () => {
    upgradePanel.style.display = "none";
});

// ===============================
// DEPLOY UNITS
// ===============================
const UNIT_COST = 100;

document.getElementById("deployUnits").addEventListener("click", () => {
    if (money < UNIT_COST) return;

    money -= UNIT_COST;
    moneyDisplay.textContent = Math.floor(money);
    spawnUnit();
});

// ===============================
// CIVILIANS SAVED COUNTER
// ===============================
const civSavedDisplay = document.getElementById("civSaved");

setInterval(() => {
    civSavedDisplay.textContent = civilians.length;
}, 500);

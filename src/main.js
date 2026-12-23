import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import './style.css';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
const cameraBasePosition = new THREE.Vector3(0, 7.6, 12);
const cameraTarget = new THREE.Vector3(0, -147.4, -150.1);
camera.position.copy(cameraBasePosition);
camera.lookAt(cameraTarget);
let cameraBreathPhase = 0;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const hemiLight = new THREE.HemisphereLight(0xffffff, 0x668855, 2.2);
scene.add(hemiLight);

const sun = new THREE.DirectionalLight(0xfff4db, 2.8);
sun.position.set(-8, 16, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -18;
sun.shadow.camera.right = 18;
sun.shadow.camera.top = 18;
sun.shadow.camera.bottom = -18;
scene.add(sun);

const world = new THREE.Group();
scene.add(world);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = 0.02;
scene.add(ground);

const movementAreaSettings = {
  position: { x: 0, y: 0.5, z: 3.5 },
  scale: { x: 12, y: 1, z: 8.2 },
};

const movementAreaCube = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshBasicMaterial({
    color: 0x38d9ff,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
  }),
);
movementAreaCube.position.set(
  movementAreaSettings.position.x,
  movementAreaSettings.position.y,
  movementAreaSettings.position.z,
);
movementAreaCube.scale.set(
  movementAreaSettings.scale.x,
  movementAreaSettings.scale.y,
  movementAreaSettings.scale.z,
);
movementAreaCube.renderOrder = 10;
scene.add(movementAreaCube);

const movementAreaEdges = new THREE.LineSegments(
  new THREE.EdgesGeometry(movementAreaCube.geometry),
  new THREE.LineBasicMaterial({ color: 0x38d9ff }),
);
movementAreaCube.add(movementAreaEdges);

let debugMode = false;
let harvestOpeningOnCanvasPointer = false;
const seedInventory = {
  batata: 0,
  cebola: 0,
  cenoura: 0,
  tomate: 0,
};
let selectedPlantingPosition = null;
const plantedMounds = [];
let plantingAction;
let pendingPlant = null;
let isPlanting = false;
let wateringAction;
let isWatering = false;
let harvestingAction;
let isHarvesting = false;
let pendingHarvest = null;
const activeWaterPrompts = [];
let activeWaterPromptPosition = null;
let pendingWaterPosition = null;
const wateringDrops = [];
const vegetableInventory = {
  batata: 0,
  cebola: 0,
  cenoura: 0,
  tomate: 0,
};
const finalVegetableSettings = {
  batata: { offset: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: 0.38 },
  cebola: { offset: { x: 0, y: 0.48, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: 0.75 },
  cenoura: { offset: { x: 0, y: 0.15, z: 0 }, rotation: { x: 0, y: 0, z: -7 }, scale: 0.75 },
  tomate: { offset: { x: 0, y: 0.17, z: 0.18 }, rotation: { x: -93, y: 0, z: 0 }, scale: 0.58 },
};
let vegetableModels = null;
const GROWTH_STAGE_DURATION = 10;

const plantingFields = [];
createPlantingFields();

function createPlantingFields() {
  const columns = 7;
  const rows = 3;
  const spacingX = 1;
  const spacingZ = 1.95;
  const startX = -(columns - 1) * spacingX / 2;
  const startZ = 3.30 - (rows - 1) * spacingZ / 2;
  const leftTwoPixelsOffset = getWorldOffsetForScreenPixels(-2);

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const field = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 0.08, 1.45),
        new THREE.MeshStandardMaterial({
          color: 0x4d3b31,
          roughness: 1,
          flatShading: true,
        }),
      );
      const positionX = startX + column * spacingX
        + (column === 0 ? leftTwoPixelsOffset.x : 0);
      const positionZ = startZ + row * spacingZ + 1.8
        + (column === 0 ? leftTwoPixelsOffset.z : 0);
      field.position.set(positionX, 0.13, positionZ);
      field.scale.set(0.6, 1, 0.6);
      field.receiveShadow = true;
      field.userData.plantingField = true;
      scene.add(field);
      plantingFields.push(field);
    }
  }

  const harvestPanel = document.createElement('div');
  harvestPanel.id = 'harvest-panel';
  harvestPanel.innerHTML = `
    <button type="button" id="harvest-panel-close" aria-label="Fechar">×</button>
    <div class="harvest-panel-items">
      <img class="harvest-crate" src="/Assets/HUD/Harvest/caixote%201.png" alt="Caixote">
      <img class="harvest-item harvest-batata" style="top: 3px" src="/Assets/HUD/Harvest/item_batata.png" alt="Batata">
      <img class="harvest-item harvest-cebola" style="top: 3px" src="/Assets/HUD/Harvest/item_cebola.png" alt="Cebola">
      <img class="harvest-item harvest-cenoura" style="top: 3px" src="/Assets/HUD/Harvest/item_cenoura.png" alt="Cenoura">
      <img class="harvest-item harvest-tomate" style="top: 3px" src="/Assets/HUD/Harvest/item_tomate.png" alt="Tomate">
      <span class="harvest-seed-count harvest-seed-batata">0</span>
      <span class="harvest-seed-count harvest-seed-cebola">0</span>
      <span class="harvest-seed-count harvest-seed-cenoura">0</span>
      <span class="harvest-seed-count harvest-seed-tomate">0</span>
    </div>
  `;
  document.body.append(harvestPanel);

  const cropItems = ['batata', 'cebola', 'cenoura', 'tomate'];
  for (const crop of cropItems) {
    const item = harvestPanel.querySelector(`.harvest-${crop}`);
    item.setAttribute('role', 'button');
    item.setAttribute('tabindex', '0');
    const plant = () => plantCrop(crop);
    item.addEventListener('click', plant);
    item.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        plant();
      }
    });
  }

  syncSeedInventoryUI();

  document.getElementById('harvest-panel-close').addEventListener('click', () => {
    harvestPanel.classList.remove('is-visible');
  });

  document.addEventListener('pointerdown', (event) => {
    if (harvestOpeningOnCanvasPointer) {
      harvestOpeningOnCanvasPointer = false;
      if (harvestPanel.contains(event.target)) return;
      return;
    }
    if (!harvestPanel.classList.contains('is-visible')) return;
    if (harvestPanel.contains(event.target)) return;

    harvestPanel.classList.remove('is-visible');
  });
}

function getWorldOffsetForScreenPixels(pixelOffsetX) {
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.13);
  const raycaster = new THREE.Raycaster();
  const center = new THREE.Vector2(0, 0);
  const shifted = new THREE.Vector2((pixelOffsetX * 2) / renderer.domElement.clientWidth, 0);

  raycaster.setFromCamera(center, camera);
  const centerPoint = new THREE.Vector3();
  raycaster.ray.intersectPlane(plane, centerPoint);

  raycaster.setFromCamera(shifted, camera);
  const shiftedPoint = new THREE.Vector3();
  raycaster.ray.intersectPlane(plane, shiftedPoint);

  if (!centerPoint || !shiftedPoint) return new THREE.Vector3();
  return shiftedPoint.sub(centerPoint);
}

function openHarvestPanel() {
  document.getElementById('harvest-panel')?.classList.add('is-visible');
}

function syncSeedInventoryUI() {
  for (const [crop, amount] of Object.entries(seedInventory)) {
    const count = document.querySelector(`.harvest-seed-${crop}`);
    const item = document.querySelector(`.harvest-${crop}`);
    if (count) count.textContent = amount;
    item?.classList.toggle('has-no-seeds', amount <= 0);
  }
}

function plantCrop(crop) {
  const panel = document.getElementById('harvest-panel');
  panel?.classList.remove('is-visible');

  if (!selectedPlantingPosition || seedInventory[crop] <= 0 || !player) return;

  const distance = Math.hypot(
    player.position.x - selectedPlantingPosition.x,
    player.position.z - selectedPlantingPosition.z,
  );

  if (distance > 2.2) return;

  pendingPlant = {
    position: selectedPlantingPosition.clone(),
    crop,
  };
  startPlantingAnimation();
}

function startPlantingAnimation() {
  if (!player || !plantingAction || isPlanting) return;

  isPlanting = true;
  moveTarget.set(player.position.x, player.position.y, player.position.z);
  plantingAction.reset();
  plantingAction.enabled = true;
  plantingAction.setEffectiveWeight(1);
  plantingAction.setLoop(THREE.LoopOnce, 1);
  plantingAction.clampWhenFinished = true;
  plantingAction.play();
  if (activePlayerAction && activePlayerAction !== plantingAction) {
    activePlayerAction.fadeOut(0.15);
  }
  activePlayerAction = plantingAction;
}

function finishPlantingAnimation() {
  if (!pendingPlant) return;

  seedInventory[pendingPlant.crop] -= 1;
  updateSeedCount(pendingPlant.crop, seedInventory[pendingPlant.crop]);
  createSoilMound(pendingPlant.position, pendingPlant.crop);
  showWaterPrompt(pendingPlant.position);
  pendingPlant = null;
  isPlanting = false;
  activePlayerAction = null;
}

function showWaterPrompt(position) {
  const prompt = document.createElement('div');
  prompt.className = 'water-prompt';
  prompt.innerHTML = `
    <button type="button" aria-label="Regar planta">
      <img src="/Assets/HUD/Harvest/Gota2.png" alt="Gota">
    </button>
  `;
  document.body.append(prompt);

  prompt.userData = { moundPosition: position.clone() };
  activeWaterPrompts.push(prompt);
  updateWaterPromptPositions();
}

function updateWaterPromptPositions() {
  for (const prompt of activeWaterPrompts) {
    const worldPosition = prompt.userData.moundPosition.clone();
    worldPosition.y += 1.1;
    worldPosition.project(camera);

    const x = (worldPosition.x * 0.5 + 0.5) * renderer.domElement.clientWidth;
    const y = (-worldPosition.y * 0.5 + 0.5) * renderer.domElement.clientHeight;
    prompt.style.left = `${x}px`;
    prompt.style.top = `${y}px`;
  }
}

function startWatering(position) {
  if (!player || !wateringAction || isWatering) return;

  const distance = Math.hypot(
    player.position.x - position.x,
    player.position.z - position.z,
  );
  if (distance > 1.2) {
    pendingWaterPosition = position.clone();
    moveTarget.set(position.x, 0, position.z);
    return;
  }

  activeWaterPromptPosition = position.clone();
  isWatering = true;
  pendingWaterPosition = null;
  moveTarget.set(player.position.x, player.position.y, player.position.z);
  wateringAction.reset();
  wateringAction.enabled = true;
  wateringAction.setEffectiveWeight(1);
  wateringAction.setLoop(THREE.LoopOnce, 1);
  wateringAction.clampWhenFinished = true;
  wateringAction.play();

  if (activePlayerAction && activePlayerAction !== wateringAction) {
    activePlayerAction.fadeOut(0.15);
  }
  activePlayerAction = wateringAction;
  spawnWaterDrops();
}

function finishWateringAnimation() {
  isWatering = false;
  activePlayerAction = null;
  const wateredPosition = activeWaterPromptPosition;
  activeWaterPromptPosition = null;
  if (wateredPosition) {
    const prompt = activeWaterPrompts.find((item) =>
      item.userData.moundPosition.distanceTo(wateredPosition) < 0.5,
    );
    prompt?.remove();
    const index = activeWaterPrompts.indexOf(prompt);
    if (index >= 0) activeWaterPrompts.splice(index, 1);

    const mound = plantedMounds.find((item) =>
      item.position.distanceTo(wateredPosition) < 0.5,
    );
    if (mound) startCropGrowth(mound);
  }
}

function startHarvesting(mound) {
  if (!player || !harvestingAction || isHarvesting) return;

  const distance = Math.hypot(
    player.position.x - mound.position.x,
    player.position.z - mound.position.z,
  );
  if (distance > 1.2) {
    pendingHarvest = mound;
    moveTarget.set(mound.position.x, 0, mound.position.z);
    return;
  }

  isHarvesting = true;
  pendingHarvest = mound;
  moveTarget.set(player.position.x, player.position.y, player.position.z);
  harvestingAction.reset();
  harvestingAction.enabled = true;
  harvestingAction.setEffectiveWeight(1);
  harvestingAction.setLoop(THREE.LoopOnce, 1);
  harvestingAction.clampWhenFinished = true;
  harvestingAction.play();

  if (activePlayerAction && activePlayerAction !== harvestingAction) {
    activePlayerAction.fadeOut(0.15);
  }
  activePlayerAction = harvestingAction;
}

function finishHarvestingAnimation() {
  if (!pendingHarvest) return;

  const crop = pendingHarvest.userData.crop;
  vegetableInventory[crop] = (vegetableInventory[crop] || 0) + THREE.MathUtils.randInt(2, 4);

  const inventoryInput = document.querySelector(`[data-vegetable="${crop}"]`);
  if (inventoryInput) inventoryInput.value = vegetableInventory[crop];

  scene.remove(pendingHarvest);
  const moundIndex = plantedMounds.indexOf(pendingHarvest);
  if (moundIndex >= 0) plantedMounds.splice(moundIndex, 1);

  pendingHarvest = null;
  isHarvesting = false;
  activePlayerAction = null;
}

function spawnWaterDrops() {
  if (!player) return;

  const moundPosition = activeWaterPromptPosition ?? player.position;

  for (let index = 0; index < 42; index += 1) {
    const drop = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 5, 4),
      new THREE.MeshBasicMaterial({ color: 0x79d7ff, transparent: true, opacity: 0.9 }),
    );
    drop.position.set(
      moundPosition.x + (Math.random() - 0.5) * 1.1,
      1.35 + Math.random() * 0.65,
      moundPosition.z + (Math.random() - 0.5) * 0.75,
    );
    drop.userData.velocity = new THREE.Vector3(
      (Math.random() - 0.5) * 0.08,
      -1.25 - Math.random() * 0.55,
      (Math.random() - 0.5) * 0.08,
    );
    drop.userData.life = 0.65 + Math.random() * 0.35;
    scene.add(drop);
    wateringDrops.push(drop);
  }
}

function createSoilMound(position, crop) {
  const mound = new THREE.Group();
  const soil = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 8, 5),
    new THREE.MeshStandardMaterial({ color: 0x6f4a32, roughness: 1, flatShading: true }),
  );
  soil.scale.set(1.15, 0.28, 0.72);
  soil.position.y = 0.12;
  soil.castShadow = true;
  soil.receiveShadow = true;

  const ridge = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.07, 0.55, 3, 5),
    new THREE.MeshStandardMaterial({ color: 0x57402f, roughness: 1, flatShading: true }),
  );
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, 0.19, 0);
  ridge.castShadow = true;

  mound.add(soil, ridge);
  mound.position.set(position.x, 0.06, position.z);
  mound.userData.crop = crop;
  mound.userData.isPlantingMound = true;
  mound.userData.growthStage = 1;
  scene.add(mound);
  plantedMounds.push(mound);
}

function startCropGrowth(mound) {
  mound.userData.growthStage = 1;
  mound.userData.growthStartedAt = clock.elapsedTime;
  mound.userData.finalVegetableAdded = false;
  updateCropGrowth(clock.elapsedTime);
}

function updateCropGrowth(elapsedTime) {
  for (const mound of plantedMounds) {
    if (mound.userData.growthStartedAt === undefined) continue;

    const elapsed = elapsedTime - mound.userData.growthStartedAt;
    let stage = 1;
    if (elapsed >= GROWTH_STAGE_DURATION * 3) stage = 4;
    else if (elapsed >= GROWTH_STAGE_DURATION * 2) stage = 3;
    else if (elapsed >= GROWTH_STAGE_DURATION) stage = 2;

    if (mound.userData.growthStage === stage) continue;
    mound.userData.growthStage = stage;
    updateMoundGrowthVisual(mound, stage);
  }
}

function clearGrowthVisual(mound) {
  const visual = mound.getObjectByName('growthVisual');
  if (!visual) return;
  mound.remove(visual);
  visual.traverse((child) => {
    if (!child.isMesh) return;
    child.geometry?.dispose();
    child.material?.dispose?.();
  });
}

function updateMoundGrowthVisual(mound, stage) {
  clearGrowthVisual(mound);

  if (stage === 2 || stage === 3) {
    const visual = createProceduralPlant(stage);
    visual.name = 'growthVisual';
    mound.add(visual);
    return;
  }

  if (stage === 4) {
    const vegetable = getVegetableModel(mound.userData.crop);
    if (!vegetable) {
      mound.userData.growthStage = 3;
      updateMoundGrowthVisual(mound, 3);
      return;
    }

    vegetable.name = 'growthVisual';
    mound.add(vegetable);
  }
}

function createProceduralPlant(stage) {
  const plant = new THREE.Group();
  const scale = stage === 2 ? 0.55 : 0.82;
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035 * scale, 0.045 * scale, 0.75 * scale, 5),
    new THREE.MeshStandardMaterial({ color: 0x4d8a43, flatShading: true }),
  );
  stem.position.y = 0.36 * scale;
  stem.castShadow = true;
  plant.add(stem);

  for (const side of [-1, 1]) {
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.16 * scale, 6, 4),
      new THREE.MeshStandardMaterial({ color: 0x64a84f, flatShading: true }),
    );
    leaf.scale.set(1.55, 0.35, 0.7);
    leaf.position.set(side * 0.16 * scale, 0.38 * scale, 0);
    leaf.rotation.z = side * 0.45;
    leaf.castShadow = true;
    plant.add(leaf);
  }

  plant.position.y = 0.18;
  return plant;
}

function getVegetableModel(crop) {
  if (!vegetableModels) return null;

  const normalizedCrop = crop.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const finalSourceNames = {
    batata: 'batata',
    cebola: 'cebola_4',
    cenoura: 'cenoura',
    tomate: 'tomate',
  };
  const preferredName = finalSourceNames[normalizedCrop] ?? normalizedCrop;
  const candidates = [];
  vegetableModels.traverse((object) => {
    if (!object.name || !object.isMesh) return;
    const normalizedName = object.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (normalizedName === preferredName) {
      candidates.push(object);
    }
  });

  if (candidates.length === 0) {
    vegetableModels.traverse((object) => {
      if (!object.name || !object.isMesh) return;
      const normalizedName = object.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      if (normalizedName.startsWith(normalizedCrop)) candidates.push(object);
    });
  }

  const source = candidates.sort((a, b) => a.name.length - b.name.length)[0];
  if (!source) return null;

  const vegetableSource = source.clone(true);
  vegetableSource.position.set(0, 0, 0);
  vegetableSource.rotation.set(0, 0, 0);
  vegetableSource.scale.set(1, 1, 1);

  const vegetable = new THREE.Group();
  vegetable.add(vegetableSource);
  vegetable.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = true;
    child.receiveShadow = true;
  });

  vegetable.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(vegetableSource);
  const size = bounds.getSize(new THREE.Vector3());
  const height = Math.max(size.y, 0.001);
  const settings = finalVegetableSettings[normalizedCrop] ?? finalVegetableSettings.batata;
  const cropRotations = {
    batata: { x: 0, y: 0, z: 0 },
    cebola: { x: 0, y: 0, z: 0 },
    cenoura: { x: Math.PI / 2, y: 0, z: 0 },
    tomate: { x: 0, y: 0, z: 0 },
  };
  const scale = settings.scale / height;
  vegetableSource.scale.multiplyScalar(scale);
  vegetable.rotation.set(
    THREE.MathUtils.degToRad(settings.rotation.x),
    THREE.MathUtils.degToRad(settings.rotation.y),
    THREE.MathUtils.degToRad(settings.rotation.z),
  );

  vegetable.updateMatrixWorld(true);
  const scaledBounds = new THREE.Box3().setFromObject(vegetableSource);
  const scaledCenter = scaledBounds.getCenter(new THREE.Vector3());
  vegetable.position.x = settings.offset.x;
  vegetable.position.z = settings.offset.z;
  vegetable.position.y = settings.offset.y;
  vegetableSource.position.x -= scaledCenter.x;
  vegetableSource.position.z -= scaledCenter.z;
  vegetableSource.position.y -= scaledBounds.min.y;

  return vegetable;
}

createDebugToggle();
createSeedControls();
createVegetableInventoryControls();
createFinalVegetableSettingsControls();

function createFinalVegetableSettingsControls() {
  const panel = document.createElement('div');
  panel.id = 'final-vegetable-settings-controls';
  panel.innerHTML = `
    <h2>Última etapa dos vegetais</h2>
    ${['batata', 'cebola', 'cenoura', 'tomate'].map((item) => `
      <section class="final-vegetable-setting">
        <strong>${item[0].toUpperCase()}${item.slice(1)}</strong>
        <div class="final-vegetable-fields">
          ${['x', 'y', 'z'].map((axis) => `
            <label>
              <span>Offset ${axis.toUpperCase()}</span>
              <input type="number" step="0.01" value="${finalVegetableSettings[item].offset[axis]}" data-final-vegetable="${item}.offset.${axis}">
            </label>
          `).join('')}
          <label>
            <span>Escala</span>
            <input type="number" min="0.01" step="0.01" value="${finalVegetableSettings[item].scale}" data-final-vegetable="${item}.scale">
          </label>
          ${['x', 'y', 'z'].map((axis) => `
            <label>
              <span>Rotação ${axis.toUpperCase()}</span>
              <input type="number" step="1" value="${finalVegetableSettings[item].rotation[axis]}" data-final-vegetable="${item}.rotation.${axis}">
            </label>
          `).join('')}
        </div>
      </section>
    `).join('')}
  `;
  document.body.append(panel);

  panel.querySelectorAll('input').forEach((input) => {
    input.addEventListener('input', () => {
      const value = Number(input.value);
      if (!Number.isFinite(value)) return;

      const [crop, property, axis] = input.dataset.finalVegetable.split('.');
      if (property === 'offset') finalVegetableSettings[crop].offset[axis] = value;
      if (property === 'rotation') finalVegetableSettings[crop].rotation[axis] = value;
      if (property === 'scale') finalVegetableSettings[crop].scale = Math.max(0.01, value);
      refreshFinalVegetables();
    });
  });

  applyDebugMode();
}

function refreshFinalVegetables() {
  for (const mound of plantedMounds) {
    if (mound.userData.growthStage !== 4) continue;
    updateMoundGrowthVisual(mound, 4);
  }
}

function createVegetableInventoryControls() {
  const panel = document.createElement('div');
  panel.id = 'vegetable-inventory-controls';
  panel.innerHTML = `
    <h2>Vegetais</h2>
    ${['batata', 'cebola', 'cenoura', 'tomate'].map((item) => `
      <label class="seed-control">
        <span>${item[0].toUpperCase()}${item.slice(1)}</span>
        <input type="number" min="0" step="1" value="0" data-vegetable="${item}">
      </label>
    `).join('')}
  `;
  document.body.append(panel);

  panel.querySelectorAll('input').forEach((input) => {
    input.addEventListener('input', () => {
      const value = Math.max(0, Math.floor(Number(input.value) || 0));
      input.value = value;
      vegetableInventory[input.dataset.vegetable] = value;
    });
  });

  applyDebugMode();
}

function createSeedControls() {
  const panel = document.createElement('div');
  panel.id = 'seed-controls';
  panel.innerHTML = `
    <h2>Sementes</h2>
    ${['batata', 'cebola', 'cenoura', 'tomate'].map((item) => `
      <label class="seed-control">
        <span>Sementes de ${item}</span>
        <input type="number" min="0" step="1" value="0" data-seed="${item}">
      </label>
    `).join('')}
  `;
  document.body.append(panel);

  panel.querySelectorAll('input').forEach((input) => {
    input.addEventListener('input', () => {
      const value = Math.max(0, Math.floor(Number(input.value) || 0));
      input.value = value;
      seedInventory[input.dataset.seed] = value;
      updateSeedCount(input.dataset.seed, value);
    });
  });

  applyDebugMode();
}

function updateSeedCount(item, value) {
  const count = document.querySelector(`.harvest-seed-${item}`);
  if (count) count.textContent = value;
  syncSeedInventoryUI();
}

function createDebugToggle() {
  const toggle = document.createElement('label');
  toggle.id = 'debug-toggle';
  toggle.innerHTML = `
    <input type="checkbox" id="debug-mode">
    <span>Debug mode</span>
  `;
  document.body.append(toggle);

  toggle.querySelector('input').addEventListener('change', (event) => {
    debugMode = event.target.checked;
    applyDebugMode();
  });

  applyDebugMode();
}

function applyDebugMode() {
  const panels = [
    document.getElementById('player-controls'),
    document.getElementById('seed-controls'),
    document.getElementById('vegetable-inventory-controls'),
    document.getElementById('final-vegetable-settings-controls'),
  ];

  panels.forEach((panel) => {
    if (panel) panel.style.display = debugMode ? '' : 'none';
  });

  movementAreaCube.visible = debugMode;
  movementAreaEdges.visible = debugMode;
}

function createMovementAreaControls() {
  const panel = document.createElement('div');
  panel.id = 'movement-area-controls';
  panel.innerHTML = `
    <h2>Área de movimento</h2>
    <div class="editor-group">
      <strong>Posição</strong>
      ${numberFields('position', movementAreaSettings.position)}
    </div>
    <div class="editor-group">
      <strong>Redimensionar</strong>
      ${numberFields('scale', movementAreaSettings.scale)}
    </div>
  `;
  document.body.append(panel);
  applyDebugMode();

  panel.querySelectorAll('input').forEach((input) => {
    input.addEventListener('input', () => {
      const value = Number(input.value);
      if (!Number.isFinite(value)) return;

      const [group, axis] = input.dataset.key.split('.');
      movementAreaSettings[group][axis] = value;
      applyMovementAreaSettings();
    });
  });
}

function applyMovementAreaSettings() {
  movementAreaCube.position.set(
    movementAreaSettings.position.x,
    movementAreaSettings.position.y,
    movementAreaSettings.position.z,
  );
  movementAreaCube.scale.set(
    Math.max(0.1, movementAreaSettings.scale.x),
    Math.max(0.1, movementAreaSettings.scale.y),
    Math.max(0.1, movementAreaSettings.scale.z),
  );
}

function getMovementAreaBounds() {
  const halfWidth = movementAreaCube.scale.x / 2;
  const halfDepth = movementAreaCube.scale.z / 2;
  return {
    minX: movementAreaCube.position.x - halfWidth,
    maxX: movementAreaCube.position.x + halfWidth,
    minZ: movementAreaCube.position.z - halfDepth,
    maxZ: movementAreaCube.position.z + halfDepth,
  };
}

let environmentObject;
let environmentBaseScale = 1;
const flowerGroups = [];
const environmentColliders = [];
let environmentBounds;
const environmentSettings = {
  position: { x: -0.2, y: 0.1, z: 4.5 },
  scale: { x: 1.8, y: 1.8, z: 1.8 },
  rotation: { x: 0, y: 0, z: 0 },
};

function applyEnvironmentSettings() {
  environmentObject.position.set(
    environmentSettings.position.x,
    environmentSettings.position.y,
    environmentSettings.position.z,
  );
  environmentObject.scale.set(
    environmentBaseScale * environmentSettings.scale.x,
    environmentBaseScale * environmentSettings.scale.y,
    environmentBaseScale * environmentSettings.scale.z,
  );
  environmentObject.rotation.set(
    THREE.MathUtils.degToRad(environmentSettings.rotation.x),
    THREE.MathUtils.degToRad(environmentSettings.rotation.y),
    THREE.MathUtils.degToRad(environmentSettings.rotation.z),
  );
  updateEnvironmentCollision();
}

function updateEnvironmentCollision() {
  if (!environmentObject) return;

  environmentObject.updateWorldMatrix(true, true);
  environmentBounds = new THREE.Box3().setFromObject(environmentObject);
  environmentColliders.length = 0;

  const obstacleNames = [
    'Casa_Primavera',
    'Arvores_Primavera',
    'Cerca_Primavera',
    'Horta_Primavera',
    'Pedra_Primavera',
  ];

  for (const name of obstacleNames) {
    const obstacle = environmentObject.getObjectByName(name);
    if (!obstacle) continue;

    obstacle.updateWorldMatrix(true, true);
    const bounds = new THREE.Box3().setFromObject(obstacle);
    if (!bounds.isEmpty()) environmentColliders.push(bounds);
  }
}

function circleIntersectsBounds(x, z, bounds, radius) {
  const closestX = THREE.MathUtils.clamp(x, bounds.min.x, bounds.max.x);
  const closestZ = THREE.MathUtils.clamp(z, bounds.min.z, bounds.max.z);
  const dx = x - closestX;
  const dz = z - closestZ;
  return dx * dx + dz * dz < radius * radius;
}

function resolvePlayerCollision(position, radius = 0.45) {
  if (!environmentBounds) return position;

  position.x = THREE.MathUtils.clamp(
    position.x,
    environmentBounds.min.x + radius,
    environmentBounds.max.x - radius,
  );
  position.z = THREE.MathUtils.clamp(
    position.z,
    environmentBounds.min.z + radius,
    environmentBounds.max.z - radius,
  );

  for (const bounds of environmentColliders) {
    if (!circleIntersectsBounds(position.x, position.z, bounds, radius)) continue;

    const distances = [
      { distance: Math.abs(position.x - bounds.min.x), axis: 'x', value: bounds.min.x - radius },
      { distance: Math.abs(bounds.max.x - position.x), axis: 'x', value: bounds.max.x + radius },
      { distance: Math.abs(position.z - bounds.min.z), axis: 'z', value: bounds.min.z - radius },
      { distance: Math.abs(bounds.max.z - position.z), axis: 'z', value: bounds.max.z + radius },
    ];
    distances.sort((a, b) => a.distance - b.distance);

    position[distances[0].axis] = distances[0].value;
  }

  return position;
}

new GLTFLoader().load(
  '/Assets/Models/Environment/gameplay_primavera.glb',
  (gltf) => {
    environmentObject = gltf.scene;
    environmentObject.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    const originalBounds = new THREE.Box3().setFromObject(environmentObject);
    const originalSize = originalBounds.getSize(new THREE.Vector3());
    const horizontalSize = Math.max(originalSize.x, originalSize.z);
    environmentBaseScale = horizontalSize > 0 ? 26 / horizontalSize : 1;
    environmentObject.scale.setScalar(environmentBaseScale);

    world.add(environmentObject);
    applyEnvironmentSettings();
    updateEnvironmentCollision();

    for (const flowerName of ['Flor_amarela_Primavera', 'Flor_rosa_Primavera']) {
      const flower = environmentObject.getObjectByName(flowerName);
      if (!flower) continue;

      flower.userData.windBaseRotationX = flower.rotation.x;
      flower.userData.windBaseRotationZ = flower.rotation.z;
      flower.userData.windPhase = flowerGroups.length * 0.73;
      flowerGroups.push(flower);
    }
  },
  undefined,
  (error) => console.error('Não foi possível carregar gameplay_primavera.glb', error),
);

new FBXLoader().load(
  '/Assets/Models/Vegetables/gameplay_vegetais.fbx',
  (vegetables) => {
    vegetableModels = vegetables;
    console.log('Vegetable FBX objects:', vegetables.children.map((object) => object.name));
  },
  undefined,
  (error) => console.error('Não foi possível carregar gameplay_vegetais.fbx', error),
);

let player;
const moveTarget = new THREE.Vector3();
let playerMixer;
let walkAction;
let activePlayerAction;
let playerBaseScale = 1;
let breathingPhase = 0;
const dustParticles = [];
let dustSpawnTimer = 0;
const playerSettings = {
  position: { x: 0.0000495, y: 0, z: 2.8118965 },
  scale: { x: 1, y: 1, z: 1 },
  rotation: { x: 0, y: 0, z: 0 },
};

createPlayerControls();

function createPlayerControls() {
  const panel = document.createElement('div');
  panel.id = 'player-controls';
  panel.innerHTML = `
    <h2>Player</h2>
    <div class="editor-group">
      <strong>Posição</strong>
      ${numberFields('position', playerSettings.position, true)}
    </div>
    <div class="editor-group">
      <strong>Escala</strong>
      ${numberFields('scale', playerSettings.scale)}
    </div>
    <div class="editor-group">
      <strong>Rotação (graus)</strong>
      ${numberFields('rotation', playerSettings.rotation)}
    </div>
    <div class="editor-group">
      <strong>Clique do mouse (mundo)</strong>
      ${readOnlyNumberFields('mouse-click')}
    </div>
    <div class="editor-group">
      <strong>Posição atual do player</strong>
      ${readOnlyNumberFields('player-position')}
    </div>
  `;
  document.body.append(panel);
  applyDebugMode();

  panel.querySelectorAll('input').forEach((input) => {
    input.addEventListener('input', () => {
      if (!player) return;

      const value = Number(input.value);
      if (!Number.isFinite(value)) return;

      const [group, axis] = input.dataset.key.split('.');
      if (group === 'position' && axis === 'y') {
        input.value = '0';
        playerSettings.position.y = 0;
        applyPlayerSettings();
        return;
      }
      playerSettings[group][axis] = value;
      applyPlayerSettings();
    });
  });
}

function numberFields(group, values, lockY = false) {
  return ['x', 'y', 'z'].map((axis) => `
    <label>
      <span>${axis.toUpperCase()}</span>
      <input type="number" step="0.1" value="${values[axis]}" data-key="${group}.${axis}" ${lockY && axis === 'y' ? 'readonly' : ''}>
    </label>
  `).join('');
}

function readOnlyNumberFields(prefix) {
  return ['x', 'y', 'z'].map((axis) => `
    <label>
      <span>${axis.toUpperCase()}</span>
      <input type="number" step="0.01" value="0" data-readonly-key="${prefix}.${axis}" readonly>
    </label>
  `).join('');
}

function updateMouseClickFields(position) {
  document.querySelectorAll('[data-readonly-key^="mouse-click."]').forEach((input) => {
    const axis = input.dataset.readonlyKey.split('.')[1];
    input.value = Number(position[axis] ?? 0).toFixed(3);
  });
}

function updatePlayerPositionFields(position) {
  document.querySelectorAll('[data-readonly-key^="player-position."]').forEach((input) => {
    const axis = input.dataset.readonlyKey.split('.')[1];
    input.value = Number(position[axis] ?? 0).toFixed(3);
  });
}

function applyPlayerSettings() {
  playerSettings.position.y = 0;
  player.position.set(
    playerSettings.position.x,
    0,
    playerSettings.position.z,
  );
  clampPlayerMovement(player.position);
  player.scale.set(
    playerBaseScale * playerSettings.scale.x,
    playerBaseScale * playerSettings.scale.y,
    playerBaseScale * playerSettings.scale.z,
  );
  player.rotation.set(
    THREE.MathUtils.degToRad(playerSettings.rotation.x),
    THREE.MathUtils.degToRad(playerSettings.rotation.y),
    THREE.MathUtils.degToRad(playerSettings.rotation.z),
  );
  moveTarget.set(player.position.x, player.position.y, player.position.z);
}

function clampPlayerMovement(position) {
  const bounds = getMovementAreaBounds();
  position.x = THREE.MathUtils.clamp(position.x, bounds.minX, bounds.maxX);
  position.y = 0;
  position.z = THREE.MathUtils.clamp(position.z, bounds.minZ, bounds.maxZ);
  return position;
}

new GLTFLoader().load(
  '/Assets/Models/Characters/Fazendeiro.glb',
  (gltf) => {
    player = gltf.scene;
    player.traverse((child) => {
      if (/Vara|Cesto|Cesta/i.test(child.name)) {
        child.visible = false;
      }
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    const bounds = new THREE.Box3().setFromObject(player);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const targetHeight = 2.1;
    const scale = targetHeight / Math.max(size.y, 0.001);
    playerBaseScale = scale;
    player.position.set(
      playerSettings.position.x,
      playerSettings.position.y,
      playerSettings.position.z,
    );

    playerMixer = new THREE.AnimationMixer(player);
    const runClip =
      gltf.animations.find((clip) => /^(correndo|corrida|run)$/i.test(clip.name)) ??
      gltf.animations.find((clip) => clip.name === 'Andando_Normal');

    if (runClip) {
      walkAction = playerMixer.clipAction(runClip);
      walkAction.reset();
      walkAction.enabled = true;
      walkAction.setEffectiveTimeScale(1.45);
      walkAction.setLoop(THREE.LoopRepeat, Infinity);
      walkAction.clampWhenFinished = false;
    }

    const plantingClip = gltf.animations.find((clip) => clip.name === 'Plantando');
    if (plantingClip) {
      plantingAction = playerMixer.clipAction(plantingClip);
    }

    const wateringClip = gltf.animations.find((clip) => clip.name === 'Regando');
    if (wateringClip) {
      wateringAction = playerMixer.clipAction(wateringClip);
    }

    const harvestingClip = gltf.animations.find((clip) => clip.name === 'Colhendo');
    if (harvestingClip) {
      harvestingAction = playerMixer.clipAction(harvestingClip);
    }

    playerMixer.addEventListener('finished', (event) => {
      if (event.action === plantingAction) finishPlantingAnimation();
      if (event.action === wateringAction) finishWateringAnimation();
      if (event.action === harvestingAction) finishHarvestingAnimation();
    });

    applyPlayerSettings();
    syncPlayerPanel();
    moveTarget.set(player.position.x, player.position.y, player.position.z);
    scene.add(player);
  },
  undefined,
  (error) => console.error('Não foi possível carregar Fazendeiro.glb', error),
);

function syncPlayerPanel() {
  document.querySelectorAll('#player-controls input').forEach((input) => {
    if (!input.dataset.key) return;
    const [group, axis] = input.dataset.key.split('.');
    input.value = playerSettings[group][axis];
  });
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

renderer.domElement.addEventListener('pointerdown', (event) => {
  const bounds = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  if (activeWaterPrompts.length > 0) {
    const moundHits = raycaster.intersectObjects(plantedMounds, true);
    const hitMound = moundHits.length > 0
      ? moundHits[0].object.parent?.userData.isPlantingMound
        ? moundHits[0].object.parent
        : moundHits[0].object.parent?.parent?.userData.isPlantingMound
          ? moundHits[0].object.parent.parent
          : null
      : null;

    if (hitMound) {
      const prompt = activeWaterPrompts.find((item) =>
        item.userData.moundPosition.distanceTo(hitMound.position) < 0.5,
      );
      if (!prompt) return;
      const promptPosition = prompt.userData.moundPosition;
      const distanceToPromptMound = hitMound.position.distanceTo(promptPosition);
      if (distanceToPromptMound < 0.5) {
        startWatering(promptPosition);
      }
      return;
    }
  }

  const matureMoundHits = raycaster.intersectObjects(plantedMounds, true);
  if (matureMoundHits.length > 0) {
    let hitObject = matureMoundHits[0].object;
    while (hitObject && !hitObject.userData.isPlantingMound) {
      hitObject = hitObject.parent;
    }
    if (hitObject?.userData.growthStage === 4) {
      startHarvesting(hitObject);
      return;
    }
  }

  const fieldHit = raycaster.intersectObjects(plantingFields, false)[0];
  if (fieldHit) {
    selectedPlantingPosition = fieldHit.object.position.clone();
    moveTarget.set(fieldHit.object.position.x, 0, fieldHit.object.position.z);
    clampPlayerMovement(moveTarget);

    const fieldAlreadyPlanted = plantedMounds.some((mound) =>
      Math.hypot(
        mound.position.x - fieldHit.object.position.x,
        mound.position.z - fieldHit.object.position.z,
      ) < 0.5,
    );

    if (fieldAlreadyPlanted) {
      updateMouseClickFields(fieldHit.object.position);
      return;
    }

    harvestOpeningOnCanvasPointer = true;
    openHarvestPanel();
    updateMouseClickFields(fieldHit.object.position);
    return;
  }

  const hit = raycaster.intersectObject(ground)[0];
  if (!hit) return;

  const movementBounds = getMovementAreaBounds();
  const isInsideMovementArea =
    hit.point.x >= movementBounds.minX &&
    hit.point.x <= movementBounds.maxX &&
    hit.point.z >= movementBounds.minZ &&
    hit.point.z <= movementBounds.maxZ;

  if (!isInsideMovementArea) return;

  updateMouseClickFields(hit.point);
  moveTarget.set(hit.point.x, 0, hit.point.z);
  clampPlayerMovement(moveTarget);
});

function resize() {
  resizeCameraFrustum();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function resizeCameraFrustum() {
  const aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}

window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();

function animate() {
  const delta = Math.min(clock.getDelta(), 0.05);
  cameraBreathPhase += delta * 0.65;
  const cameraBreath = (Math.sin(cameraBreathPhase) + 1) * 0.5;
  camera.position.y = cameraBasePosition.y + (cameraBreath - 0.5) * 0.12;
  camera.lookAt(cameraTarget);
  updateFlowerWind(clock.elapsedTime);
  updateCropGrowth(clock.elapsedTime);
  if (playerMixer) playerMixer.update(delta);
  updateWaterPromptPositions();
  updateWaterDrops(delta);

  if (player) {
    updatePlayerPositionFields(player.position);

    if (pendingWaterPosition && !isWatering) {
      const distanceToWater = Math.hypot(
        player.position.x - pendingWaterPosition.x,
        player.position.z - pendingWaterPosition.z,
      );
      if (distanceToWater <= 1.2) {
        const wateringPosition = pendingWaterPosition.clone();
        pendingWaterPosition = null;
        startWatering(wateringPosition);
      }
    }

    if (pendingHarvest && !isHarvesting) {
      const harvestDistance = Math.hypot(
        player.position.x - pendingHarvest.position.x,
        player.position.z - pendingHarvest.position.z,
      );
      if (harvestDistance <= 1.2) {
        const mound = pendingHarvest;
        pendingHarvest = null;
        startHarvesting(mound);
      }
    }

    if (isPlanting || isWatering || isHarvesting) {
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
      return;
    }
    const dx = moveTarget.x - player.position.x;
    const dz = moveTarget.z - player.position.z;
    const distance = Math.hypot(dx, dz);

    if (distance > 0.08) {
      const step = Math.min(distance, 3.2 * delta);
      const nextPosition = player.position.clone();
      nextPosition.x += dx / distance * step;
      nextPosition.z += dz / distance * step;
      clampPlayerMovement(nextPosition);
      player.position.x = nextPosition.x;
      player.position.z = nextPosition.z;
      player.position.y = 0;
      clampPlayerMovement(moveTarget);
      dustSpawnTimer -= delta;
      if (dustSpawnTimer <= 0) {
        spawnDust(player.position);
        dustSpawnTimer = 0.09;
      }
      player.scale.set(
        playerBaseScale * playerSettings.scale.x,
        playerBaseScale * playerSettings.scale.y,
        playerBaseScale * playerSettings.scale.z,
      );
      const targetRotationY = THREE.MathUtils.degToRad(playerSettings.rotation.y)
        + Math.atan2(dx, dz);
      const rotationDifference = Math.atan2(
        Math.sin(targetRotationY - player.rotation.y),
        Math.cos(targetRotationY - player.rotation.y),
      );
      player.rotation.y += rotationDifference * (1 - Math.exp(-8 * delta));
      setPlayerAnimation(walkAction);
    } else {
      setPlayerAnimation(null);
      breathingPhase += delta * 1.8;
      const breath = (Math.sin(breathingPhase) + 1) * 0.5;
      const baseScaleY = playerBaseScale * playerSettings.scale.y;
      player.scale.y = baseScaleY * (1 + 0.012 * breath);
      player.scale.x = playerBaseScale * playerSettings.scale.x * (1 + 0.004 * breath);
      player.scale.z = playerBaseScale * playerSettings.scale.z * (1 + 0.004 * breath);
      player.position.y = 0;
    }
  }

  updateDust(delta);

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

function updateWaterDrops(delta) {
  for (let index = wateringDrops.length - 1; index >= 0; index -= 1) {
    const drop = wateringDrops[index];
    drop.userData.life -= delta;
    drop.position.addScaledVector(drop.userData.velocity, delta);
    drop.userData.velocity.y -= 1.8 * delta;
    drop.material.opacity = Math.max(0, drop.userData.life);

    if (drop.userData.life <= 0) {
      scene.remove(drop);
      drop.geometry.dispose();
      drop.material.dispose();
      wateringDrops.splice(index, 1);
    }
  }
}

function updateFlowerWind(elapsedTime) {
  for (const flower of flowerGroups) {
    const phase = flower.userData.windPhase;
    const lightBreeze = Math.sin(elapsedTime * 0.48 + phase) * 0.0015;
    const gustEnvelope = Math.pow(Math.max(0, Math.sin(elapsedTime * 0.22 + phase)), 8);
    const gust = Math.sin(elapsedTime * 1.15 + phase * 1.7) * gustEnvelope * 0.003;
    flower.rotation.z = flower.userData.windBaseRotationZ + lightBreeze + gust;
    flower.rotation.x = flower.userData.windBaseRotationX + gust * 0.25;
  }
}

function spawnDust(position) {
  const puff = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 6, 4),
    new THREE.MeshBasicMaterial({
      color: 0xd8d4c8,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );
  puff.position.set(
    position.x + (Math.random() - 0.5) * 0.22,
    0.08,
    position.z + (Math.random() - 0.5) * 0.22,
  );
  puff.userData.velocity = new THREE.Vector3(
    (Math.random() - 0.5) * 0.12,
    0.18 + Math.random() * 0.12,
    (Math.random() - 0.5) * 0.12,
  );
  puff.userData.life = 0.55;
  scene.add(puff);
  dustParticles.push(puff);
}

function updateDust(delta) {
  for (let index = dustParticles.length - 1; index >= 0; index -= 1) {
    const puff = dustParticles[index];
    puff.userData.life -= delta;
    puff.position.addScaledVector(puff.userData.velocity, delta);
    puff.scale.addScalar(delta * 0.75);
    puff.material.opacity = Math.max(0, puff.userData.life / 0.55 * 0.32);

    if (puff.userData.life <= 0) {
      scene.remove(puff);
      puff.geometry.dispose();
      puff.material.dispose();
      dustParticles.splice(index, 1);
    }
  }
}

animate();

function setPlayerAnimation(nextAction) {
  if (nextAction && activePlayerAction === nextAction) return;

  if (nextAction) {
    nextAction.reset();
    nextAction.enabled = true;
    nextAction.setEffectiveWeight(1);
    nextAction.setLoop(THREE.LoopRepeat, Infinity);
    nextAction.play();

    if (activePlayerAction) {
      activePlayerAction.crossFadeTo(nextAction, 0.18, true);
    }
  } else if (activePlayerAction) {
    activePlayerAction.fadeOut(0.18);
  }

  activePlayerAction = nextAction;
}

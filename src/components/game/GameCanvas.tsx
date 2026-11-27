import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { useGameStore } from '../../store/gameStore';
import { WEAPON_REGISTRY } from '../../game/assets/WeaponRegistry';
import { CHARACTER_REGISTRY } from '../../game/assets/CharacterRegistry';
import { CharacterLoader } from '../../game/character/CharacterLoader';
import { CharacterRenderer, CharacterRig } from '../../game/character/CharacterRenderer';
import { CharacterController } from '../../game/character/CharacterController';
import { buildWeaponModel } from '../../game/assets/ProceduralModels';
import {
  buildBattleArenaMap,
  buildDropshipAircraft,
  buildParachuteCanopy,
} from '../../game/world/MapBuilder';
import { BackpackModal } from './BackpackModal';
import { sound } from '../../utils/audio';
import { WeaponDef, BotState, LootItem, LootRarity, BackpackState } from '../../types/game';
import {
  Shield,
  Heart,
  Crosshair,
  Volume2,
  VolumeX,
  Menu,
  Activity,
  RotateCw,
  Zap,
  Plane,
  Package,
  Compass,
} from 'lucide-react';

// Pre-allocated math helpers (zero GC inside animation loop)
const _raycaster = new THREE.Raycaster();
const _centerNDC = new THREE.Vector2(0, 0);
const _muzzleWorld = new THREE.Vector3();
const _targetWorld = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _spreadDir = new THREE.Vector3();

type MatchPhase = 'aircraft' | 'freefall' | 'parachute' | 'active';

interface Tracer {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
}

interface ImpactSpark {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  active: boolean;
  life: number;
}

const RARITY_HEX: Record<LootRarity, number> = {
  common: 0x94a3b8,
  uncommon: 0x22c55e,
  rare: 0x06b6d4,
  epic: 0xa855f7,
  legendary: 0xf59e0b,
};

const COMPASS_POINTS = [
  { deg: 0, label: 'N' },
  { deg: 45, label: 'NE' },
  { deg: 90, label: 'E' },
  { deg: 135, label: 'SE' },
  { deg: 180, label: 'S' },
  { deg: 225, label: 'SW' },
  { deg: 270, label: 'W' },
  { deg: 315, label: 'NW' },
];

export const GameCanvas: React.FC = () => {
  const {
    setScreen,
    gameMode,
    botDifficulty,
    selectedCharacterId,
    settings,
    updateStats,
    setMatchResult,
    equippedWeaponId,
    loadoutWeapons,
  } = useGameStore();

  const selectedCharacter = CharacterLoader.resolve(selectedCharacterId);
  const initialPrimary =
    WEAPON_REGISTRY.find((w) => w.id === equippedWeaponId) || loadoutWeapons[0] || WEAPON_REGISTRY[0];
  const initialSecondary =
    WEAPON_REGISTRY.find((w) => w.id !== initialPrimary.id && w.id === 'barrett_50') ||
    WEAPON_REGISTRY[5] ||
    WEAPON_REGISTRY[1];
  const initialMelee =
    WEAPON_REGISTRY.find((w) => w.id === 'combat_blade') || WEAPON_REGISTRY[12];

  const containerRef = useRef<HTMLDivElement>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement>(null);

  // Match Phase & Drop HUD
  const [phase, setPhase] = useState<MatchPhase>(gameMode === 'training' ? 'active' : 'aircraft');
  const [altitude, setAltitude] = useState(155);
  const [compassHeading, setCompassHeading] = useState(0);

  // Gameplay Vitals
  const [health, setHealth] = useState(100);
  const [maxHealth] = useState(100);
  const [armor, setArmor] = useState(Math.min(100, 35 + selectedCharacter.passive.armorBonus));
  const [maxArmor] = useState(100);
  const [staminaPct, setStaminaPct] = useState(100);

  // 3 Weapon Slots & Backpack
  const [slots, setSlots] = useState<[WeaponDef, WeaponDef, WeaponDef]>([
    initialPrimary,
    initialSecondary,
    initialMelee,
  ]);
  const [activeSlot, setActiveSlot] = useState<0 | 1 | 2>(0);
  const [slotAmmo, setSlotAmmo] = useState<[number, number, number]>([
    initialPrimary.magSize,
    initialSecondary.magSize,
    initialMelee.magSize,
  ]);
  const [slotReserve, setSlotReserve] = useState<[number, number, number]>([
    initialPrimary.reserveAmmo,
    initialSecondary.reserveAmmo,
    initialMelee.reserveAmmo,
  ]);

  const [backpack, setBackpack] = useState<BackpackState>({
    medkits: 1,
    bandages: 2,
    armorPlates: 1,
    ammoReserveBonus: 0,
    maxCapacity: 20,
  });
  const [backpackOpen, setBackpackOpen] = useState(false);

  const totalMatchParticipants =
    gameMode === 'training' ? 1 : gameMode === 'duo' ? 16 : gameMode === 'squad' ? 20 : 15;

  const [isReloading, setIsReloading] = useState(false);
  const [nearbyPrompt, setNearbyPrompt] = useState<string | null>(null);
  const [aliveCount, setAliveCount] = useState(totalMatchParticipants);
  const [killCount, setKillCount] = useState(0);
  const [matchTime, setMatchTime] = useState(0);

  // Safe Zone HUD
  const [safeZoneRadius, setSafeZoneRadius] = useState(420);
  const [zoneStage, setZoneStage] = useState(1);
  const [zoneCountdown, setZoneCountdown] = useState(18);
  const [zoneShrinking, setZoneShrinking] = useState(false);
  const [outsideZone, setOutsideZone] = useState(false);

  // Combat feedback & UI states
  const [isAiming, setIsAiming] = useState(false);
  const [isCrouching, setIsCrouching] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hitMarker, setHitMarker] = useState(false);
  const [damageFlash, setDamageFlash] = useState(false);

  // FPS Monitor
  const [currentFPS, setCurrentFPS] = useState(30);
  const [avgFPS, setAvgFPS] = useState(30);

  // Mutable refs for 60fps loop
  const phaseRef = useRef<MatchPhase>(phase);
  const slotsRef = useRef<[WeaponDef, WeaponDef, WeaponDef]>(slots);
  const activeSlotRef = useRef<0 | 1 | 2>(activeSlot);
  const slotAmmoRef = useRef<[number, number, number]>(slotAmmo);
  const slotReserveRef = useRef<[number, number, number]>(slotReserve);
  const backpackRef = useRef<BackpackState>(backpack);
  const backpackOpenRef = useRef(false);
  const isReloadingRef = useRef(false);
  const isAimingRef = useRef(false);
  const isCrouchingRef = useRef(false);
  const sprintToggleRef = useRef(false);

  const switchWeaponTriggerRef = useRef<((slot: 0 | 1 | 2) => void) | null>(null);
  const reloadTriggerRef = useRef<(() => void) | null>(null);
  const jumpAircraftTriggerRef = useRef<(() => void) | null>(null);
  const deployChuteTriggerRef = useRef<(() => void) | null>(null);
  const pickupTriggerRef = useRef<(() => void) | null>(null);
  const useMedkitTriggerRef = useRef<(() => void) | null>(null);
  const useBandageTriggerRef = useRef<(() => void) | null>(null);
  const useArmorTriggerRef = useRef<(() => void) | null>(null);

  const mobileInputRef = useRef({
    forward: 0,
    strafe: 0,
    fire: false,
    jump: false,
    sprint: false,
  });
  const [joystickKnob, setJoystickKnob] = useState({ x: 0, y: 0 });
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    slotsRef.current = slots;
  }, [slots]);
  useEffect(() => {
    activeSlotRef.current = activeSlot;
  }, [activeSlot]);
  useEffect(() => {
    backpackRef.current = backpack;
  }, [backpack]);
  useEffect(() => {
    backpackOpenRef.current = backpackOpen;
  }, [backpackOpen]);
  useEffect(() => {
    isAimingRef.current = isAiming;
  }, [isAiming]);
  useEffect(() => {
    isCrouchingRef.current = isCrouching;
  }, [isCrouching]);

  useEffect(() => {
    if (!containerRef.current) return;
    CharacterLoader.preloadAllTextures();

    const container = containerRef.current;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x88b8dc);
    scene.fog = new THREE.FogExp2(0x88b8dc, 0.0018);

    const camera = new THREE.PerspectiveCamera(settings.fov || 75, width / height, 0.4, 1800);

    const quality = settings.graphicsQuality;
    const isVeryLow = quality === 'very-low';
    const isLow = quality === 'low';

    const pixelRatio = isSoftwareGl
      ? 1
      : isVeryLow
      ? 0.75
      : isLow
      ? 1.0
      : Math.min(window.devicePixelRatio, 2);
    const enableShadows = settings.shadowsEnabled && !isSoftwareGl && !isVeryLow;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl && !isVeryLow,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(pixelRatio);
    renderer.shadowMap.enabled = enableShadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3b4d36, 0.8);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfff4e0, 1.4);
    dirLight.position.set(240, 400, 190);
    if (enableShadows) {
      dirLight.castShadow = true;
      dirLight.shadow.camera.top = 320;
      dirLight.shadow.camera.bottom = -320;
      dirLight.shadow.camera.left = -320;
      dirLight.shadow.camera.right = 320;
      dirLight.shadow.bias = -0.0005;
      dirLight.shadow.normalBias = 0.02;
      dirLight.shadow.mapSize.width = 1024;
      dirLight.shadow.mapSize.height = 1024;
    }
    scene.add(dirLight);

    // --- BUILD MAP & LANDMARKS ---
    const arenaMap = buildBattleArenaMap(scene, enableShadows, isVeryLow, isLow);
    const { groundHeightAt, buildingColliders, collidableMeshes, landmarks, lootAnchors } = arenaMap;

    // --- DROPSHIP AIRCRAFT & PARACHUTE ---
    const flightAngle = Math.random() * Math.PI * 2;
    const planeStart = new THREE.Vector3(
      Math.cos(flightAngle) * -420,
      155,
      Math.sin(flightAngle) * -420
    );
    const planeEnd = new THREE.Vector3(
      Math.cos(flightAngle) * 420,
      155,
      Math.sin(flightAngle) * 420
    );
    let planeProgress = 0.05;
    const dropship = buildDropshipAircraft();
    dropship.group.position.copy(planeStart);
    dropship.group.lookAt(planeEnd);
    dropship.group.visible = gameMode !== 'training';
    scene.add(dropship.group);

    let parachuteObj: { group: THREE.Group; dispose: () => void } | null = null;
    const attachParachute = () => {
      if (parachuteObj) return;
      parachuteObj = buildParachuteCanopy();
      playerRig.group.add(parachuteObj.group);
      sound.playParachute();
    };
    const detachParachute = () => {
      if (!parachuteObj) return;
      playerRig.group.remove(parachuteObj.group);
      parachuteObj.dispose();
      parachuteObj = null;
    };

    // --- MULTI-STAGE SHRINKING SAFE ZONE ---
    const zoneStages = [
      { holdSec: 18, targetRadius: 270, dps: 2 },
      { holdSec: 16, targetRadius: 165, dps: 5 },
      { holdSec: 14, targetRadius: 85, dps: 9 },
      { holdSec: 12, targetRadius: 32, dps: 15 },
    ];
    let stageIdx = 0;
    let stageTimer = zoneStages[0].holdSec;
    let isZoneClosing = false;
    const initialZoneRadius = 420;
    let currentRadius = initialZoneRadius;
    const zoneCenterX = gameMode === 'training' ? 0 : (Math.random() - 0.5) * 180;
    const zoneCenterZ = gameMode === 'training' ? 0 : (Math.random() - 0.5) * 180;
    let currentZoneX = 0;
    let currentZoneZ = 0;

    const zoneGeo = new THREE.CylinderGeometry(initialZoneRadius, initialZoneRadius, 90, 48, 1, true);
    const zoneMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const safeZoneMesh = new THREE.Mesh(zoneGeo, zoneMat);
    safeZoneMesh.position.set(0, 35, 0);
    scene.add(safeZoneMesh);

    // --- SPAWN SELECTED PLAYABLE CHARACTER & CONTROLLER ---
    const playerRig = CharacterRenderer.createCharacterRig(selectedCharacter.id, enableShadows, false);
    scene.add(playerRig.group);
    if (gameMode === 'training') {
      playerRig.group.position.set(30, groundHeightAt(30, -45), -45);
    } else {
      playerRig.group.position.copy(planeStart);
      playerRig.group.visible = false;
    }

    const controller = new CharacterController(playerRig);

    let currentWeaponModel = buildWeaponModel(slotsRef.current[activeSlotRef.current].id);
    playerRig.weaponMount.add(currentWeaponModel.group);

    const flashMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    flashMesh.visible = false;
    scene.add(flashMesh);

    // Pooled Bullet Tracers
    const tracerPool: Tracer[] = [];
    const tracerGeo = new THREE.CylinderGeometry(0.06, 0.06, 4.5, 5);
    tracerGeo.rotateX(Math.PI / 2);
    const tracerMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let t = 0; t < 20; t++) {
      const m = new THREE.Mesh(tracerGeo, tracerMat);
      m.visible = false;
      scene.add(m);
      tracerPool.push({ mesh: m, active: false, life: 0 });
    }

    const spawnTracer = (start: THREE.Vector3, end: THREE.Vector3) => {
      const tracer = tracerPool.find((tr) => !tr.active) || tracerPool[0];
      tracer.active = true;
      tracer.life = 0.14;
      tracer.mesh.visible = true;
      tracer.mesh.position.copy(start).lerp(end, 0.45);
      tracer.mesh.lookAt(end);
    };

    // Pooled Hit Impact Sparks
    const sparkPool: ImpactSpark[] = [];
    const sparkGeo = new THREE.SphereGeometry(0.28, 6, 6);
    for (let s = 0; s < 14; s++) {
      const sMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const sm = new THREE.Mesh(sparkGeo, sMat);
      sm.visible = false;
      scene.add(sm);
      sparkPool.push({ mesh: sm, mat: sMat, active: false, life: 0 });
    }
    const spawnImpactSpark = (pos: THREE.Vector3, isEnemyHit: boolean) => {
      const sp = sparkPool.find((x) => !x.active) || sparkPool[0];
      sp.active = true;
      sp.life = 0.18;
      sp.mat.color.setHex(isEnemyHit ? 0xef4444 : 0xfef08a);
      sp.mesh.position.copy(pos);
      sp.mesh.scale.setScalar(isEnemyHit ? 1.4 : 0.9);
      sp.mesh.visible = true;
    };

    const swapInHandWeapon = (weaponId: string) => {
      playerRig.weaponMount.remove(currentWeaponModel.group);
      currentWeaponModel = buildWeaponModel(weaponId);
      playerRig.weaponMount.add(currentWeaponModel.group);
    };

    switchWeaponTriggerRef.current = (slotIdx: 0 | 1 | 2) => {
      if (isReloadingRef.current) return;
      activeSlotRef.current = slotIdx;
      setActiveSlot(slotIdx);
      swapInHandWeapon(slotsRef.current[slotIdx].id);
      sound.playClick();
    };

    reloadTriggerRef.current = () => {
      const idx = activeSlotRef.current;
      const weapon = slotsRef.current[idx];
      if (isReloadingRef.current || weapon.category === 'melee') return;
      if (slotAmmoRef.current[idx] >= weapon.magSize || slotReserveRef.current[idx] <= 0) return;

      const reloadDur = weapon.reloadTime * selectedCharacter.passive.reloadMultiplier;
      isReloadingRef.current = true;
      setIsReloading(true);
      controller.triggerReload(reloadDur);
      sound.playReload();

      window.setTimeout(() => {
        if (unmounted || matchEnded) return;
        const currentIdx = activeSlotRef.current;
        const w = slotsRef.current[currentIdx];
        const needed = w.magSize - slotAmmoRef.current[currentIdx];
        const taken = Math.min(needed, slotReserveRef.current[currentIdx]);

        const nextAmmo: [number, number, number] = [...slotAmmoRef.current] as [number, number, number];
        const nextReserve: [number, number, number] = [...slotReserveRef.current] as [
          number,
          number,
          number
        ];
        nextAmmo[currentIdx] += taken;
        nextReserve[currentIdx] -= taken;

        slotAmmoRef.current = nextAmmo;
        slotReserveRef.current = nextReserve;
        setSlotAmmo(nextAmmo);
        setSlotReserve(nextReserve);

        isReloadingRef.current = false;
        setIsReloading(false);
      }, reloadDur * 1000);
    };

    // --- DROP PHASE TRANSITIONS ---
    let freefallVelY = -32;
    let landingGuardTimer = 0;

    jumpAircraftTriggerRef.current = () => {
      if (phaseRef.current !== 'aircraft') return;
      phaseRef.current = 'freefall';
      setPhase('freefall');
      playerRig.group.visible = true;
      playerRig.group.position.set(
        dropship.group.position.x,
        dropship.group.position.y - 6,
        dropship.group.position.z
      );
      freefallVelY = -30;
      sound.playClick();
    };

    deployChuteTriggerRef.current = () => {
      if (phaseRef.current !== 'freefall') return;
      phaseRef.current = 'parachute';
      setPhase('parachute');
      attachParachute();
      freefallVelY = -14;
    };

    // --- LOOT ITEMS & DYNAMIC BOT DEATH CRATES ---
    const lootItems: LootItem[] = [];
    const lootGroups: THREE.Group[] = [];

    const createLootVisual = (item: LootItem) => {
      const lGroup = new THREE.Group();
      const ringColor = RARITY_HEX[item.rarity] || 0x06b6d4;
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 1.6, 0.22, 12),
        new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.65 })
      );
      pad.position.y = 0.14;
      lGroup.add(pad);

      if (item.type === 'weapon' && item.weaponData) {
        const wModel = buildWeaponModel(item.weaponData.id);
        wModel.group.position.y = 1.55;
        wModel.group.rotation.z = 0.18;
        lGroup.add(wModel.group);
      } else {
        const boxColor =
          item.type === 'medkit'
            ? 0x16a34a
            : item.type === 'bandage'
            ? 0xf59e0b
            : item.type === 'armor'
            ? 0x2563eb
            : item.type === 'crate'
            ? 0xd97706
            : 0x06b6d4;
        const crate = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 1.0, 1.2),
          new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.38, metalness: 0.25 })
        );
        crate.position.y = 1.05;
        lGroup.add(crate);
      }

      lGroup.position.set(item.position[0], item.position[1], item.position[2]);
      scene.add(lGroup);
      lootGroups.push(lGroup);
    };

    // Spawn loot inside buildings & landmarks
    lootAnchors.forEach((anchor, idx) => {
      const lx = anchor.x + (Math.random() - 0.5) * 4;
      const lz = anchor.z + (Math.random() - 0.5) * 4;
      const ly = groundHeightAt(lx, lz);
      const roll = idx % 5;
      const type: LootItem['type'] =
        roll === 0 || roll === 3
          ? 'weapon'
          : roll === 1
          ? 'medkit'
          : roll === 2
          ? 'armor'
          : 'bandage';
      const wData = type === 'weapon' ? WEAPON_REGISTRY[idx % WEAPON_REGISTRY.length] : undefined;
      const rarity: LootRarity =
        anchor.tier === 'high' ? 'legendary' : anchor.tier === 'mid' ? 'rare' : 'uncommon';

      const item: LootItem = {
        id: `loot_anchor_${idx}`,
        type,
        rarity,
        weaponData: wData,
        amount: type === 'medkit' ? 1 : type === 'bandage' ? 2 : 50,
        position: [lx, ly, lz],
        pickedUp: false,
      };
      lootItems.push(item);
      createLootVisual(item);
    });

    // Extra field loot & training racks
    for (let l = 0; l < 20; l++) {
      const lx = gameMode === 'training' ? 20 + (l % 5) * 8 : (Math.random() - 0.5) * 620;
      const lz = gameMode === 'training' ? -60 + Math.floor(l / 5) * 8 : (Math.random() - 0.5) * 620;
      const ly = groundHeightAt(lx, lz);
      const kind: LootItem['type'] =
        l % 4 === 0 ? 'weapon' : l % 4 === 1 ? 'ammo' : l % 4 === 2 ? 'medkit' : 'armor';
      const wData = kind === 'weapon' ? WEAPON_REGISTRY[l % WEAPON_REGISTRY.length] : undefined;

      const item: LootItem = {
        id: `loot_field_${l}`,
        type: kind,
        rarity: kind === 'weapon' ? 'epic' : 'uncommon',
        weaponData: wData,
        amount: kind === 'ammo' ? 45 : 1,
        position: [lx, ly, lz],
        pickedUp: false,
      };
      lootItems.push(item);
      createLootVisual(item);
    }

    // --- AI BOTS ---
    const playableRoster = CHARACTER_REGISTRY.filter((c) => c.unlocked);
    const botCount = totalMatchParticipants - 1;
    const bots: BotState[] = [];
    const botRigs: CharacterRig[] = [];

    const botAggression =
      botDifficulty === 'hard'
        ? { shotCooldown: 1.5, dmg: 12, speed: 10.5, armor: 50 }
        : botDifficulty === 'easy'
        ? { shotCooldown: 3.1, dmg: 6, speed: 7.0, armor: 15 }
        : { shotCooldown: 2.2, dmg: 9, speed: 8.8, armor: 30 };

    for (let i = 0; i < botCount; i++) {
      const lm = landmarks[i % landmarks.length];
      const angle = Math.random() * Math.PI * 2;
      const offsetR = gameMode === 'training' ? 18 + i * 10 : 25 + Math.random() * 65;
      const bx =
        gameMode === 'training'
          ? 70 + (i % 3) * 16
          : Math.max(-420, Math.min(420, lm.x + Math.cos(angle) * offsetR));
      const bz =
        gameMode === 'training'
          ? -45 + Math.floor(i / 3) * 18
          : Math.max(-420, Math.min(420, lm.z + Math.sin(angle) * offsetR));
      const by = groundHeightAt(bx, bz);

      const botChar = playableRoster[i % playableRoster.length];
      const botWeapon = WEAPON_REGISTRY[i % WEAPON_REGISTRY.length];

      bots.push({
        id: `bot_${i}`,
        name: `${botChar.name} [AI]`,
        characterId: botChar.id,
        x: bx,
        z: bz,
        y: by,
        rotation: Math.random() * Math.PI * 2,
        health: 100,
        maxHealth: 100,
        armor: botAggression.armor,
        isAlive: true,
        targetX: bx + (Math.random() - 0.5) * 120,
        targetZ: bz + (Math.random() - 0.5) * 120,
        state: 'patrol',
        lastShotTime: 0,
        strafeDir: i % 2 === 0 ? 1 : -1,
      });

      const bRig = CharacterRenderer.createCharacterRig(botChar.id, enableShadows, true);
      const bWep = buildWeaponModel(botWeapon.id);
      bRig.weaponMount.add(bWep.group);
      bRig.group.position.set(bx, by, bz);
      scene.add(bRig.group);
      botRigs.push(bRig);
    }

    // --- INPUT & COMBAT STATE ---
    const keysPressed: Record<string, boolean> = {};
    let jumpBuffered = false;
    let cameraAngle = 0;
    let cameraPitch = 0.12;
    let recoilOffset = 0;
    let lastShotTimestamp = 0;
    let isMouseFiring = false;
    let stepAudioTimer = 0;
    let planeAudioTimer = 0;

    let currentHealth = 100;
    let currentArmor = Math.min(100, 35 + selectedCharacter.passive.armorBonus);
    let currentKills = 0;
    let currentAlive = totalMatchParticipants;
    let matchEnded = false;
    let unmounted = false;
    const lootRange = 8.0 * selectedCharacter.passive.lootRadiusMultiplier;

    // Healing & Armor actions
    useMedkitTriggerRef.current = () => {
      if (backpackRef.current.medkits <= 0 || currentHealth >= maxHealth || matchEnded) return;
      const nextBp = { ...backpackRef.current, medkits: backpackRef.current.medkits - 1 };
      backpackRef.current = nextBp;
      setBackpack(nextBp);
      currentHealth = Math.min(maxHealth, currentHealth + 60);
      setHealth(currentHealth);
      sound.playHeal();
    };

    useBandageTriggerRef.current = () => {
      if (backpackRef.current.bandages <= 0 || currentHealth >= maxHealth || matchEnded) return;
      const nextBp = { ...backpackRef.current, bandages: backpackRef.current.bandages - 1 };
      backpackRef.current = nextBp;
      setBackpack(nextBp);
      currentHealth = Math.min(maxHealth, currentHealth + 25);
      setHealth(currentHealth);
      sound.playHeal();
    };

    useArmorTriggerRef.current = () => {
      if (backpackRef.current.armorPlates <= 0 || currentArmor >= maxArmor || matchEnded) return;
      const nextBp = { ...backpackRef.current, armorPlates: backpackRef.current.armorPlates - 1 };
      backpackRef.current = nextBp;
      setBackpack(nextBp);
      currentArmor = Math.min(maxArmor, currentArmor + 50);
      setArmor(currentArmor);
      sound.playPickup();
    };

    const tryPickupNearbyLoot = () => {
      if (phaseRef.current !== 'active') return;
      let bestIdx = -1;
      let bestDist = lootRange;
      for (let i = 0; i < lootItems.length; i++) {
        if (lootItems[i].pickedUp) continue;
        const dx = playerRig.group.position.x - lootItems[i].position[0];
        const dz = playerRig.group.position.z - lootItems[i].position[2];
        const d = Math.sqrt(dx * dx + dz * dz);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      if (bestIdx === -1) return;

      const item = lootItems[bestIdx];
      item.pickedUp = true;
      lootGroups[bestIdx].visible = false;
      sound.playPickup();

      const usedCap =
        backpackRef.current.medkits * 2 +
        backpackRef.current.bandages +
        backpackRef.current.armorPlates * 2;

      if (item.type === 'medkit') {
        if (usedCap + 2 <= backpackRef.current.maxCapacity) {
          const nextBp = { ...backpackRef.current, medkits: backpackRef.current.medkits + 1 };
          backpackRef.current = nextBp;
          setBackpack(nextBp);
        } else {
          currentHealth = Math.min(maxHealth, currentHealth + 50);
          setHealth(currentHealth);
        }
      } else if (item.type === 'bandage') {
        const nextBp = {
          ...backpackRef.current,
          bandages: Math.min(10, backpackRef.current.bandages + item.amount),
        };
        backpackRef.current = nextBp;
        setBackpack(nextBp);
      } else if (item.type === 'armor') {
        if (currentArmor < maxArmor) {
          currentArmor = Math.min(maxArmor, currentArmor + 50);
          setArmor(currentArmor);
        } else {
          const nextBp = {
            ...backpackRef.current,
            armorPlates: backpackRef.current.armorPlates + 1,
          };
          backpackRef.current = nextBp;
          setBackpack(nextBp);
        }
      } else if (item.type === 'ammo') {
        const idx = activeSlotRef.current === 2 ? 0 : activeSlotRef.current;
        const nextReserve: [number, number, number] = [...slotReserveRef.current] as [
          number,
          number,
          number
        ];
        nextReserve[idx] += item.amount;
        slotReserveRef.current = nextReserve;
        setSlotReserve(nextReserve);
      } else if (item.type === 'crate') {
        const nextBp = {
          ...backpackRef.current,
          medkits: backpackRef.current.medkits + 1,
          armorPlates: backpackRef.current.armorPlates + 1,
        };
        backpackRef.current = nextBp;
        setBackpack(nextBp);
        const idx = activeSlotRef.current === 2 ? 0 : activeSlotRef.current;
        const nextReserve: [number, number, number] = [...slotReserveRef.current] as [
          number,
          number,
          number
        ];
        nextReserve[idx] += 40;
        slotReserveRef.current = nextReserve;
        setSlotReserve(nextReserve);
      } else if (item.type === 'weapon' && item.weaponData) {
        const targetSlot: 0 | 1 | 2 =
          item.weaponData.category === 'melee'
            ? 2
            : activeSlotRef.current === 2
            ? 0
            : activeSlotRef.current;

        const nextSlots: [WeaponDef, WeaponDef, WeaponDef] = [...slotsRef.current] as [
          WeaponDef,
          WeaponDef,
          WeaponDef
        ];
        nextSlots[targetSlot] = item.weaponData;
        slotsRef.current = nextSlots;
        setSlots(nextSlots);

        const nextAmmo: [number, number, number] = [...slotAmmoRef.current] as [
          number,
          number,
          number
        ];
        const nextReserve: [number, number, number] = [...slotReserveRef.current] as [
          number,
          number,
          number
        ];
        nextAmmo[targetSlot] = item.weaponData.magSize;
        nextReserve[targetSlot] = item.weaponData.reserveAmmo;
        slotAmmoRef.current = nextAmmo;
        slotReserveRef.current = nextReserve;
        setSlotAmmo(nextAmmo);
        setSlotReserve(nextReserve);

        activeSlotRef.current = targetSlot;
        setActiveSlot(targetSlot);
        swapInHandWeapon(item.weaponData.id);
      }
    };
    pickupTriggerRef.current = tryPickupNearbyLoot;

    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed[e.code] = true;
      if (e.code === 'Tab') {
        e.preventDefault();
        setBackpackOpen((prev) => {
          const next = !prev;
          if (next && document.pointerLockElement === renderer.domElement) {
            document.exitPointerLock?.();
          }
          return next;
        });
        return;
      }
      if (e.code === 'Escape' && backpackOpenRef.current) {
        setBackpackOpen(false);
        return;
      }
      if (phaseRef.current === 'aircraft' && (e.code === 'Space' || e.code === 'KeyF')) {
        e.preventDefault();
        jumpAircraftTriggerRef.current?.();
        return;
      }
      if (phaseRef.current === 'freefall' && e.code === 'Space') {
        e.preventDefault();
        deployChuteTriggerRef.current?.();
        return;
      }
      if (e.code === 'Digit1') switchWeaponTriggerRef.current?.(0);
      if (e.code === 'Digit2') switchWeaponTriggerRef.current?.(1);
      if (e.code === 'Digit3') switchWeaponTriggerRef.current?.(2);
      if (e.code === 'KeyR') reloadTriggerRef.current?.();
      if (e.code === 'KeyC') setIsCrouching((c) => !c);
      if (e.code === 'Space') jumpBuffered = true;
      if (e.code === 'KeyE') tryPickupNearbyLoot();
      if (e.code === 'KeyH') useMedkitTriggerRef.current?.();
      if (e.code === 'KeyG') useArmorTriggerRef.current?.();
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed[e.code] = false;
    };
    const handleBlur = () => {
      Object.keys(keysPressed).forEach((k) => (keysPressed[k] = false));
      isMouseFiring = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    const handleMouseMove = (e: MouseEvent) => {
      if (backpackOpenRef.current) return;
      if (document.pointerLockElement === renderer.domElement || e.buttons === 1) {
        const sens = (isAimingRef.current ? 0.0022 : 0.004) * settings.sensitivity;
        cameraAngle -= e.movementX * sens;
        cameraPitch = Math.max(-0.45, Math.min(0.68, cameraPitch + e.movementY * sens));
      }
    };
    window.addEventListener('mousemove', handleMouseMove);

    const fireCurrentWeapon = () => {
      if (phaseRef.current !== 'active' || backpackOpenRef.current || matchEnded) return;
      const nowMs = performance.now();
      const idx = activeSlotRef.current;
      const weapon = slotsRef.current[idx];
      if (isReloadingRef.current) return;
      if (nowMs - lastShotTimestamp < 1000 / weapon.fireRate) return;

      if (weapon.category !== 'melee') {
        if (slotAmmoRef.current[idx] <= 0) {
          reloadTriggerRef.current?.();
          return;
        }
        const nextAmmo: [number, number, number] = [...slotAmmoRef.current] as [
          number,
          number,
          number
        ];
        nextAmmo[idx] -= 1;
        slotAmmoRef.current = nextAmmo;
        setSlotAmmo(nextAmmo);
      }

      lastShotTimestamp = nowMs;
      controller.triggerShoot();
      sound.playGunshot(weapon.category);
      recoilOffset = Math.min(0.15, recoilOffset + weapon.recoil * 0.08);

      currentWeaponModel.muzzlePoint.getWorldPosition(_muzzleWorld);
      if (!currentWeaponModel.isMelee) {
        flashMesh.position.copy(_muzzleWorld);
        flashMesh.visible = true;
        window.setTimeout(() => {
          flashMesh.visible = false;
        }, 45);
      }

      const pellets = weapon.category === 'shotgun' ? 5 : 1;
      const spreadFactor =
        weapon.category === 'shotgun' ? 0.055 : isAimingRef.current ? 0.004 : 0.015;

      let landedAnyHit = false;
      for (let p = 0; p < pellets; p++) {
        camera.getWorldDirection(_camDir);
        _spreadDir.copy(_camDir);
        if (pellets > 1 || !isAimingRef.current) {
          _spreadDir.x += (Math.random() - 0.5) * spreadFactor;
          _spreadDir.y += (Math.random() - 0.5) * spreadFactor;
          _spreadDir.z += (Math.random() - 0.5) * spreadFactor;
          _spreadDir.normalize();
        }

        let hitBotIdx = -1;
        let isHeadshot = false;

        if (weapon.category === 'melee') {
          // Third-person melee slash measured from the player's position forward
          const pPos = playerRig.group.position;
          const forwardX = -Math.sin(cameraAngle);
          const forwardZ = -Math.cos(cameraAngle);
          let bestMeleeDist = weapon.range + 1.5;

          for (let bIdx = 0; bIdx < bots.length; bIdx++) {
            if (!bots[bIdx].isAlive) continue;
            const dx = bots[bIdx].x - pPos.x;
            const dz = bots[bIdx].z - pPos.z;
            const distXZ = Math.sqrt(dx * dx + dz * dz);
            const dy = Math.abs(bots[bIdx].y - pPos.y);
            if (distXZ <= bestMeleeDist && dy < 4.5) {
              const dot = (dx * forwardX + dz * forwardZ) / (distXZ || 1);
              if (distXZ < 2.5 || dot > 0.25) {
                bestMeleeDist = distXZ;
                hitBotIdx = bIdx;
                _targetWorld.set(bots[bIdx].x, bots[bIdx].y + 2.2, bots[bIdx].z);
              }
            }
          }
        } else {
          const camOffsetToPlayer = camera.position.distanceTo(playerRig.group.position);
          _raycaster.set(camera.position, _spreadDir);
          _raycaster.far = weapon.range + camOffsetToPlayer;

          _targetWorld.copy(camera.position).addScaledVector(_spreadDir, Math.min(180, weapon.range + camOffsetToPlayer));

          let minHitDist = weapon.range + camOffsetToPlayer;

          for (let bIdx = 0; bIdx < botRigs.length; bIdx++) {
            if (!bots[bIdx].isAlive) continue;
            const intersects = _raycaster.intersectObject(botRigs[bIdx].group, true);
            if (intersects.length > 0 && intersects[0].distance < minHitDist) {
              minHitDist = intersects[0].distance;
              hitBotIdx = bIdx;
              _targetWorld.copy(intersects[0].point);
              isHeadshot = intersects[0].point.y - bots[bIdx].y > 3.25;
            }
          }

          if (!currentWeaponModel.isMelee) {
            spawnTracer(_muzzleWorld, _targetWorld);
          }
        }

        if (hitBotIdx !== -1) {
          landedAnyHit = true;
          spawnImpactSpark(_targetWorld, true);
          const perPelletDmg = weapon.category === 'shotgun' ? Math.round(weapon.damage / 3.5) : weapon.damage;
          const rawDmg = Math.round(perPelletDmg * (isHeadshot ? 1.65 : 1));
          const bot = bots[hitBotIdx];

          if (bot.armor > 0) {
            const absorbed = Math.min(bot.armor, rawDmg * 0.45);
            bot.armor -= absorbed;
            bot.health -= rawDmg - absorbed;
          } else {
            bot.health -= rawDmg;
          }
          botRigs[hitBotIdx].hitTimer = 0.2;

          if (bot.health <= 0 && bot.isAlive) {
            bot.isAlive = false;
            currentKills += 1;
            currentAlive = Math.max(1, currentAlive - 1);
            setKillCount(currentKills);
            setAliveCount(currentAlive);

            // Spawn Loot Death Crate at bot's elimination spot
            const dropCrate: LootItem = {
              id: `loot_death_${bot.id}_${Date.now()}`,
              type: 'crate',
              rarity: 'legendary',
              amount: 1,
              position: [bot.x, bot.y, bot.z],
              pickedUp: false,
            };
            lootItems.push(dropCrate);
            createLootVisual(dropCrate);
          }
        } else {
          // Terrain / building spark
          const envHits = _raycaster.intersectObjects(collidableMeshes, false);
          if (envHits.length > 0 && envHits[0].distance < weapon.range) {
            spawnImpactSpark(envHits[0].point, false);
          }
        }
      }

      if (landedAnyHit) {
        sound.playHit();
        setHitMarker(true);
        window.setTimeout(() => setHitMarker(false), 140);
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.target !== renderer.domElement || backpackOpenRef.current) return;
      if (e.button === 0) {
        isMouseFiring = true;
        fireCurrentWeapon();
      } else if (e.button === 2) {
        setIsAiming((prev) => !prev);
      }
    };
    const handleMouseUp = (e: MouseEvent) => {
      if (e.button === 0) isMouseFiring = false;
    };
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    renderer.domElement.addEventListener('contextmenu', handleContextMenu);

    const handleCanvasClick = () => {
      if (!backpackOpenRef.current && phaseRef.current === 'active') {
        renderer.domElement.requestPointerLock?.();
      }
    };
    renderer.domElement.addEventListener('click', handleCanvasClick);

    // --- MATCH & SAFE ZONE TIMER ---
    const clock = new THREE.Clock();
    let frameId = 0;
    let matchSeconds = 0;
    let frameCount = 0;
    let lastFpsUpdate = performance.now();

    const timerInterval = window.setInterval(() => {
      if (matchEnded) return;
      matchSeconds += 1;
      setMatchTime(matchSeconds);

      if (gameMode !== 'training' && phaseRef.current === 'active') {
        stageTimer -= 1;
        if (stageTimer <= 0) {
          if (!isZoneClosing) {
            isZoneClosing = true;
            setZoneShrinking(true);
            stageTimer = 20;
            sound.playZoneWarning();
          } else {
            isZoneClosing = false;
            setZoneShrinking(false);
            if (stageIdx < zoneStages.length - 1) {
              stageIdx += 1;
              setZoneStage(stageIdx + 1);
            }
            stageTimer = zoneStages[stageIdx].holdSec;
          }
        }
        setZoneCountdown(Math.max(0, stageTimer));
      }
    }, 1000);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const drawMinimap = () => {
      const cvs = minimapCanvasRef.current;
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;

      const size = cvs.width;
      const half = size / 2;
      const scale = size / 1000;

      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = '#0b1322';
      ctx.fillRect(0, 0, size, size);

      // Draw aircraft flight path during aircraft phase
      if (phaseRef.current === 'aircraft') {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(half + planeStart.x * scale, half + planeStart.z * scale);
        ctx.lineTo(half + planeEnd.x * scale, half + planeEnd.z * scale);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw landmarks
      ctx.fillStyle = 'rgba(148, 163, 184, 0.32)';
      landmarks.forEach((lm) => {
        ctx.fillRect(half + lm.x * scale - 2.5, half + lm.z * scale - 2.5, 5, 5);
      });

      // Draw next safe zone target (dashed white)
      if (gameMode !== 'training') {
        const nextR = zoneStages[stageIdx].targetRadius;
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(half + zoneCenterX * scale, half + zoneCenterZ * scale, nextR * scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Current blue safe zone ring
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(half + currentZoneX * scale, half + currentZoneZ * scale, currentRadius * scale, 0, Math.PI * 2);
      ctx.stroke();

      // Loot blips
      ctx.fillStyle = '#06b6d4';
      for (let i = 0; i < lootItems.length; i++) {
        if (lootItems[i].pickedUp || (lootItems[i].type !== 'weapon' && lootItems[i].type !== 'crate')) continue;
        const lx = half + lootItems[i].position[0] * scale;
        const lz = half + lootItems[i].position[2] * scale;
        ctx.fillRect(lx - 1.2, lz - 1.2, 2.4, 2.4);
      }

      // Active bot indicators
      ctx.fillStyle = '#ef4444';
      for (let i = 0; i < bots.length; i++) {
        if (!bots[i].isAlive) continue;
        const bx = half + bots[i].x * scale;
        const bz = half + bots[i].z * scale;
        ctx.beginPath();
        ctx.arc(bx, bz, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player triangle
      const px = half + playerRig.group.position.x * scale;
      const pz = half + playerRig.group.position.z * scale;
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(-cameraAngle);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(4, 4);
      ctx.lineTo(-4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const finishMatch = (won: boolean) => {
      if (matchEnded) return;
      matchEnded = true;
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      if (won) sound.playVictory();
      else sound.playDefeat();
      window.setTimeout(() => {
        if (unmounted) return;
        const coinsEarned = updateStats(currentKills, won, matchSeconds);
        setMatchResult({
          won,
          kills: currentKills,
          time: matchSeconds,
          placement: won ? 1 : currentAlive,
          xpEarned: (won ? 2000 : 300) + currentKills * 200,
          coinsEarned,
        });
        setScreen('result');
      }, 650);
    };

    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      frameCount += 1;
      const now = performance.now();
      if (now - lastFpsUpdate >= 1000) {
        const fps = Math.round((frameCount * 1000) / (now - lastFpsUpdate));
        setCurrentFPS(fps);
        setAvgFPS((f) => Math.round((f + fps) / 2));
        frameCount = 0;
        lastFpsUpdate = now;
      }

      // Compass heading (0 = North = -Z)
      const deg = (((-cameraAngle * 180) / Math.PI) % 360 + 360) % 360;
      setCompassHeading(Math.round(deg));

      recoilOffset = THREE.MathUtils.damp(recoilOffset, 0, 12, dt);

      let fwd = 0;
      let strafe = 0;
      if (keysPressed['KeyW'] || keysPressed['ArrowUp']) fwd += 1;
      if (keysPressed['KeyS'] || keysPressed['ArrowDown']) fwd -= 1;
      if (keysPressed['KeyA'] || keysPressed['ArrowLeft']) strafe -= 1;
      if (keysPressed['KeyD'] || keysPressed['ArrowRight']) strafe += 1;
      fwd += mobileInputRef.current.forward;
      strafe += mobileInputRef.current.strafe;

      const sprintHeld = Boolean(
        keysPressed['ShiftLeft'] ||
          keysPressed['ShiftRight'] ||
          mobileInputRef.current.sprint ||
          sprintToggleRef.current
      );

      // --- PHASE LOGIC ---
      if (phaseRef.current === 'aircraft') {
        planeProgress += dt * 0.052;
        dropship.group.position.lerpVectors(planeStart, planeEnd, Math.min(1, planeProgress));
        dropship.propellers.forEach((p) => (p.rotation.z += dt * 28));
        playerRig.group.position.copy(dropship.group.position);

        planeAudioTimer += dt;
        if (planeAudioTimer > 0.35) {
          planeAudioTimer = 0;
          sound.playAircraftPulse();
        }

        // Orbit camera behind flying plane
        const camBack = 38;
        camera.position.set(
          dropship.group.position.x + Math.sin(cameraAngle) * camBack,
          dropship.group.position.y + 15 + Math.sin(cameraPitch) * 14,
          dropship.group.position.z + Math.cos(cameraAngle) * camBack
        );
        camera.lookAt(
          dropship.group.position.x,
          dropship.group.position.y - 6,
          dropship.group.position.z
        );

        setAltitude(Math.round(dropship.group.position.y));
        if (planeProgress >= 0.94) {
          jumpAircraftTriggerRef.current?.();
        }
      } else if (phaseRef.current === 'freefall' || phaseRef.current === 'parachute') {
        const isChute = phaseRef.current === 'parachute';
        const glideSpeed = isChute ? 26 : 30;
        const sinA = Math.sin(cameraAngle);
        const cosA = Math.cos(cameraAngle);

        playerRig.group.position.x = Math.max(
          -440,
          Math.min(440, playerRig.group.position.x + (-sinA * fwd + cosA * strafe) * glideSpeed * dt)
        );
        playerRig.group.position.z = Math.max(
          -440,
          Math.min(440, playerRig.group.position.z + (-cosA * fwd - sinA * strafe) * glideSpeed * dt)
        );

        freefallVelY = isChute ? -15 : -34;
        playerRig.group.position.y += freefallVelY * dt;
        playerRig.group.rotation.y = cameraAngle;

        const floorY = groundHeightAt(playerRig.group.position.x, playerRig.group.position.z);
        const alt = Math.max(0, playerRig.group.position.y - floorY);
        setAltitude(Math.round(alt));

        if (!isChute && alt <= 58) {
          deployChuteTriggerRef.current?.();
        }

        if (playerRig.group.position.y <= floorY + 0.1) {
          playerRig.group.position.y = floorY;
          detachParachute();
          phaseRef.current = 'active';
          setPhase('active');
          controller.velocityY = 0;
          controller.isGrounded = true;
          controller.wasGrounded = true;
          jumpBuffered = false;
          playerRig.landingTimer = 0.22;
          landingGuardTimer = 0.5;
          sound.playFootstep();
        }

        const camDist = isChute ? 12 : 10;
        camera.position.set(
          playerRig.group.position.x + Math.sin(cameraAngle) * camDist,
          playerRig.group.position.y + (isChute ? 6.5 : 5),
          playerRig.group.position.z + Math.cos(cameraAngle) * camDist
        );
        camera.lookAt(
          playerRig.group.position.x,
          playerRig.group.position.y + 2.5,
          playerRig.group.position.z
        );

        CharacterRenderer.updateAnimation(
          playerRig,
          'fall',
          dt,
          elapsed,
          false,
          camera.position
        );
      } else {
        // ACTIVE GROUND GAMEPLAY
        if (dropship.group.visible) {
          planeProgress += dt * 0.04;
          if (planeProgress < 1.15) {
            dropship.group.position.lerpVectors(planeStart, planeEnd, planeProgress);
            dropship.propellers.forEach((p) => (p.rotation.z += dt * 28));
          } else {
            dropship.group.visible = false;
          }
        }

        if (!matchEnded && (isMouseFiring || mobileInputRef.current.fire)) {
          fireCurrentWeapon();
        }

        const activeWeapon = slotsRef.current[activeSlotRef.current];
        const targetFov = isAimingRef.current
          ? activeWeapon.category === 'sniper'
            ? 32
            : 54
          : settings.fov || 75;
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 12, dt);
        camera.updateProjectionMatrix();

        controller.update(
          dt,
          elapsed,
          {
            forward: fwd,
            strafe,
            sprint: sprintHeld,
            jumpPressed: jumpBuffered || mobileInputRef.current.jump,
            isCrouching: isCrouchingRef.current,
            isAiming: isAimingRef.current,
            cameraYaw: cameraAngle,
            cameraPitch,
          },
          groundHeightAt,
          buildingColliders,
          camera,
          recoilOffset,
          currentHealth <= 0,
          collidableMeshes
        );
        jumpBuffered = false;

        setStaminaPct(Math.round((controller.stamina / controller.maxStamina) * 100));

        if (controller.isGrounded && (controller.animState === 'walk' || controller.animState === 'run')) {
          stepAudioTimer += dt;
          if (stepAudioTimer > (controller.animState === 'run' ? 0.28 : 0.42)) {
            stepAudioTimer = 0;
            sound.playFootstep();
          }
        }

        if (landingGuardTimer > 0) landingGuardTimer -= dt;
      }

      // --- SAFE ZONE SHRINKING & DAMAGE ---
      if (gameMode !== 'training' && isZoneClosing && phaseRef.current === 'active') {
        const targetR = zoneStages[stageIdx].targetRadius;
        if (currentRadius > targetR) {
          currentRadius = Math.max(targetR, currentRadius - 5.2 * dt);
          currentZoneX = THREE.MathUtils.damp(currentZoneX, zoneCenterX, 0.35, dt);
          currentZoneZ = THREE.MathUtils.damp(currentZoneZ, zoneCenterZ, 0.35, dt);
          setSafeZoneRadius(currentRadius);
          const s = currentRadius / initialZoneRadius;
          safeZoneMesh.scale.set(s, 1, s);
          safeZoneMesh.position.set(currentZoneX, 35, currentZoneZ);
        }
      }

      const dxZone = playerRig.group.position.x - currentZoneX;
      const dzZone = playerRig.group.position.z - currentZoneZ;
      const distZoneCenter = Math.sqrt(dxZone * dxZone + dzZone * dzZone);
      const isOut =
        gameMode !== 'training' && phaseRef.current === 'active' && distZoneCenter > currentRadius;
      setOutsideZone(isOut);

      if (isOut && !matchEnded) {
        const dps = zoneStages[stageIdx].dps;
        currentHealth = Math.max(0, currentHealth - dps * dt);
        setHealth(currentHealth);
        if (currentHealth <= 0) {
          finishMatch(false);
        }
      }

      // --- UPDATE POOLED TRACERS & SPARKS ---
      for (let t = 0; t < tracerPool.length; t++) {
        if (!tracerPool[t].active) continue;
        tracerPool[t].life -= dt;
        if (tracerPool[t].life <= 0) {
          tracerPool[t].active = false;
          tracerPool[t].mesh.visible = false;
        }
      }
      for (let s = 0; s < sparkPool.length; s++) {
        if (!sparkPool[s].active) continue;
        sparkPool[s].life -= dt;
        if (sparkPool[s].life <= 0) {
          sparkPool[s].active = false;
          sparkPool[s].mesh.visible = false;
        }
      }

      // --- LOOT SPIN & NEARBY PROMPT ---
      let promptText: string | null = null;
      let nearestLootDist = lootRange;
      for (let i = 0; i < lootItems.length; i++) {
        if (lootItems[i].pickedUp) continue;
        if (lootGroups[i].children[1]) {
          lootGroups[i].children[1].rotation.y += dt * 1.8;
        }
        if (phaseRef.current !== 'active') continue;
        const dx = playerRig.group.position.x - lootItems[i].position[0];
        const dz = playerRig.group.position.z - lootItems[i].position[2];
        const d = Math.sqrt(dx * dx + dz * dz);
        if (d < nearestLootDist) {
          nearestLootDist = d;
          promptText =
            lootItems[i].type === 'weapon' && lootItems[i].weaponData
              ? `[E] ${lootItems[i].weaponData!.name}`
              : lootItems[i].type === 'medkit'
              ? '[E] Medkit'
              : lootItems[i].type === 'bandage'
              ? '[E] Bandage'
              : lootItems[i].type === 'crate'
              ? '[E] Crate'
              : lootItems[i].type === 'ammo'
              ? '[E] Ammo'
              : '[E] Armor';
        }
      }
      setNearbyPrompt(promptText);

      // --- SMARTER AI BOTS (Zone Retreat, Combat Strafe, Loot/Patrol) ---
      bots.forEach((bot, idx) => {
        const bRig = botRigs[idx];
        if (!bot.isAlive) {
          CharacterRenderer.updateAnimation(bRig, 'death', dt, elapsed, false, camera.position);
          return;
        }

        const dxZ = bot.x - currentZoneX;
        const dzZ = bot.z - currentZoneZ;
        const distZ = Math.sqrt(dxZ * dxZ + dzZ * dzZ);

        const dx = playerRig.group.position.x - bot.x;
        const dz = playerRig.group.position.z - bot.z;
        const distToPlayer = Math.sqrt(dx * dx + dz * dz);
        let botMoving = false;

        if (gameMode !== 'training' && distZ > currentRadius * 0.92) {
          // Move inward toward safe zone center
          bot.state = 'zone';
          bot.x += (-dxZ / (distZ || 1)) * (botAggression.speed + 1.5) * dt;
          bot.z += (-dzZ / (distZ || 1)) * (botAggression.speed + 1.5) * dt;
          bot.rotation = Math.atan2(dxZ, dzZ);
          botMoving = true;
        } else if (gameMode !== 'training' && phaseRef.current === 'active' && distToPlayer < 165) {
          bot.state = distToPlayer < 68 ? 'attack' : 'chase';
          if (distToPlayer > 22) {
            bot.x += (dx / distToPlayer) * botAggression.speed * dt;
            bot.z += (dz / distToPlayer) * botAggression.speed * dt;
            botMoving = true;
          } else {
            // Tactical combat strafe
            const perpX = -dz / (distToPlayer || 1);
            const perpZ = dx / (distToPlayer || 1);
            bot.x += perpX * bot.strafeDir * (botAggression.speed * 0.65) * dt;
            bot.z += perpZ * bot.strafeDir * (botAggression.speed * 0.65) * dt;
            botMoving = true;
          }
          bot.rotation = Math.atan2(-dx, -dz);

          if (
            distToPlayer < 72 &&
            elapsed - bot.lastShotTime > botAggression.shotCooldown &&
            !matchEnded
          ) {
            bot.lastShotTime = elapsed;
            if (Math.random() < 0.35) bot.strafeDir *= -1;
            bRig.shootTimer = 0.14;
            sound.playGunshot('assault');

            const botMuzzle = new THREE.Vector3(bot.x, bot.y + 2.5, bot.z);
            const playerTarget = new THREE.Vector3(
              playerRig.group.position.x + (Math.random() - 0.5) * 2.5,
              playerRig.group.position.y + 2.4,
              playerRig.group.position.z + (Math.random() - 0.5) * 2.5
            );
            spawnTracer(botMuzzle, playerTarget);

            // Accuracy scales with distance & bot difficulty
            const hitChance =
              botDifficulty === 'hard' ? 0.68 : botDifficulty === 'easy' ? 0.32 : 0.5;
            if (Math.random() < hitChance && distToPlayer < 65) {
              const rawDmg = botAggression.dmg;
              if (currentArmor > 0) {
                const absorbed = Math.min(currentArmor, rawDmg * 0.6);
                currentArmor -= absorbed;
                currentHealth = Math.max(0, currentHealth - (rawDmg - absorbed));
                setArmor(currentArmor);
              } else {
                currentHealth = Math.max(0, currentHealth - rawDmg);
              }
              setHealth(currentHealth);
              controller.triggerHit();
              setDamageFlash(true);
              window.setTimeout(() => setDamageFlash(false), 180);

              if (currentHealth <= 0) {
                finishMatch(false);
              }
            }
          }
        } else {
          bot.state = 'patrol';
          const tdx = bot.targetX - bot.x;
          const tdz = bot.targetZ - bot.z;
          const td = Math.sqrt(tdx * tdx + tdz * tdz);
          if (td < 6) {
            bot.targetX = currentZoneX + (Math.random() - 0.5) * currentRadius * 1.1;
            bot.targetZ = currentZoneZ + (Math.random() - 0.5) * currentRadius * 1.1;
          } else {
            bot.x += (tdx / td) * 5.8 * dt;
            bot.z += (tdz / td) * 5.8 * dt;
            bot.rotation = Math.atan2(-tdx, -tdz);
            botMoving = true;
          }
        }

        bot.y = groundHeightAt(bot.x, bot.z);
        bRig.group.position.set(bot.x, bot.y, bot.z);
        bRig.group.rotation.y = bot.rotation;
        CharacterRenderer.updateAnimation(bRig, botMoving ? 'walk' : 'idle', dt, elapsed, false, camera.position);
      });

      if (gameMode !== 'training' && bots.every((b) => !b.isAlive)) {
        finishMatch(true);
      }

      drawMinimap();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth || window.innerWidth;
      const h = containerRef.current.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      unmounted = true;
      matchEnded = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      clearInterval(timerInterval);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('contextmenu', handleContextMenu);
      renderer.domElement.removeEventListener('click', handleCanvasClick);
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      detachParachute();
      dropship.dispose();
      arenaMap.dispose();
      envTex.dispose();
      zoneGeo.dispose();
      zoneMat.dispose();
      tracerGeo.dispose();
      tracerMat.dispose();
      sparkGeo.dispose();
      sparkPool.forEach((s) => s.mat.dispose());
      renderer.dispose();
      container.innerHTML = '';
    };
  }, []);

  const minutes = Math.floor(matchTime / 60);
  const seconds = matchTime % 60;
  const matchTimeFormatted = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  const isLowHealth = health > 0 && health <= 30;

  // Virtual Joystick Touch Handlers
  const handleJoyStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    joyOriginRef.current = { x: t.clientX, y: t.clientY };
  };
  const handleJoyMove = (e: React.TouchEvent) => {
    if (!joyOriginRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - joyOriginRef.current.x;
    const dy = t.clientY - joyOriginRef.current.y;
    const maxR = 38;
    const dist = Math.min(maxR, Math.sqrt(dx * dx + dy * dy));
    const ang = Math.atan2(dy, dx);
    const nx = Math.cos(ang) * dist;
    const ny = Math.sin(ang) * dist;
    setJoystickKnob({ x: nx, y: ny });
    mobileInputRef.current.strafe = nx / maxR;
    mobileInputRef.current.forward = -ny / maxR;
  };
  const handleJoyEnd = () => {
    joyOriginRef.current = null;
    setJoystickKnob({ x: 0, y: 0 });
    mobileInputRef.current.strafe = 0;
    mobileInputRef.current.forward = 0;
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-slate-950 select-none">
      {/* Isolated WebGL Canvas Mount */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full cursor-crosshair" />

      {/* Damage, Zone & Low-Health Vignette (no text messages) */}
      {damageFlash && <div className="absolute inset-0 bg-red-600/35 pointer-events-none z-20" />}
      {isLowHealth && (
        <div className="absolute inset-0 border-4 border-red-500/60 bg-red-900/15 pointer-events-none z-20 animate-pulse" />
      )}
      {outsideZone && (
        <div className="absolute inset-0 border-4 border-blue-500/50 pointer-events-none z-20" />
      )}

      {/* Battle Royale Tactical HUD */}
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 md:p-5 z-10">
        {/* Top Row: Counters + Compass + Minimap */}
        <div className="flex justify-between items-start gap-3">
          <div className="flex flex-wrap items-center gap-3 bg-slate-900/90 border border-cyan-500/30 px-4 py-2 rounded-xl pointer-events-auto tabular-nums">
            <div>
              <div className="text-[10px] text-cyan-400 font-mono uppercase">Alive</div>
              <div className="text-lg font-black text-white">{aliveCount}</div>
            </div>
            <div className="w-px h-6 bg-slate-700" />
            <div>
              <div className="text-[10px] text-amber-400 font-mono uppercase">Kills</div>
              <div className="text-lg font-black text-white">{killCount}</div>
            </div>
            <div className="w-px h-6 bg-slate-700" />
            <div>
              <div className="text-[10px] text-slate-400 font-mono uppercase">
                {zoneShrinking ? 'Zone' : `Z${zoneStage}`}
              </div>
              <div className={`text-sm font-mono font-bold ${zoneShrinking ? 'text-red-400' : 'text-blue-400'}`}>
                {zoneCountdown}s · {Math.round(safeZoneRadius)}m
              </div>
            </div>
            <div className="w-px h-6 bg-slate-700" />
            <div>
              <div className="text-[10px] text-slate-400 font-mono uppercase">Time</div>
              <div className="text-sm font-mono text-white">{matchTimeFormatted}</div>
            </div>
          </div>

          {/* Center Top Compass */}
          <div className="hidden md:flex items-center space-x-3 bg-slate-900/90 border border-slate-700/80 px-4 py-1.5 rounded-xl font-mono text-xs">
            <Compass className="w-4 h-4 text-cyan-400" />
            <div className="flex items-center space-x-3 text-slate-300">
              {COMPASS_POINTS.map((pt) => {
                const diff = Math.abs(((compassHeading - pt.deg + 540) % 360) - 180);
                if (diff > 65) return null;
                return (
                  <span
                    key={pt.label}
                    className={diff < 18 ? 'text-amber-400 font-black text-sm' : 'text-slate-400'}
                  >
                    {pt.label}
                  </span>
                );
              })}
              <span className="text-cyan-400 font-bold tabular-nums">{compassHeading}°</span>
            </div>
          </div>

          <div className="flex items-start space-x-2.5">
            {settings.showFPS && (
              <div className="hidden sm:flex items-center space-x-1.5 bg-slate-900/90 border border-cyan-500/30 px-2.5 py-1.5 rounded-xl font-mono text-xs text-cyan-400 tabular-nums">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                <span>
                  {currentFPS} FPS (Avg {avgFPS})
                </span>
              </div>
            )}

            <div className="bg-slate-900/90 border border-slate-700 p-1 rounded-xl shadow-lg">
              <canvas ref={minimapCanvasRef} width={116} height={116} className="rounded-lg block" />
            </div>

            <div className="flex flex-col space-y-1.5 pointer-events-auto">
              <button
                onClick={() => {
                  const next = !muted;
                  setMuted(next);
                  sound.setVolumes(next ? 0 : settings.masterVolume, settings.sfxVolume, settings.musicVolume);
                }}
                className="p-2 bg-slate-900/90 border border-slate-700 rounded-xl text-slate-300 hover:text-white transition"
                title="Toggle Audio"
              >
                {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
              </button>
              <button
                onClick={() => {
                  sound.playClick();
                  setBackpackOpen((b) => !b);
                }}
                className="p-2 bg-slate-900/90 border border-cyan-500/40 rounded-xl text-cyan-300 hover:text-white transition"
                title="Backpack [Tab]"
              >
                <Package className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  sound.playClick();
                  setScreen('menu');
                }}
                className="p-2 bg-slate-900/90 border border-slate-700 rounded-xl text-slate-300 hover:text-white transition"
                title="Menu"
              >
                <Menu className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Center: Minimal Drop / Parachute Action or Crosshair */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center">
          {phase === 'aircraft' && (
            <button
              onClick={() => jumpAircraftTriggerRef.current?.()}
              className="pointer-events-auto px-7 py-3 bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black uppercase tracking-widest rounded-xl shadow-lg shadow-amber-500/30 flex items-center space-x-2 transition"
            >
              <Plane className="w-5 h-5" />
              <span>DROP</span>
            </button>
          )}

          {(phase === 'freefall' || phase === 'parachute') && (
            <div className="pointer-events-auto flex flex-col items-center space-y-2">
              <div className="px-3 py-1 bg-slate-950/80 border border-cyan-400/40 rounded-lg text-xs font-mono text-cyan-300">
                {altitude}m
              </div>
              {phase === 'freefall' && (
                <button
                  onClick={() => deployChuteTriggerRef.current?.()}
                  className="px-5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black uppercase text-xs rounded-xl transition"
                >
                  PARACHUTE
                </button>
              )}
            </div>
          )}

          {phase === 'active' && (
            <>
              <Crosshair
                className={`w-7 h-7 transition-transform ${
                  hitMarker ? 'text-red-500 scale-125' : isAiming ? 'text-amber-300 scale-75' : 'text-cyan-400 opacity-85'
                }`}
              />
              {isReloading && (
                <div className="mt-3 p-1.5 bg-slate-900/90 border border-amber-500/40 rounded-full text-amber-300">
                  <RotateCw className="w-4 h-4 animate-spin" />
                </div>
              )}
              {nearbyPrompt && (
                <button
                  onClick={() => pickupTriggerRef.current?.()}
                  className="pointer-events-auto mt-5 bg-slate-900/95 border border-cyan-400/70 px-3 py-1 rounded-lg text-cyan-300 font-mono text-xs shadow-lg hover:bg-slate-800 transition"
                >
                  {nearbyPrompt}
                </button>
              )}
            </>
          )}
        </div>

        {/* Bottom Row: Character Vitals + Quick Heal + Mobile Touch Controls + 3 Weapon Slots */}
        <div className="flex flex-col md:flex-row justify-between items-stretch md:items-end gap-3">
          {/* Character Card & Quick Heal */}
          <div className="flex items-end space-x-2.5 pointer-events-auto">
            <div className="bg-slate-900/90 border border-slate-700 p-3 rounded-2xl flex items-center space-x-3.5 w-[290px]">
              <div
                className="w-14 h-14 rounded-xl overflow-hidden border border-cyan-500/40 shrink-0"
                style={{ backgroundColor: selectedCharacter.avatarColor }}
              >
                <img
                  src={selectedCharacter.referenceImage}
                  alt={selectedCharacter.name}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="flex-1 space-y-1.5 min-w-0">
                <div className="text-xs font-bold text-cyan-300 uppercase truncate">
                  {selectedCharacter.name}
                </div>
                <div>
                  <div className="flex justify-between text-[10px] font-mono mb-0.5 tabular-nums">
                    <span className="flex items-center text-red-400">
                      <Heart className="w-3 h-3 mr-1" /> HP
                    </span>
                    <span className="text-white">
                      {Math.round(health)}/{maxHealth}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-red-500 transition-all duration-150"
                      style={{ width: `${(health / maxHealth) * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[10px] font-mono mb-0.5 tabular-nums">
                    <span className="flex items-center text-cyan-400">
                      <Shield className="w-3 h-3 mr-1" /> ARMOR
                    </span>
                    <span className="text-white">
                      {Math.round(armor)}/{maxArmor}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-cyan-400 transition-all duration-150"
                      style={{ width: `${(armor / maxArmor) * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[10px] font-mono mb-0.5 tabular-nums">
                    <span className="flex items-center text-amber-400">
                      <Zap className="w-2.5 h-2.5 mr-1" /> STAMINA
                    </span>
                    <span className="text-slate-300">{staminaPct}%</span>
                  </div>
                  <div className="w-full h-1 bg-slate-950 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-400 transition-all duration-100"
                      style={{ width: `${staminaPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Consumable Buttons */}
            <div className="flex flex-col space-y-1.5">
              <button
                onClick={() => useMedkitTriggerRef.current?.()}
                disabled={backpack.medkits <= 0 || health >= maxHealth}
                className="px-2.5 py-2 bg-slate-900/90 hover:bg-slate-800 disabled:opacity-45 border border-emerald-500/40 rounded-xl text-[10px] font-mono text-emerald-300 flex items-center space-x-1 transition"
                title="Use Medkit [H]"
              >
                <Heart className="w-3.5 h-3.5" />
                <span>[H] x{backpack.medkits}</span>
              </button>
              <button
                onClick={() => useArmorTriggerRef.current?.()}
                disabled={backpack.armorPlates <= 0 || armor >= maxArmor}
                className="px-2.5 py-2 bg-slate-900/90 hover:bg-slate-800 disabled:opacity-45 border border-blue-500/40 rounded-xl text-[10px] font-mono text-blue-300 flex items-center space-x-1 transition"
                title="Equip Armor Plate [G]"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>[G] x{backpack.armorPlates}</span>
              </button>
            </div>
          </div>

          {/* Mobile Virtual Joystick & Action Buttons */}
          {settings.mobileControls && (
            <div className="flex items-center justify-between gap-3 pointer-events-auto">
              <div
                onTouchStart={handleJoyStart}
                onTouchMove={handleJoyMove}
                onTouchEnd={handleJoyEnd}
                className="w-24 h-24 rounded-full bg-slate-900/80 border-2 border-cyan-400/40 relative flex items-center justify-center touch-none"
              >
                <div
                  className="w-10 h-10 rounded-full bg-cyan-400/80 border border-white"
                  style={{ transform: `translate(${joystickKnob.x}px, ${joystickKnob.y}px)` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onTouchStart={() => (mobileInputRef.current.fire = true)}
                  onTouchEnd={() => (mobileInputRef.current.fire = false)}
                  className="px-4 py-3 bg-red-600/90 border border-red-400 rounded-xl text-xs font-black"
                >
                  FIRE
                </button>
                <button
                  onClick={() => setIsAiming((a) => !a)}
                  className={`px-3 py-3 border rounded-xl text-xs font-bold ${
                    isAiming ? 'bg-amber-500 text-slate-950 border-amber-300' : 'bg-slate-900/90 border-slate-700'
                  }`}
                >
                  AIM
                </button>
                <button
                  onTouchStart={() => (mobileInputRef.current.jump = true)}
                  onTouchEnd={() => (mobileInputRef.current.jump = false)}
                  className="px-3 py-3 bg-slate-900/90 border border-slate-700 rounded-xl text-xs font-bold"
                >
                  JUMP
                </button>
                <button
                  onClick={() => reloadTriggerRef.current?.()}
                  className="px-3 py-2.5 bg-slate-900/90 border border-slate-700 rounded-xl text-[11px] font-bold"
                >
                  RELOAD
                </button>
                <button
                  onClick={() => pickupTriggerRef.current?.()}
                  className="px-3 py-2.5 bg-cyan-600/90 border border-cyan-400 rounded-xl text-[11px] font-bold"
                >
                  LOOT
                </button>
                <button
                  onClick={() => {
                    sprintToggleRef.current = !sprintToggleRef.current;
                  }}
                  className="px-3 py-2.5 bg-slate-900/90 border border-slate-700 rounded-xl text-[11px] font-bold"
                >
                  SPRINT
                </button>
              </div>
            </div>
          )}

          {/* 3 Weapon Slots [1][2][3] */}
          <div className="flex items-end space-x-2 pointer-events-auto">
            {([0, 1, 2] as const).map((slotIdx) => {
              const w = slots[slotIdx];
              const isSelected = activeSlot === slotIdx;
              return (
                <button
                  key={slotIdx}
                  onClick={() => switchWeaponTriggerRef.current?.(slotIdx)}
                  className={`text-left rounded-2xl p-2.5 border transition flex items-center space-x-2.5 ${
                    isSelected
                      ? 'bg-slate-900/95 border-cyan-400 shadow-lg'
                      : 'bg-slate-900/80 border-slate-800 opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="w-12 h-9 rounded-lg bg-slate-950 border border-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                    {w.image ? (
                      <img src={w.image} alt={w.name} className="w-full h-full object-cover" />
                    ) : (
                      <Crosshair className="w-4 h-4 text-cyan-400" />
                    )}
                  </div>
                  <div>
                    <div className="text-[9px] font-mono text-cyan-400 uppercase">
                      [{slotIdx + 1}] {w.category}
                    </div>
                    <div className="text-xs font-bold text-white leading-tight max-w-[96px] truncate">
                      {w.name}
                    </div>
                    <div className="text-[11px] font-mono text-slate-300 tabular-nums mt-0.5">
                      {w.category === 'melee' ? 'MELEE' : `${slotAmmo[slotIdx]}/${slotReserve[slotIdx]}`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tactical Backpack & Inventory Modal [Tab] */}
      {backpackOpen && (
        <BackpackModal
          slots={slots}
          activeSlot={activeSlot}
          slotAmmo={slotAmmo}
          slotReserve={slotReserve}
          backpack={backpack}
          health={health}
          maxHealth={maxHealth}
          armor={armor}
          maxArmor={maxArmor}
          onClose={() => setBackpackOpen(false)}
          onSelectSlot={(slot) => switchWeaponTriggerRef.current?.(slot)}
          onSwapPrimarySecondary={() => {
            if (isReloadingRef.current) return;
            const nextSlots: [WeaponDef, WeaponDef, WeaponDef] = [slots[1], slots[0], slots[2]];
            const nextAmmo: [number, number, number] = [slotAmmo[1], slotAmmo[0], slotAmmo[2]];
            const nextRes: [number, number, number] = [
              slotReserve[1],
              slotReserve[0],
              slotReserve[2],
            ];
            slotsRef.current = nextSlots;
            slotAmmoRef.current = nextAmmo;
            slotReserveRef.current = nextRes;
            setSlots(nextSlots);
            setSlotAmmo(nextAmmo);
            setSlotReserve(nextRes);
            switchWeaponTriggerRef.current?.(activeSlot);
          }}
          onUseMedkit={() => useMedkitTriggerRef.current?.()}
          onUseBandage={() => useBandageTriggerRef.current?.()}
          onUseArmorPlate={() => useArmorTriggerRef.current?.()}
          onDropItem={(item) => {
            if (item === 'medkit' && backpack.medkits > 0) {
              const next = { ...backpack, medkits: backpack.medkits - 1 };
              backpackRef.current = next;
              setBackpack(next);
            } else if (item === 'bandage' && backpack.bandages > 0) {
              const next = { ...backpack, bandages: backpack.bandages - 1 };
              backpackRef.current = next;
              setBackpack(next);
            } else if (item === 'armorPlate' && backpack.armorPlates > 0) {
              const next = { ...backpack, armorPlates: backpack.armorPlates - 1 };
              backpackRef.current = next;
              setBackpack(next);
            }
          }}
        />
      )}
    </div>
  );
};

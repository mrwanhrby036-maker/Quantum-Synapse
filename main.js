// main.js
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { config, colorPalettes, pulseUniforms } from './config.js';
import { createStarfield } from './starfield.js';
import { createNetworkVisualization, updateTheme } from './visualization.js';

// Make scene accessible globally for visualization.js
window.scene = null;

const scene = new THREE.Scene();
window.scene = scene;
scene.fog = new THREE.FogExp2(0x000000, 0.002);

const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 8, 28);

const canvasElement = document.getElementById('neural-network-canvas');
const renderer = new THREE.WebGLRenderer({
    canvas: canvasElement,
    antialias: true,
    powerPreference: "high-performance"
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0x000000);
renderer.outputColorSpace = THREE.SRGBColorSpace;

// Create starfield
const starField = createStarfield();
scene.add(starField);

// OrbitControls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.rotateSpeed = 0.6;
controls.minDistance = 8;
controls.maxDistance = 80;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.2;
controls.enablePan = false;

// Post-processing
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    1.8, 0.6, 0.7
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Raycaster & Interaction
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const interactionPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const interactionPoint = new THREE.Vector3();
let lastPulseIndex = 0;

function triggerPulse(clientX, clientY) {
    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(pointer, camera);
    interactionPlane.normal.copy(camera.position).normalize();
    interactionPlane.constant = -interactionPlane.normal.dot(camera.position) + camera.position.length() * 0.5;

    if (raycaster.ray.intersectPlane(interactionPlane, interactionPoint)) {
        const time = clock.getElapsedTime();

        const nodesMesh = window.nodesMesh;
        const connectionsMesh = window.connectionsMesh;

        if (nodesMesh && connectionsMesh) {
            lastPulseIndex = (lastPulseIndex + 1) % 3;

            nodesMesh.material.uniforms.uPulsePositions.value[lastPulseIndex].copy(interactionPoint);
            nodesMesh.material.uniforms.uPulseTimes.value[lastPulseIndex] = time;

            connectionsMesh.material.uniforms.uPulsePositions.value[lastPulseIndex].copy(interactionPoint);
            connectionsMesh.material.uniforms.uPulseTimes.value[lastPulseIndex] = time;

            const palette = colorPalettes[config.activePaletteIndex];
            const randomColor = palette[Math.floor(Math.random() * palette.length)];

            nodesMesh.material.uniforms.uPulseColors.value[lastPulseIndex].copy(randomColor);
            connectionsMesh.material.uniforms.uPulseColors.value[lastPulseIndex].copy(randomColor);
        }
    }
}

// Event Listeners
canvasElement.addEventListener('click', (e) => {
    if (e.target.closest('.glass-panel, #control-buttons')) return;
    if (!config.paused) triggerPulse(e.clientX, e.clientY);
});

canvasElement.addEventListener('touchstart', (e) => {
    if (e.target.closest('.glass-panel, #control-buttons')) return;
    e.preventDefault();
    if (e.touches.length > 0 && !config.paused) {
        triggerPulse(e.touches[0].clientX, e.touches[0].clientY);
    }
}, { passive: false });

// Theme Buttons
const themeButtons = document.querySelectorAll('.theme-button');
themeButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.theme, 10);
        updateTheme(idx);
        themeButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    });
});

// Density Slider
const densitySlider = document.getElementById('density-slider');
const densityValue = document.getElementById('density-value');
let densityTimeout;

densitySlider.addEventListener('input', (e) => {
    e.stopPropagation();
    const val = parseInt(densitySlider.value, 10);
    config.densityFactor = val / 100;
    densityValue.textContent = `${val}%`;

    clearTimeout(densityTimeout);
    densityTimeout = setTimeout(() => {
        createNetworkVisualization(config.currentFormation, config.densityFactor);
    }, 400);
});

// Control Buttons
const changeFormationBtn = document.getElementById('change-formation-btn');
const pausePlayBtn = document.getElementById('pause-play-btn');
const resetCameraBtn = document.getElementById('reset-camera-btn');

changeFormationBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    config.currentFormation = (config.currentFormation + 1) % config.numFormations;
    createNetworkVisualization(config.currentFormation, config.densityFactor);
    controls.autoRotate = false;
    setTimeout(() => { controls.autoRotate = true; }, 2500);
});

pausePlayBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    config.paused = !config.paused;
    pausePlayBtn.querySelector('span').textContent = config.paused ? 'Play' : 'Freeze';
    controls.autoRotate = !config.paused;
});

resetCameraBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    controls.reset();
    controls.autoRotate = false;
    setTimeout(() => { controls.autoRotate = true; }, 2000);
});

// Clock & Animation
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    if (!config.paused) {
        const nodesMesh = window.nodesMesh;
        const connectionsMesh = window.connectionsMesh;

        if (nodesMesh) {
            nodesMesh.material.uniforms.uTime.value = t;
            nodesMesh.rotation.y = Math.sin(t * 0.04) * 0.05;
        }
        if (connectionsMesh) {
            connectionsMesh.material.uniforms.uTime.value = t;
            connectionsMesh.rotation.y = Math.sin(t * 0.04) * 0.05;
        }
    }

    starField.rotation.y += 0.0002;
    starField.material.uniforms.uTime.value = t;

    controls.update();
    composer.render();
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    bloomPass.resolution.set(window.innerWidth, window.innerHeight);
}

window.addEventListener('resize', onWindowResize);

// Initialize
function init() {
    createNetworkVisualization(config.currentFormation, config.densityFactor);

    // Set initial active theme button
    document.querySelectorAll('.theme-button').forEach(b => b.classList.remove('active'));
    document.querySelector(`.theme-button[data-theme="${config.activePaletteIndex}"]`).classList.add('active');

    animate();
}

// Start everything
init();
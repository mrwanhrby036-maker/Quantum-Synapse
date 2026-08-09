// config.js
import * as THREE from 'three';

export const config = {
    paused: false,
    activePaletteIndex: 0,
    currentFormation: 0,
    numFormations: 3,
    densityFactor: 1
};

export const colorPalettes = [
    [
        new THREE.Color(0x667eea),
        new THREE.Color(0x764ba2),
        new THREE.Color(0xf093fb),
        new THREE.Color(0x9d50bb),
        new THREE.Color(0x6e48aa)
    ],
    [
        new THREE.Color(0xf857a6),
        new THREE.Color(0xff5858),
        new THREE.Color(0xfeca57),
        new THREE.Color(0xff6348),
        new THREE.Color(0xff9068)
    ],
    [
        new THREE.Color(0x4facfe),
        new THREE.Color(0x00f2fe),
        new THREE.Color(0x43e97b),
        new THREE.Color(0x38f9d7),
        new THREE.Color(0x4484ce)
    ]
];

export const pulseUniforms = {
    uTime: { value: 0.0 },
    uPulsePositions: { value: [
        new THREE.Vector3(1e3, 1e3, 1e3),
        new THREE.Vector3(1e3, 1e3, 1e3),
        new THREE.Vector3(1e3, 1e3, 1e3)
    ]},
    uPulseTimes: { value: [-1e3, -1e3, -1e3] },
    uPulseColors: { value: [
        new THREE.Color(1, 1, 1),
        new THREE.Color(1, 1, 1),
        new THREE.Color(1, 1, 1)
    ]},
    uPulseSpeed: { value: 18.0 },
    uBaseNodeSize: { value: 0.6 }
};
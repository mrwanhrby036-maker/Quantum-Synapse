// neuralNetwork.js
import * as THREE from 'three';

export class Node {
    constructor(position, level = 0, type = 0) {
        this.position = position;
        this.connections = [];
        this.level = level;
        this.type = type;
        this.size = type === 0 ? THREE.MathUtils.randFloat(0.8, 1.4) : THREE.MathUtils.randFloat(0.5, 1.0);
        this.distanceFromRoot = 0;
    }

    addConnection(node, strength = 1.0) {
        if (!this.isConnectedTo(node)) {
            this.connections.push({ node, strength });
            node.connections.push({ node: this, strength });
        }
    }

    isConnectedTo(node) {
        return this.connections.some(conn => conn.node === node);
    }
}

export function generateNeuralNetwork(formationIndex, densityFactor = 1.0) {
    let nodes = [];
    let rootNode;

    function generateCrystallineSphere() {
        rootNode = new Node(new THREE.Vector3(0, 0, 0), 0, 0);
        rootNode.size = 2.0;
        nodes.push(rootNode);

        const layers = 5;
        const goldenRatio = (1 + Math.sqrt(5)) / 2;

        for (let layer = 1; layer <= layers; layer++) {
            const radius = layer * 4;
            const numPoints = Math.floor(layer * 12 * densityFactor);

            for (let i = 0; i < numPoints; i++) {
                const phi = Math.acos(1 - 2 * (i + 0.5) / numPoints);
                const theta = 2 * Math.PI * i / goldenRatio;

                const pos = new THREE.Vector3(
                    radius * Math.sin(phi) * Math.cos(theta),
                    radius * Math.sin(phi) * Math.sin(theta),
                    radius * Math.cos(phi)
                );

                const isLeaf = layer === layers || Math.random() < 0.3;
                const node = new Node(pos, layer, isLeaf ? 1 : 0);
                node.distanceFromRoot = radius;
                nodes.push(node);

                if (layer > 1) {
                    const prevLayerNodes = nodes.filter(n => n.level === layer - 1 && n !== rootNode);
                    prevLayerNodes.sort((a, b) => pos.distanceTo(a.position) - pos.distanceTo(b.position));

                    for (let j = 0; j < Math.min(3, prevLayerNodes.length); j++) {
                        const dist = pos.distanceTo(prevLayerNodes[j].position);
                        const strength = 1.0 - (dist / (radius * 2));
                        node.addConnection(prevLayerNodes[j], Math.max(0.3, strength));
                    }
                } else {
                    rootNode.addConnection(node, 0.9);
                }
            }

            const layerNodes = nodes.filter(n => n.level === layer && n !== rootNode);
            for (let i = 0; i < layerNodes.length; i++) {
                const node = layerNodes[i];
                const nearby = layerNodes.filter(n => n !== node)
                    .sort((a, b) => node.position.distanceTo(a.position) - node.position.distanceTo(b.position))
                    .slice(0, 5);

                for (const nearNode of nearby) {
                    const dist = node.position.distanceTo(nearNode.position);
                    if (dist < radius * 0.8 && !node.isConnectedTo(nearNode)) {
                        node.addConnection(nearNode, 0.6);
                    }
                }
            }
        }

        const outerNodes = nodes.filter(n => n.level >= 3);
        for (let i = 0; i < Math.min(20, outerNodes.length); i++) {
            const n1 = outerNodes[Math.floor(Math.random() * outerNodes.length)];
            const n2 = outerNodes[Math.floor(Math.random() * outerNodes.length)];
            if (n1 !== n2 && !n1.isConnectedTo(n2) && Math.abs(n1.level - n2.level) > 1) {
                n1.addConnection(n2, 0.4);
            }
        }
    }

    function generateHelixLattice() {
        rootNode = new Node(new THREE.Vector3(0, 0, 0), 0, 0);
        rootNode.size = 1.8;
        nodes.push(rootNode);

        const numHelices = 4;
        const height = 30;
        const maxRadius = 12;
        const nodesPerHelix = Math.floor(50 * densityFactor);
        const helixArrays = [];

        for (let h = 0; h < numHelices; h++) {
            const helixPhase = (h / numHelices) * Math.PI * 2;
            const helixNodes = [];

            for (let i = 0; i < nodesPerHelix; i++) {
                const t = i / (nodesPerHelix - 1);
                const y = (t - 0.5) * height;
                const radiusScale = Math.sin(t * Math.PI) * 0.7 + 0.3;
                const radius = maxRadius * radiusScale;
                const angle = helixPhase + t * Math.PI * 6;

                const pos = new THREE.Vector3(
                    radius * Math.cos(angle),
                    y,
                    radius * Math.sin(angle)
                );

                const level = Math.ceil(t * 5);
                const isLeaf = i > nodesPerHelix - 5 || Math.random() < 0.25;
                const node = new Node(pos, level, isLeaf ? 1 : 0);
                node.distanceFromRoot = Math.sqrt(radius * radius + y * y);
                node.helixIndex = h;
                node.helixT = t;
                nodes.push(node);
                helixNodes.push(node);
            }

            helixArrays.push(helixNodes);
            rootNode.addConnection(helixNodes[0], 1.0);

            for (let i = 0; i < helixNodes.length - 1; i++) {
                helixNodes[i].addConnection(helixNodes[i + 1], 0.85);
            }
        }

        for (let h = 0; h < numHelices; h++) {
            const currentHelix = helixArrays[h];
            const nextHelix = helixArrays[(h + 1) % numHelices];

            for (let i = 0; i < currentHelix.length; i += 5) {
                const t = currentHelix[i].helixT;
                const targetIdx = Math.round(t * (nextHelix.length - 1));
                if (targetIdx < nextHelix.length) {
                    currentHelix[i].addConnection(nextHelix[targetIdx], 0.7);
                }
            }
        }

        for (const helix of helixArrays) {
            for (let i = 0; i < helix.length; i += 8) {
                const node = helix[i];
                const innerNodes = nodes.filter(n =>
                    n !== node && n !== rootNode && n.distanceFromRoot < node.distanceFromRoot * 0.5
                );
                if (innerNodes.length > 0) {
                    const nearest = innerNodes.sort((a, b) =>
                        node.position.distanceTo(a.position) - node.position.distanceTo(b.position)
                    )[0];
                    node.addConnection(nearest, 0.5);
                }
            }
        }

        const allHelixNodes = nodes.filter(n => n !== rootNode);
        for (let i = 0; i < Math.floor(30 * densityFactor); i++) {
            const n1 = allHelixNodes[Math.floor(Math.random() * allHelixNodes.length)];
            const nearby = allHelixNodes.filter(n => {
                const dist = n.position.distanceTo(n1.position);
                return n !== n1 && dist < 8 && dist > 3 && !n1.isConnectedTo(n);
            });
            if (nearby.length > 0) {
                const n2 = nearby[Math.floor(Math.random() * nearby.length)];
                n1.addConnection(n2, 0.45);
            }
        }
    }

    function generateFractalWeb() {
        rootNode = new Node(new THREE.Vector3(0, 0, 0), 0, 0);
        rootNode.size = 1.6;
        nodes.push(rootNode);

        const branches = 6;
        const maxDepth = 4;

        function createBranch(startNode, direction, depth, strength, scale) {
            if (depth > maxDepth) return;

            const branchLength = 5 * scale;
            const endPos = new THREE.Vector3()
                .copy(startNode.position)
                .add(direction.clone().multiplyScalar(branchLength));

            const isLeaf = depth === maxDepth || Math.random() < 0.3;
            const newNode = new Node(endPos, depth, isLeaf ? 1 : 0);
            newNode.distanceFromRoot = rootNode.position.distanceTo(endPos);
            nodes.push(newNode);

            startNode.addConnection(newNode, strength);

            if (depth < maxDepth) {
                const subBranches = 3;
                for (let i = 0; i < subBranches; i++) {
                    const angle = (i / subBranches) * Math.PI * 2;
                    const perpDir1 = new THREE.Vector3(-direction.y, direction.x, 0).normalize();
                    const perpDir2 = direction.clone().cross(perpDir1).normalize();

                    const newDir = new THREE.Vector3()
                        .copy(direction)
                        .add(perpDir1.clone().multiplyScalar(Math.cos(angle) * 0.7))
                        .add(perpDir2.clone().multiplyScalar(Math.sin(angle) * 0.7))
                        .normalize();

                    createBranch(newNode, newDir, depth + 1, strength * 0.7, scale * 0.75);
                }
            }
        }

        for (let i = 0; i < branches; i++) {
            const phi = Math.acos(1 - 2 * (i + 0.5) / branches);
            const theta = Math.PI * (1 + Math.sqrt(5)) * i;

            const direction = new THREE.Vector3(
                Math.sin(phi) * Math.cos(theta),
                Math.sin(phi) * Math.sin(theta),
                Math.cos(phi)
            ).normalize();

            createBranch(rootNode, direction, 1, 0.9, 1.0);
        }

        const leafNodes = nodes.filter(n => n.level >= 2);
        for (let i = 0; i < leafNodes.length; i++) {
            const node = leafNodes[i];
            const nearby = leafNodes.filter(n => {
                const dist = n.position.distanceTo(node.position);
                return n !== node && dist < 10 && !node.isConnectedTo(n);
            }).sort((a, b) =>
                node.position.distanceTo(a.position) - node.position.distanceTo(b.position)
            ).slice(0, 3);

            for (const nearNode of nearby) {
                if (Math.random() < 0.5 * densityFactor) {
                    node.addConnection(nearNode, 0.5);
                }
            }
        }

        const midLevelNodes = nodes.filter(n => n.level >= 2 && n.level <= 3);
        for (const node of midLevelNodes) {
            if (Math.random() < 0.3) {
                const innerNodes = nodes.filter(n =>
                    n !== node && n.distanceFromRoot < node.distanceFromRoot * 0.6
                );
                if (innerNodes.length > 0) {
                    const target = innerNodes[Math.floor(Math.random() * innerNodes.length)];
                    if (!node.isConnectedTo(target)) {
                        node.addConnection(target, 0.4);
                    }
                }
            }
        }
    }

    switch (formationIndex % 3) {
        case 0: generateCrystallineSphere(); break;
        case 1: generateHelixLattice(); break;
        case 2: generateFractalWeb(); break;
    }

    if (densityFactor < 1.0) {
        const targetCount = Math.ceil(nodes.length * Math.max(0.3, densityFactor));
        const toKeep = new Set([rootNode]);

        const sortedNodes = nodes.filter(n => n !== rootNode)
            .sort((a, b) => {
                const scoreA = a.connections.length * (1 / (a.distanceFromRoot + 1));
                const scoreB = b.connections.length * (1 / (b.distanceFromRoot + 1));
                return scoreB - scoreA;
            });

        for (let i = 0; i < Math.min(targetCount - 1, sortedNodes.length); i++) {
            toKeep.add(sortedNodes[i]);
        }

        nodes = nodes.filter(n => toKeep.has(n));
        nodes.forEach(node => {
            node.connections = node.connections.filter(conn => toKeep.has(conn.node));
        });
    }

    return { nodes, rootNode };
}
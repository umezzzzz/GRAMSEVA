import React, { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Lightweight Three.js civic network visual representing rural wards connected
 * to a central Gram Panchayat hub. Respects prefers-reduced-motion.
 */
export const HeroVisual: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const width = container.clientWidth || 420;
    const height = container.clientHeight || 340;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 1.4, 6.2);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    // Central Panchayat Hub
    const hubGeo = new THREE.IcosahedronGeometry(0.65, 1);
    const hubMat = new THREE.MeshBasicMaterial({
      color: 0x1b4332,
      wireframe: true,
    });
    const hub = new THREE.Mesh(hubGeo, hubMat);
    group.add(hub);

    const coreGeo = new THREE.SphereGeometry(0.28, 20, 20);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xc85a17 });
    group.add(new THREE.Mesh(coreGeo, coreMat));

    // Surrounding Ward Nodes
    const nodePositions = [
      new THREE.Vector3(-2.1, 0.8, -0.4),
      new THREE.Vector3(2.0, 0.9, -0.3),
      new THREE.Vector3(-1.8, -0.9, 0.6),
      new THREE.Vector3(1.9, -0.8, 0.5),
      new THREE.Vector3(0.1, 1.6, -0.8),
      new THREE.Vector3(-0.2, -1.4, -0.5),
    ];

    const nodeGeo = new THREE.SphereGeometry(0.14, 16, 16);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0x1b4332 });
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x1b4332,
      transparent: true,
      opacity: 0.28,
    });

    nodePositions.forEach((pos) => {
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      node.position.copy(pos);
      group.add(node);

      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        pos,
      ]);
      group.add(new THREE.Line(lineGeo, lineMat));
    });

    // Subtle orbital ring
    const ringGeo = new THREE.RingGeometry(1.75, 1.78, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xc85a17,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.4;
    group.add(ring);

    let frameId = 0;
    const animate = () => {
      if (!prefersReducedMotion) {
        group.rotation.y += 0.0035;
        hub.rotation.x += 0.002;
      }
      renderer.render(scene, camera);
      if (!prefersReducedMotion) {
        frameId = requestAnimationFrame(animate);
      }
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-label="Interactive civic network diagram connecting village wards to the Gram Panchayat hub"
      style={{
        width: "100%",
        height: "340px",
        borderRadius: "var(--radius-lg)",
        background: "radial-gradient(circle at center, #EBF2EE 0%, #F7F6F2 75%)",
        border: "1px solid var(--border-hairline)",
      }}
    />
  );
};

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export type Vault3DStage = "locked" | "authenticating" | "wheel" | "bolts" | "handle" | "opening";

export function Vault3DCanvas({ stage }: { stage: Vault3DStage }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Vault3DStage>(stage);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 460;
    const height = container.clientHeight || 460;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 7.2);

    // Lighting
    const ambient = new THREE.AmbientLight(0xf5f0e6, 0.7);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff4dc, 2.2);
    keyLight.position.set(4, 5, 6);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe6c77a, 1.1);
    rimLight.position.set(-5, -2, 4);
    scene.add(rimLight);

    const interiorLight = new THREE.PointLight(0xe6c77a, 0, 8);
    interiorLight.position.set(0, 0, -0.3);
    scene.add(interiorLight);

    // Materials
    const deepBurgundyMat = new THREE.MeshStandardMaterial({
      color: 0x4a1020,
      metalness: 0.75,
      roughness: 0.3,
    });
    const burgundyDoorMat = new THREE.MeshStandardMaterial({
      color: 0x701b32,
      metalness: 0.7,
      roughness: 0.28,
    });
    const antiqueGoldMat = new THREE.MeshStandardMaterial({
      color: 0xc5a15a,
      metalness: 0.88,
      roughness: 0.22,
    });
    const brightGoldMat = new THREE.MeshStandardMaterial({
      color: 0xe6c77a,
      metalness: 0.92,
      roughness: 0.18,
    });

    // Cylindrical Vault Body
    const bodyGroup = new THREE.Group();
    const outerRing = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.35, 1.4, 48, 1, true),
      deepBurgundyMat
    );
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.z = -0.7;
    bodyGroup.add(outerRing);

    const backPlate = new THREE.Mesh(
      new THREE.CircleGeometry(2.32, 48),
      new THREE.MeshStandardMaterial({ color: 0x260811, metalness: 0.6, roughness: 0.5 })
    );
    backPlate.position.z = -1.35;
    bodyGroup.add(backPlate);

    const frameRim = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.12, 16, 48), antiqueGoldMat);
    frameRim.position.z = 0;
    bodyGroup.add(frameRim);
    scene.add(bodyGroup);

    // Hinge Pivot at Left Edge (x = -2.05)
    const hingePivot = new THREE.Group();
    hingePivot.position.set(-2.05, 0, 0.18);
    scene.add(hingePivot);

    // 2 Heavy-Duty Hinges
    [-0.95, 0.95].forEach((y) => {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.55, 16), antiqueGoldMat);
      hinge.position.set(0, y, 0.05);
      hingePivot.add(hinge);
    });

    // Circular Vault Door (offset from hingePivot by +2.05)
    const doorGroup = new THREE.Group();
    doorGroup.position.set(2.05, 0, 0);
    hingePivot.add(doorGroup);

    const doorDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(2.02, 2.02, 0.36, 48),
      burgundyDoorMat
    );
    doorDisc.rotation.x = Math.PI / 2;
    doorGroup.add(doorDisc);

    const doorBevel = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.07, 16, 48), brightGoldMat);
    doorBevel.position.z = 0.18;
    doorGroup.add(doorBevel);

    // 6 Locking Bolts
    const bolts: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.42, 16), brightGoldMat);
      bolt.rotation.z = angle + Math.PI / 2;
      bolt.position.set(Math.cos(angle) * 1.98, Math.sin(angle) * 1.98, 0);
      bolt.userData = { angle };
      doorGroup.add(bolt);
      bolts.push(bolt);
    }

    // Central Combination Wheel + 3-Spoke Handle
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0, 0, 0.25);
    doorGroup.add(wheelGroup);

    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.07, 16, 36), brightGoldMat);
    wheelGroup.add(wheelRim);

    const centerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 24), antiqueGoldMat);
    centerHub.rotation.x = Math.PI / 2;
    wheelGroup.add(centerHub);

    for (let i = 0; i < 3; i++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.32, 12), antiqueGoldMat);
      spoke.rotation.z = (i * Math.PI) / 3;
      wheelGroup.add(spoke);
    }

    // Animation loop
    let animId = 0;
    let wheelAngle = 0;
    let boltRetract = 0;
    let doorAngle = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const s = stageRef.current;

      if (s === "wheel" || s === "bolts" || s === "handle" || s === "opening") {
        wheelAngle += (Math.PI * 3 - wheelAngle) * 0.08;
      } else {
        wheelAngle += (0 - wheelAngle) * 0.1;
      }
      wheelGroup.rotation.z = wheelAngle;

      const targetBolt = s === "bolts" || s === "handle" || s === "opening" ? 0.34 : 0;
      boltRetract += (targetBolt - boltRetract) * 0.12;
      bolts.forEach((b) => {
        const a = b.userData.angle as number;
        const r = 1.98 - boltRetract;
        b.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      });

      const targetDoor = s === "opening" ? -Math.PI * 0.62 : 0;
      doorAngle += (targetDoor - doorAngle) * 0.06;
      hingePivot.rotation.y = doorAngle;

      interiorLight.intensity = s === "opening" ? 4.5 : 0;
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 460;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-[#C5A15A]/40 bg-[#4A1020] text-xs text-[#F5EBDD]">
        3D Vault Ready (WebGL Fallback)
      </div>
    );
  }

  return <div ref={containerRef} className="h-[320px] w-full sm:h-[420px]" />;
}

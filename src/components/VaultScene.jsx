import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n.jsx";

const threeUrl = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js";
let threePromise = null;

function loadThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  threePromise ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = threeUrl;
    script.crossOrigin = "anonymous";
    script.onload = () => (window.THREE ? resolve(window.THREE) : reject(new Error("Three.js did not load.")));
    script.onerror = () => { script.remove(); reject(new Error("Three.js did not load.")); };
    document.head.appendChild(script);
  }).catch((error) => {
    threePromise = null;
    throw error;
  });
  return threePromise;
}

const isLowEnd = () => (navigator.deviceMemory && navigator.deviceMemory < 2)
  || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);

function startScene(THREE, canvas, items) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.z = 7;
  const group = new THREE.Group();
  scene.add(group);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1.05, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0x176b45, transparent: true, opacity: 0.72 }),
  );
  group.add(core);
  const positions = [[-2.0, 0.55, 0.2], [2.0, 0.55, -0.2], [0, -1.65, 0.4]];
  const nodes = items.map((item, index) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshBasicMaterial({ color: 0x89b842 }));
    mesh.position.set(...positions[index]);
    mesh.userData.key = item.key;
    group.add(mesh);
    group.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(...positions[index])]),
      new THREE.LineBasicMaterial({ color: 0x89b842, transparent: true, opacity: 0.65 }),
    ));
    return mesh;
  });
  const render = () => renderer.render(scene, camera);
  const resize = () => {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  let frame = 0;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animate = () => {
    if (document.hidden) return;
    group.rotation.y += 0.0025;
    core.scale.setScalar(1 + Math.sin(Date.now() * 0.0015) * 0.025);
    render();
    frame = requestAnimationFrame(animate);
  };
  const visibility = () => { cancelAnimationFrame(frame); animate(); };
  if (!still) {
    animate();
    document.addEventListener("visibilitychange", visibility);
  }
  return {
    select(key) {
      nodes.forEach((node) => {
        node.scale.setScalar(node.userData.key === key ? 1.35 : 1);
        node.material.color.setHex(node.userData.key === key ? 0x176b45 : 0x89b842);
      });
      render();
    },
    stop() {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", visibility);
      observer.disconnect();
      renderer.dispose();
    },
  };
}

function drawFlat(canvas, items, active) {
  const { width, height } = canvas.getBoundingClientRect();
  const context = canvas.getContext("2d");
  if (!context || !width || !height) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  const style = getComputedStyle(document.documentElement);
  const colour = (name) => style.getPropertyValue(name).trim();
  const x = width / 2;
  const y = height / 2;
  context.strokeStyle = colour("--line");
  [0.24, 0.37].forEach((radius) => {
    context.beginPath();
    context.ellipse(x, y, width * radius, height * radius, -0.3, 0, Math.PI * 2);
    context.stroke();
  });
  context.textAlign = "center";
  context.save();
  context.translate(x - 24, y - 26);
  context.scale(2, 2);
  context.lineWidth = 1.75;
  context.lineJoin = "round";
  context.strokeStyle = colour("--green");
  context.stroke(new Path2D("M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"));
  context.restore();
  context.fillStyle = colour("--green");
  context.font = "600 12px system-ui";
  const positions = [[x - width * 0.27, y - height * 0.19], [x + width * 0.27, y - height * 0.19], [x, y + height * 0.27]];
  items.forEach((item, index) => {
    const [left, top] = positions[index];
    const selected = item.key === active;
    context.beginPath();
    context.arc(left, top, selected ? 23 : 18, 0, Math.PI * 2);
    context.fillStyle = colour(selected ? "--green" : "--surface");
    context.fill();
    context.strokeStyle = colour("--green");
    context.stroke();
    context.fillStyle = colour(selected ? "--page" : "--green");
    context.fillText(String(item.count), left, top + 4);
    context.fillStyle = colour("--green");
    context.fillText(item.label, left, top + 38);
  });
}

/* Decorative cloud view: three-dimensional where the device and connection allow, otherwise flat. */
export default function VaultScene({ items, active }) {
  const { t } = useI18n();
  const canvas = useRef(null);
  const scene = useRef(null);
  const activeKey = useRef(active);
  activeKey.current = active;
  const [mode, setMode] = useState(() => (isLowEnd() ? "low-end" : "loading"));
  const flat = mode === "low-end" || mode === "fallback";

  useEffect(() => {
    if (flat) return undefined;
    let cancelled = false;
    loadThree()
      .then((THREE) => {
        if (cancelled) return;
        scene.current = startScene(THREE, canvas.current, items);
        scene.current.select(activeKey.current);
        setMode("ready");
      })
      .catch(() => !cancelled && setMode("fallback"));
    return () => {
      cancelled = true;
      scene.current?.stop();
      scene.current = null;
    };
    // The scene is built once; the three nodes never change.
  }, [flat]);

  useEffect(() => {
    scene.current?.select(active);
    if (!flat) return undefined;
    const draw = () => drawFlat(canvas.current, items, active);
    draw();
    const theme = new MutationObserver(draw);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("resize", draw);
    return () => {
      theme.disconnect();
      window.removeEventListener("resize", draw);
    };
  });

  const message = { loading: "vault.loading", ready: "vault.ready", fallback: "vault.fallback", "low-end": "vault.lowEnd" }[mode];
  return (
    <div className="hero-art vault-scene">
      {/* A canvas that has held a 3D context cannot give a 2D one, so the flat view uses a new element. */}
      <canvas key={flat ? "flat" : "3d"} ref={canvas} aria-hidden="true" />
      <span className="sr-only" role="status" aria-live="polite">{t(message)}</span>
    </div>
  );
}

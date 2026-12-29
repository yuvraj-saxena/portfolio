
"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import {
  makeRaster,
  rasterAscii,
  toneMap,
  type HeadMesh,
  type Raster,
} from "@/lib/head";

import {
  getTheme,
  onThemeChange,
  readPalette,
} from "@/lib/theme";

const MODEL_URL = "/models/da_vinci_bust.glb";

const SWAY = 0.35;
const SWAY_SPEED = 0.35;
const BOB = 0.025;
const BOB_SPEED = 0.8;

const CHARS = " .'`,:;-~_=+*^/|\\!?[]{}()<>1ilxznuvcrXZNO0#%&@$";

type Ascii = {
  raster: Raster;
  atlas: HTMLCanvasElement;
  n: number;
  acw: number;
  alh: number;
};

type GlState = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  model: THREE.Group;
};

function convertGLB(root: THREE.Object3D): HeadMesh {
  root.updateMatrixWorld(true);

  const inverseRoot = new THREE.Matrix4()
    .copy(root.matrixWorld)
    .invert();

  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const luminosity: number[] = [];

  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;

    const geometry = object.geometry.clone();

    let position = geometry.getAttribute("position");

    if (!position) {
      geometry.dispose();
      return;
    }

    if (!geometry.getAttribute("normal")) {
      geometry.computeVertexNormals();
    }

    geometry.applyMatrix4(
      inverseRoot.clone().multiply(object.matrixWorld)
    );

    position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");

    if (!position || !normal) {
      geometry.dispose();
      return;
    }

    const offset = positions.length / 3;

    for (let i = 0; i < position.count; i++) {
      positions.push(
        position.getX(i),
        position.getY(i),
        position.getZ(i)
      );

      normals.push(
        normal.getX(i),
        normal.getY(i),
        normal.getZ(i)
      );

      luminosity.push(0.75);
    }

    const index = geometry.index;

    if (index) {
      for (let i = 0; i + 2 < index.count; i += 3) {
        indices.push(
          index.getX(i) + offset,
          index.getX(i + 1) + offset,
          index.getX(i + 2) + offset
        );
      }
    } else {
      for (let i = 0; i + 2 < position.count; i += 3) {
        indices.push(
          offset + i,
          offset + i + 1,
          offset + i + 2
        );
      }
    }

    geometry.dispose();
  });

  if (!positions.length || !indices.length) {
    throw new Error("GLB contains no usable triangle geometry");
  }

  // Normalize the entire sculpture together.
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;

  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < positions.length; i += 3) {
    minX = Math.min(minX, positions[i]);
    minY = Math.min(minY, positions[i + 1]);
    minZ = Math.min(minZ, positions[i + 2]);

    maxX = Math.max(maxX, positions[i]);
    maxY = Math.max(maxY, positions[i + 1]);
    maxZ = Math.max(maxZ, positions[i + 2]);
  }

  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const centerZ = (minZ + maxZ) / 2;

  const height = Math.max(maxY - minY, 0.0001);
  const scale = 2 / height;

  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = (positions[i] - centerX) * scale;
    positions[i + 1] = (positions[i + 1] - centerY) * scale;
    positions[i + 2] = (positions[i + 2] - centerZ) * scale;
  }

  const pos = new Float32Array(positions);

  return {
    count: pos.length / 3,
    pos,
    nor: new Float32Array(normals),
    uv: new Float32Array((pos.length / 3) * 2),
    lum: new Float32Array(luminosity),
    idx: new Uint32Array(indices),
  };
}

function buildAscii(
  mesh: HeadMesh,
  w: number,
  h: number,
  dpr: number,
  rgb: string
): Ascii {
  const cellCss = Math.min(
    9,
    Math.max(5.5, w / dpr / 68)
  );

  const acw = Math.max(4, Math.round(cellCss * dpr));
  const alh = Math.round(acw * 1.9);

  const font = `${Math.round(acw / 0.6)}px 'JetBrains Mono', monospace`;

  const probe = document.createElement("canvas");
  probe.width = acw;
  probe.height = alh;

  const pc = probe.getContext("2d", {
    willReadFrequently: true,
  })!;

  pc.font = font;
  pc.textBaseline = "middle";
  pc.fillStyle = "#fff";

  const ramp = Array.from(CHARS)
    .map((ch) => {
      pc.clearRect(0, 0, acw, alh);
      pc.fillText(ch, 0, alh / 2);

      const data = pc.getImageData(
        0,
        0,
        acw,
        alh
      ).data;

      let ink = 0;

      for (let i = 3; i < data.length; i += 4) {
        ink += data[i];
      }

      return { ch, ink };
    })
    .sort((a, b) => a.ink - b.ink)
    .map((item) => item.ch);

  const atlas = document.createElement("canvas");
  atlas.width = acw * ramp.length;
  atlas.height = alh;

  const context = atlas.getContext("2d")!;

  context.font = font;
  context.textBaseline = "middle";
  context.fillStyle = `rgb(${rgb})`;

  ramp.forEach((ch, i) => {
    context.fillText(ch, i * acw, alh / 2);
  });

  return {
    raster: makeRaster(
      mesh,
      Math.max(1, Math.floor(w / acw)),
      Math.max(1, Math.floor(h / alh))
    ),
    atlas,
    n: ramp.length,
    acw,
    alh,
  };
}

function drawAscii(
  ctx: CanvasRenderingContext2D,
  ascii: Ascii,
  mesh: HeadMesh,
  w: number,
  h: number,
  angle: number,
  bob: number
) {
  rasterAscii(
    mesh,
    ascii.raster,
    ascii.acw,
    ascii.alh,
    angle,
    bob
  );

  ctx.clearRect(0, 0, w, h);

  const { cols, rows, bright } = ascii.raster;

  const ox = Math.floor(
    (w - cols * ascii.acw) / 2
  );

  const oy = Math.floor(
    (h - rows * ascii.alh) / 2
  );

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const value = bright[y * cols + x];

      if (value < 0) continue;

      const k = Math.min(
        ascii.n - 1,
        Math.floor(toneMap(value) * ascii.n)
      );

      if (k < 1) continue;

      ctx.drawImage(
        ascii.atlas,
        k * ascii.acw,
        0,
        ascii.acw,
        ascii.alh,
        ox + x * ascii.acw,
        oy + y * ascii.alh,
        ascii.acw,
        ascii.alh
      );
    }
  }
}

export function DaVinciHead({
  className = "w-full",
}: {
  className?: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const txRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const glc = glRef.current;
    const txc = txRef.current;

    const ctx = txc?.getContext("2d");

    if (!box || !glc || !txc || !ctx) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let mesh: HeadMesh | null = null;
    let ascii: Ascii | null = null;
    let gl: GlState | null = null;

    let dpr = 1;
    let raf = 0;
    let visible = false;
    let loading = false;
    let loaded = false;
    let lastDraw = 0;
    let t0 = 0;

    const draw = (now: number) => {
      if (!mesh) return;

      const t = (now - t0) / 1000;

      const angle = reduce
        ? 0
        : Math.sin(t * SWAY_SPEED) * SWAY;

      const bob = reduce
        ? 0
        : Math.sin(t * BOB_SPEED) * BOB;

      if (getTheme() === "clean" && gl) {
        gl.model.rotation.y = angle;
        gl.model.position.y = bob;

        gl.renderer.render(gl.scene, gl.camera);
      } else if (ascii) {
        drawAscii(
          ctx,
          ascii,
          mesh,
          txc.width,
          txc.height,
          angle,
          bob
        );
      }
    };

    const setMode = () => {
      if (!mesh) return;

      const crt = getTheme() === "crt";

      if (crt) {
        const palette = readPalette();

        ascii = buildAscii(
          mesh,
          txc.width,
          txc.height,
          dpr,
          palette.phosphor
        );
      }

      glc.style.display = crt ? "none" : "block";
      txc.style.display = crt ? "block" : "none";

      draw(performance.now());
    };

    const resize = () => {
      const rect = box.getBoundingClientRect();

      if (rect.width < 2 || rect.height < 2) return;

      dpr = Math.min(window.devicePixelRatio || 1, 2);

      glc.width = Math.round(rect.width * dpr);
      glc.height = Math.round(rect.height * dpr);

      txc.width = Math.round(rect.width * dpr);
      txc.height = Math.round(rect.height * dpr);

      if (gl) {
        gl.renderer.setPixelRatio(dpr);

        gl.renderer.setSize(
          rect.width,
          rect.height,
          false
        );

        gl.camera.aspect = rect.width / rect.height;
        gl.camera.updateProjectionMatrix();
      }

      if (mesh) setMode();
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);

      if (getTheme() === "crt" && now - lastDraw < 33) {
        return;
      }

      lastDraw = now;
      draw(now);
    };

    const start = () => {
      if (!visible || document.hidden || !loaded) return;

      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    };

    const stop = () => {
      cancelAnimationFrame(raf);
    };

    const load = async () => {
      if (loaded || loading) return;

      loading = true;

      try {
        const gltf = await new GLTFLoader().loadAsync(
          MODEL_URL
        );

        if (!box.isConnected) return;

        const root = gltf.scene;
        root.updateMatrixWorld(true);

        mesh = convertGLB(root);

        // Keep the model inside a parent transform.
        // The parent handles fitting, rotation and bobbing.
        const model = root.clone(true);

        model.updateMatrixWorld(true);

        const bounds = new THREE.Box3().setFromObject(model);
        const center = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());

        model.position.sub(center);

        const fit = new THREE.Group();
        fit.add(model);

        const fitScale = 2.35 / Math.max(size.y, 0.001);
        fit.scale.setScalar(fitScale);

        const scene = new THREE.Scene();
        scene.add(fit);

        const camera = new THREE.PerspectiveCamera(
          35,
          box.clientWidth / box.clientHeight,
          0.1,
          100
        );

        camera.position.set(0, 0, 4.5);
        camera.lookAt(0, 0, 0);

        const renderer = new THREE.WebGLRenderer({
          canvas: glc,
          alpha: true,
          antialias: true,
          powerPreference: "low-power",
        });

        renderer.setClearColor(0x000000, 0);
        renderer.setPixelRatio(dpr);

        renderer.setSize(
          box.clientWidth,
          box.clientHeight,
          false
        );

        renderer.outputColorSpace = THREE.SRGBColorSpace;

        scene.add(
          new THREE.AmbientLight(0xffffff, 1.1)
        );

        const light = new THREE.DirectionalLight(
          0xffe5bd,
          2.0
        );

        light.position.set(-3, 4, 5);
        scene.add(light);

        const fill = new THREE.DirectionalLight(
          0xffffff,
          0.7
        );

        fill.position.set(4, 1, -3);
        scene.add(fill);

        gl = {
          renderer,
          scene,
          camera,
          model: fit,
        };

        loaded = true;
        t0 = performance.now();

        resize();
        setMode();

        // Critical fix: start animation AFTER the GLB has loaded.
        start();
      } catch (error) {
        console.error(
          "Da Vinci model failed to load:",
          error
        );
      } finally {
        loading = false;
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;

        if (visible) {
          void load();
          start();
        } else {
          stop();
        }
      },
      { rootMargin: "300px" }
    );

    io.observe(box);

    const ro = new ResizeObserver(resize);
    ro.observe(box);

    const offTheme = onThemeChange(setMode);

    const onVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    };

    document.addEventListener(
      "visibilitychange",
      onVisibility
    );

    return () => {
      stop();

      io.disconnect();
      ro.disconnect();
      offTheme();

      document.removeEventListener(
        "visibilitychange",
        onVisibility
      );

      if (gl) {
        gl.renderer.dispose();
        gl.renderer.forceContextLoss();
      }
    };
  }, []);

  return (
    <div
      ref={boxRef}
      role="img"
      aria-label="Bust of Leonardo da Vinci"
      className={`relative mx-auto aspect-[4/5] ${className}`}
    >
      <canvas
        ref={glRef}
        className="absolute inset-0 h-full w-full"
      />

      <canvas
        ref={txRef}
        className="absolute inset-0 h-full w-full"
        style={{ display: "none" }}
      />
    </div>
  );
}

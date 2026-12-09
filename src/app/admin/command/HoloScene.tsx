"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { COUNTRY, latLngToXYZ } from "@/lib/admin/geo";

export type DayPoint = { day: string; visits: number; site_views: number };

const CYAN = 0x38e1ff;
const AMBER = 0xffb547;
const VIOLET = 0x9d8cff;

/**
 * The holographic centrepiece: a wireframe globe with a light beam for every country visitors came from,
 * and a ring of bars for each day (cyan: visits to our site, violet: views of customers' websites).
 * Drag to spin it. Plain three.js, cleaned up when the page closes.
 */
export function HoloScene({ countries, perDay, className }: { countries: { code: string; n: number }[]; perDay: DayPoint[]; className?: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "pan-y";

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x02050c, 0.045);
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
    camera.position.set(0, 2.2, 9.5);
    camera.lookAt(0, 0, 0);

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);
    const world = new THREE.Group();
    world.rotation.x = 0.28;
    scene.add(world);

    // ---- globe
    const R = 2;
    const globe = new THREE.Group();
    world.add(globe);
    globe.add(new THREE.Mesh(track(new THREE.SphereGeometry(R * 0.985, 48, 48)), track(new THREE.MeshBasicMaterial({ color: 0x03101f, transparent: true, opacity: 0.92 }))));
    const lineMat = track(new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.22 }));
    for (let lat = -75; lat <= 75; lat += 15) {
      const pts: THREE.Vector3[] = [];
      for (let lng = -180; lng <= 180; lng += 4) pts.push(new THREE.Vector3(...latLngToXYZ(lat, lng, R)));
      globe.add(new THREE.Line(track(new THREE.BufferGeometry().setFromPoints(pts)), lineMat));
    }
    for (let lng = -180; lng < 180; lng += 20) {
      const pts: THREE.Vector3[] = [];
      for (let lat = -90; lat <= 90; lat += 4) pts.push(new THREE.Vector3(...latLngToXYZ(lat, lng, R)));
      globe.add(new THREE.Line(track(new THREE.BufferGeometry().setFromPoints(pts)), lineMat));
    }
    // A fine dot shell for texture.
    const dots: number[] = [];
    const N = 1600;
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2, rad = Math.sqrt(1 - y * y), t = i * Math.PI * (3 - Math.sqrt(5));
      dots.push(Math.cos(t) * rad * R * 1.002, y * R * 1.002, Math.sin(t) * rad * R * 1.002);
    }
    const dotGeo = track(new THREE.BufferGeometry());
    dotGeo.setAttribute("position", new THREE.Float32BufferAttribute(dots, 3));
    globe.add(new THREE.Points(dotGeo, track(new THREE.PointsMaterial({ color: CYAN, size: 0.018, transparent: true, opacity: 0.55 }))));
    // Atmosphere.
    globe.add(new THREE.Mesh(track(new THREE.SphereGeometry(R * 1.12, 48, 48)), track(new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.06, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false }))));

    // ---- country beams
    const maxC = Math.max(1, ...countries.map((c) => c.n));
    const beamMat = track(new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    const ringMat = track(new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    const pulses: THREE.Mesh[] = [];
    for (const c of countries) {
      const g = COUNTRY[c.code];
      if (!g) continue;
      const len = 0.25 + 1.1 * (Math.log(1 + c.n) / Math.log(1 + maxC));
      const base = new THREE.Vector3(...latLngToXYZ(g.lat, g.lng, R));
      const dir = base.clone().normalize();
      const beam = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.03, len, 8, 1, true)), beamMat);
      beam.position.copy(base.clone().add(dir.clone().multiplyScalar(len / 2)));
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      globe.add(beam);
      const ring = new THREE.Mesh(track(new THREE.RingGeometry(0.04, 0.06, 24)), ringMat.clone());
      track(ring.material as THREE.Material);
      ring.position.copy(base.clone().add(dir.clone().multiplyScalar(0.01)));
      ring.lookAt(base.clone().add(dir));
      globe.add(ring);
      pulses.push(ring);
    }

    // ---- day bars on a ring around the globe
    const bars = new THREE.Group();
    world.add(bars);
    const maxD = Math.max(1, ...perDay.map((d) => Math.max(d.visits, d.site_views)));
    const barR = 3.35;
    const cyanBar = track(new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
    const violetBar = track(new THREE.MeshBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    const span = Math.PI * 1.6;
    perDay.forEach((d, i) => {
      const a = -span / 2 + (perDay.length > 1 ? (i / (perDay.length - 1)) * span : 0) + Math.PI / 2;
      for (const [v, mat, off] of [[d.visits, cyanBar, -0.035], [d.site_views, violetBar, 0.035]] as const) {
        const h = 0.04 + 1.6 * (v / maxD);
        const bar = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, h, 0.06)), mat);
        bar.position.set(Math.cos(a + off) * barR, -1.1 + h / 2, Math.sin(a + off) * barR);
        bar.rotation.y = -a;
        bars.add(bar);
      }
    });
    const floor = new THREE.Mesh(track(new THREE.RingGeometry(barR - 0.12, barR + 0.12, 128)), track(new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.08, side: THREE.DoubleSide })));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.1;
    bars.add(floor);

    // ---- orbit rings and stars
    const orbitMat = track(new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.35 }));
    const orbits = [2.55, 2.85].map((r, i) => {
      const o = new THREE.Mesh(track(new THREE.TorusGeometry(r, 0.004, 6, 180)), orbitMat);
      o.rotation.set(Math.PI / 2 + (i ? 0.5 : -0.35), i ? 0.4 : -0.2, 0);
      world.add(o);
      return o;
    });
    const starPos: number[] = [];
    for (let i = 0; i < 900; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(18 + Math.random() * 40);
      starPos.push(v.x, v.y, v.z);
    }
    const starGeo = track(new THREE.BufferGeometry());
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
    scene.add(new THREE.Points(starGeo, track(new THREE.PointsMaterial({ color: 0xbfefff, size: 0.06, transparent: true, opacity: 0.7 }))));

    // ---- interaction
    let dragging = false, lastX = 0, spin = 0, velocity = 0;
    const down = (e: PointerEvent) => { dragging = true; lastX = e.clientX; renderer.domElement.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; velocity = dx * 0.005; spin += velocity; };
    const up = () => { dragging = false; };
    renderer.domElement.addEventListener("pointerdown", down);
    renderer.domElement.addEventListener("pointermove", move);
    renderer.domElement.addEventListener("pointerup", up);
    renderer.domElement.addEventListener("pointercancel", up);

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / Math.max(1, h);
      camera.position.z = w < 640 ? 12 : 9.5;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    let raf = 0;
    const clock = new THREE.Clock();
    const frame = () => {
      const t = clock.getElapsedTime();
      if (!dragging) { velocity *= 0.95; spin += velocity + (reduce ? 0 : 0.0018); }
      globe.rotation.y = spin;
      bars.rotation.y = reduce ? 0 : Math.sin(t * 0.1) * 0.08;
      orbits[0].rotation.z = t * 0.12;
      orbits[1].rotation.z = -t * 0.08;
      pulses.forEach((p, i) => {
        const k = ((t * 0.6 + i * 0.37) % 1);
        p.scale.setScalar(1 + k * 2.2);
        (p.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - k);
      });
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    frame();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", down);
      renderer.domElement.removeEventListener("pointermove", move);
      renderer.domElement.removeEventListener("pointerup", up);
      renderer.domElement.removeEventListener("pointercancel", up);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [countries, perDay]);

  return <div ref={host} className={className} role="img" aria-label="3D globe of where visitors came from, ringed by a bar for each day's visits" />;
}

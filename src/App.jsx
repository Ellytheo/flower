import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Compass,
  Flower2,
  Moon,
  Sun,
  Sunset,
  Trees,
  Volume2,
  VolumeX,
  Wind,
} from "lucide-react";
import GardenCanvas3D, { RADIAL_ZONES } from "./components/GardenCanvas3D";

const ALL_LAYERS_VISIBLE = {
  ground: true,
  flowers: true,
  environment: true,
  animation: true,
};

const DEFAULT_GRASS_COUNT = 9910000;
const DEFAULT_BLOOM_COUNT = 235;
const STORAGE_KEY_EXTRA_GRASS = "meadow3d_extra_grass";
const STORAGE_KEY_BLOOM = "meadow3d_bloom_count";

function readStoredCount(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= fallback ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function getCardinalLabel(deg) {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(deg / 45) % 8];
}

export default function App() {
  const [theme, setTheme] = useState("day");
  const [selectedSpecies, setSelectedSpecies] = useState("random");
  const [plantMode, setPlantMode] = useState("flowers");
  const [viewState, setViewState] = useState({
    angleDeg: 0,
    zoneId: RADIAL_ZONES[0].id,
    zoneName: RADIAL_ZONES[0].name,
  });
  const [bloomCount, setBloomCount] = useState(() =>
    readStoredCount(STORAGE_KEY_BLOOM, DEFAULT_BLOOM_COUNT)
  );
  const [grassCount, setGrassCount] = useState(DEFAULT_GRASS_COUNT);
  const [extraGrassCount, setExtraGrassCount] = useState(() =>
    readStoredCount(STORAGE_KEY_EXTRA_GRASS, 0)
  );
  const [soundOn, setSoundOn] = useState(false);
  const [layers, setLayers] = useState({
    ground: true,
    flowers: true,
    environment: true,
    animation: true,
  });

  const actionRef = useRef(null);
  const audioCtxRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_EXTRA_GRASS, String(extraGrassCount));
    } catch {
      // Ignore storage errors
    }
  }, [extraGrassCount]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_BLOOM, String(bloomCount));
    } catch {
      // Ignore storage errors
    }
  }, [bloomCount]);

  const handleViewChange = useCallback((next) => {
    setViewState(next);
  }, []);

  const handleGrassCountSync = () => {
    setGrassCount(DEFAULT_GRASS_COUNT);
  };

  const handleGrassAdded = (delta) => {
    setExtraGrassCount((prev) => prev + delta);
  };

  const handleBloomAdded = (delta) => {
    setBloomCount((prev) => prev + delta);
  };

  const playChime = () => {
    if (!soundOn) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume();
      const notes = [523.25, 587.33, 659.25, 783.99, 880.0];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(notes[Math.floor(Math.random() * notes.length)], ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.04, ctx.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.85);
    } catch {
      // Ignore audio errors
    }
  };

  const toggleLayer = (key) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <>
      {/* Top Navbar */}
      <header className="site-header">
        <a href="#layered-garden" className="brand">
          <Flower2 size={20} className="brand-mark" />
          <span>The Meadow 3D</span>
        </a>

        <nav className="nav-links" aria-label="Primary">
          <a href="#layered-garden">360° Botanical Garden</a>
        </nav>

        <div className="header-controls">
          <div className="time-switcher" role="group" aria-label="Time of day">
            <button
              type="button"
              className={`time-btn ${theme === "day" ? "active" : ""}`}
              onClick={() => setTheme("day")}
            >
              <Sun size={13} /> Day
            </button>
            <button
              type="button"
              className={`time-btn ${theme === "golden" ? "active" : ""}`}
              onClick={() => setTheme("golden")}
            >
              <Sunset size={13} /> Golden
            </button>
            <button
              type="button"
              className={`time-btn ${theme === "night" ? "active" : ""}`}
              onClick={() => setTheme("night")}
            >
              <Moon size={13} /> Night
            </button>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-pressed={soundOn}
            onClick={() => setSoundOn((v) => !v)}
            title="Toggle ambient chimes"
          >
            {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
        </div>
      </header>

      <main className="main-top-padded">
        {/* Interactive 360° 3D Botanical Garden */}
        <section id="layered-garden" className="layered-garden-section" style={{ paddingTop: 0 }}>
          <div className="garden-viewport-wrap" style={{ height: "calc(100vh - 72px)", borderTop: "none" }}>
            <GardenCanvas3D
              theme={theme}
              selectedSpecies={selectedSpecies}
              plantMode={plantMode}
              initialExtraGrass={extraGrassCount}
              layers={ALL_LAYERS_VISIBLE}
              onViewChange={handleViewChange}
              onBloomAdded={handleBloomAdded}
              onGrassCountSync={handleGrassCountSync}
              onGrassAdded={handleGrassAdded}
              externalActionRef={actionRef}
            />

            <div className="viewport-hud-top">
              <div className="viewport-sow-bar">
                <span className="picker-label">Click Mode:</span>
                <button
                  type="button"
                  className={`species-chip ${plantMode === "flowers" ? "active" : ""}`}
                  onClick={() => {
                    setSelectedSpecies("random");
                    setPlantMode("flowers");
                  }}
                >
                  Plant Flowers (Zone Mix)
                </button>
                <button
                  type="button"
                  className={`species-chip ${plantMode === "grass" ? "active" : ""}`}
                  onClick={() => setPlantMode("grass")}
                >
                  Plant Grass
                </button>

                <span className="hud-divider" aria-hidden="true" />

                <button
                  type="button"
                  className="species-chip"
                  onClick={() => {
                    actionRef.current?.sendGust();
                    playChime();
                  }}
                >
                  <Wind size={13} /> Send Breeze
                </button>

                <span className="hud-divider" aria-hidden="true" />

                <span className="hud-info-chip">
                  <Trees size={13} /> {viewState.zoneName}
                </span>
                <span className="hud-info-chip compass-pill" title="Current 360° heading">
                  <Compass size={13} /> <strong>{viewState.angleDeg}°</strong> {getCardinalLabel(viewState.angleDeg)}
                </span>
              </div>
            </div>

            {/* Touch-friendly mobile movement buttons (shown on mobile/touch devices) */}
            <div className="mobile-controls" aria-label="Mobile movement controls">
              <div className="mobile-dpad">
                <button
                  type="button"
                  className="pad-btn pad-up"
                  aria-label="Move forward"
                  onPointerDown={() => actionRef.current?.setMoveKey("forward", true)}
                  onPointerUp={() => actionRef.current?.setMoveKey("forward", false)}
                  onPointerLeave={() => actionRef.current?.setMoveKey("forward", false)}
                  onPointerCancel={() => actionRef.current?.setMoveKey("forward", false)}
                >
                  <ArrowUp size={20} />
                </button>
                <button
                  type="button"
                  className="pad-btn pad-left"
                  aria-label="Move left"
                  onPointerDown={() => actionRef.current?.setMoveKey("left", true)}
                  onPointerUp={() => actionRef.current?.setMoveKey("left", false)}
                  onPointerLeave={() => actionRef.current?.setMoveKey("left", false)}
                  onPointerCancel={() => actionRef.current?.setMoveKey("left", false)}
                >
                  <ArrowLeft size={20} />
                </button>
                <button
                  type="button"
                  className="pad-btn pad-right"
                  aria-label="Move right"
                  onPointerDown={() => actionRef.current?.setMoveKey("right", true)}
                  onPointerUp={() => actionRef.current?.setMoveKey("right", false)}
                  onPointerLeave={() => actionRef.current?.setMoveKey("right", false)}
                  onPointerCancel={() => actionRef.current?.setMoveKey("right", false)}
                >
                  <ArrowRight size={20} />
                </button>
                <button
                  type="button"
                  className="pad-btn pad-down"
                  aria-label="Move backward"
                  onPointerDown={() => actionRef.current?.setMoveKey("backward", true)}
                  onPointerUp={() => actionRef.current?.setMoveKey("backward", false)}
                  onPointerLeave={() => actionRef.current?.setMoveKey("backward", false)}
                  onPointerCancel={() => actionRef.current?.setMoveKey("backward", false)}
                >
                  <ArrowDown size={20} />
                </button>
              </div>

              <div className="mobile-height-pad">
                <button
                  type="button"
                  className="pad-btn"
                  aria-label="Move higher"
                  onPointerDown={() => actionRef.current?.setMoveKey("up", true)}
                  onPointerUp={() => actionRef.current?.setMoveKey("up", false)}
                  onPointerLeave={() => actionRef.current?.setMoveKey("up", false)}
                  onPointerCancel={() => actionRef.current?.setMoveKey("up", false)}
                >
                  <ChevronUp size={20} />
                </button>
                <button
                  type="button"
                  className="pad-btn"
                  aria-label="Crouch lower"
                  onPointerDown={() => actionRef.current?.setMoveKey("down", true)}
                  onPointerUp={() => actionRef.current?.setMoveKey("down", false)}
                  onPointerLeave={() => actionRef.current?.setMoveKey("down", false)}
                  onPointerCancel={() => actionRef.current?.setMoveKey("down", false)}
                >
                  <ChevronDown size={20} />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <p className="footer-brand">✿ The Meadow 3D — Layered React &amp; Three.js Botanical Garden</p>
          <p className="footer-note">Drag to look 360° &amp; up/down · WASD / Arrows to walk · Shift to sprint · Space/E rise · Q/C crouch · Click to plant zone mix.</p>
        </div>
      </footer>
    </>
  );
}

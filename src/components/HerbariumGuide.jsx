import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Search } from "lucide-react";
import { FLORA_CATALOG } from "../data/floraCatalog";
import { drawSpeciesPortrait2D } from "../three/flowerFactory";

function SpeciesPortrait({ spec }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (canvasRef.current) {
      drawSpeciesPortrait2D(canvasRef.current, spec);
    }
  }, [spec]);

  return (
    <div className={`flora-illustration ${spec.aquatic ? "pond-bg" : ""}`}>
      <canvas ref={canvasRef} className="flora-thumb" width={120} height={120} />
    </div>
  );
}

const FILTERS = [
  { id: "all", label: `All (${FLORA_CATALOG.length})` },
  { id: "meadow", label: "Meadow" },
  { id: "grove", label: "Magnolia Grove" },
  { id: "pond", label: "Pond Flowers" },
  { id: "woodland", label: "Woodland & Lilies" },
  { id: "garden", label: "Heritage Garden" },
];

export default function HerbariumGuide({ onPlantFromGuide }) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FLORA_CATALOG.filter((item) => {
      const matchZone = filter === "all" || item.zone === filter;
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.latin.toLowerCase().includes(q) ||
        item.zoneLabel.toLowerCase().includes(q);
      return matchZone && matchQuery;
    });
  }, [filter, query]);

  return (
    <section id="field-guide" className="field-guide">
      <div className="container">
        <div className="section-header">
          <p className="eyebrow">Botanical Herbarium</p>
          <h2>{FLORA_CATALOG.length} Realistic 3D Flora Species</h2>
          <p className="section-lead">
            Explore Magnolias, Lilies, Pond Flowers, Daisies, and 20+ other meadow, woodland, and heritage garden species. Click <strong>Plant</strong> to travel to its 3D habitat and bloom it live.
          </p>
        </div>

        <div className="guide-controls">
          <div className="filter-bar" role="group" aria-label="Filter flora by habitat">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`filter-btn ${filter === f.id ? "active" : ""}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="search-wrap">
            <Search size={16} className="search-icon" />
            <input
              type="search"
              className="flora-search"
              placeholder="Search magnolia, lily, lotus, daisy..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search flower species"
            />
          </div>
        </div>

        <div className="flora-grid">
          {filtered.map((item) => (
            <motion.article
              key={item.id}
              className="flora-card"
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.25 }}
            >
              <SpeciesPortrait spec={item} />
              <div className="flora-meta">
                <span>{item.zoneLabel}</span>
              </div>
              <h3>{item.name}</h3>
              <p className="flora-latin">{item.latin}</p>
              <p className="flora-desc">{item.description}</p>
              <div className="flora-footer">
                <span className="pollinator-tag">{item.pollinator}</span>
                <button
                  type="button"
                  className="plant-card-btn"
                  onClick={() => onPlantFromGuide(item)}
                >
                  <Plus size={14} /> Plant
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

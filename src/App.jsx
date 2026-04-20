import { useRef, useState, useEffect } from "react";
import { extractColors } from "./utils/extractColors";

const ColorBlindnessFilters = () => (
  <svg style={{ position: "absolute", width: 0, height: 0 }} aria-hidden="true">
    <defs>
      <filter id="protanopia">
        <feColorMatrix type="matrix" values="0.567, 0.433, 0, 0, 0  0.558, 0.442, 0, 0, 0  0, 0.242, 0.758, 0, 0  0, 0, 0, 1, 0" />
      </filter>
      <filter id="deuteranopia">
        <feColorMatrix type="matrix" values="0.625, 0.375, 0, 0, 0  0.7, 0.3, 0, 0, 0  0, 0.3, 0.7, 0, 0  0, 0, 0, 1, 0" />
      </filter>
      <filter id="tritanopia">
        <feColorMatrix type="matrix" values="0.95, 0.05, 0, 0, 0  0, 0.433, 0.567, 0, 0  0, 0.475, 0.525, 0, 0  0, 0, 0, 1, 0" />
      </filter>
      <filter id="achromatopsia">
        <feColorMatrix type="matrix" values="0.299, 0.587, 0.114, 0, 0  0.299, 0.587, 0.114, 0, 0  0.299, 0.587, 0.114, 0, 0  0, 0, 0, 1, 0" />
      </filter>
    </defs>
  </svg>
);

const DEMO_IMAGES = [
  "https://images.unsplash.com/photo-1490730141103-6cac27aaab94?w=400&q=80",
  "https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?w=400&q=80",
  "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?w=400&q=80",
  "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&q=80"
];

function getLuminance(hex) {
  if (!hex) return 0;
  let rgb = hex.replace("#", "").match(/\w\w/g)?.map(x => parseInt(x, 16) / 255);
  if (!rgb || rgb.length < 3) return 0;
  let a = rgb.map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function getContrastRatio(hex1, hex2) {
  let l1 = getLuminance(hex1) + 0.05;
  let l2 = getLuminance(hex2) + 0.05;
  let ratio = l1 / l2;
  if (l2 > l1) { ratio = 1 / ratio; }
  return ratio.toFixed(2);
}

function hexToHSL(H) {
  let r = 0, g = 0, b = 0;
  if (H.length === 4) {
    r = "0x" + H[1] + H[1];
    g = "0x" + H[2] + H[2];
    b = "0x" + H[3] + H[3];
  } else if (H.length === 7) {
    r = "0x" + H[1] + H[2];
    g = "0x" + H[3] + H[4];
    b = "0x" + H[5] + H[6];
  }
  r /= 255; g /= 255; b /= 255;
  let cmin = Math.min(r,g,b),
      cmax = Math.max(r,g,b),
      delta = cmax - cmin,
      h = 0, s = 0, l = 0;

  if (delta === 0) h = 0;
  else if (cmax === r) h = ((g - b) / delta) % 6;
  else if (cmax === g) h = (b - r) / delta + 2;
  else h = (r - g) / delta + 4;
  h = Math.round(h * 60);
  if (h < 0) h += 360;
  l = (cmax + cmin) / 2;
  s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
  s = +(s * 100).toFixed(1);
  l = +(l * 100).toFixed(1);
  return "hsl(" + h + ", " + s + "%, " + l + "%)";
}

function completeColor(hex) {
  let r = parseInt(hex.slice(1,3), 16) || 0;
  let g = parseInt(hex.slice(3,5), 16) || 0;
  let b = parseInt(hex.slice(5,7), 16) || 0;
  return {
    hex: hex.toUpperCase(),
    r, g, b,
    rgb: `rgb(${r}, ${g}, ${b})`,
    hslString: hexToHSL(hex),
    contrast: getLuminance(hex) > 0.179 ? "#000000" : "#ffffff",
    name: "Color"
  };
}

export default function App() {
  const inputRef = useRef(null);

  const [imageUrl, setImageUrl] = useState(null);
  const [colors, setColors] = useState([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [error, setError] = useState("");
  const [colorCount, setColorCount] = useState(6);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [colorFormat, setColorFormat] = useState("hex");

  // New State
  const [colorBlindMode, setColorBlindMode] = useState("none");
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState("gradient");
  
  const [contrastColor1, setContrastColor1] = useState(0);
  const [contrastColor2, setContrastColor2] = useState(1);

  // Load History & URL Params on Mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("palette_history");
      if (saved) setHistory(JSON.parse(saved));
      
      const params = new URLSearchParams(window.location.search);
      const urlColors = params.get("colors");
      if (urlColors) {
        const hexes = urlColors.split("-").map(c => "#" + c);
        const loadedColors = hexes.map(hex => completeColor(hex));
        setColors(loadedColors);
        fetchNames(loadedColors);
      }
    } catch (e) {
      console.error("Failed to load history", e);
    }
  }, []);

  // Sync to History
  useEffect(() => {
    if (colors.length > 0 && imageUrl) {
      const isAlreadyLatest = history.length > 0 && history[0].colors[0] === colors[0].hex && history[0].colors.length === colors.length;
      if (!isAlreadyLatest) {
        const newHistory = [{ id: Date.now(), colors: colors.map(c => c.hex) }, ...history].slice(0, 10);
        setHistory(newHistory);
        localStorage.setItem("palette_history", JSON.stringify(newHistory));
      }
      
      const hexes = colors.map(c => c.hex.replace("#", "")).join("-");
      const newurl = window.location.protocol + "//" + window.location.host + window.location.pathname + `?colors=${hexes}`;
      window.history.replaceState({path: newurl}, "", newurl);
    }
  }, [colors, imageUrl]);

  async function fetchNames(currentColors) {
    if (!currentColors || currentColors.length === 0) return;
    try {
      const hexes = currentColors.map(c => c.hex.replace("#", "")).join(",");
      const res = await fetch(`https://api.color.pizza/v1/?values=${hexes}`);
      const data = await res.json();
      
      setColors(prev => prev.map((c, i) => {
        if (c.hex.replace("#","").toLowerCase() === currentColors[i].hex.replace("#","").toLowerCase()) {
           return { ...c, name: data.colors[i]?.name || "Unknown" };
        }
        return c;
      }));
    } catch (e) {
      console.log("Color naming failed", e);
    }
  }

  function cleanupUrl(url) {
    if (url && url.startsWith("blob:")) URL.revokeObjectURL(url);
  }

  function clearAll() {
    setError("");
    cleanupUrl(imageUrl);
    setImageUrl(null);
    setColors([]);
    setCopiedIndex(null);
    window.history.replaceState({}, "", window.location.pathname);
  }

  async function handlePick(f) {
    setError("");
    if (!f) return;

    if (!f.type?.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }

    cleanupUrl(imageUrl);
    setColors([]);
    setCopiedIndex(null);

    const url = URL.createObjectURL(f);
    setImageUrl(url);

    await extractPalette(url);
  }

  async function handleLoadDemo(url) {
    setError("");
    cleanupUrl(imageUrl);
    setColors([]);
    setCopiedIndex(null);
    setImageUrl(url);
    await extractPalette(url);
  }

  function loadHistoryPalette(palette) {
    const loadedColors = palette.colors.map(hex => completeColor(hex));
    setColors(loadedColors);
    fetchNames(loadedColors);
    setImageUrl(null); // No image reference preserved
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function extractPalette(url) {
    setIsExtracting(true);
    setError("");

    try {
      const extracted = await extractColors(url, colorCount);
      setColors(extracted);
      fetchNames(extracted);
    } catch (e) {
      setError(e?.message || "Failed to extract colors.");
    } finally {
      setIsExtracting(false);
    }
  }

  async function handleReextract() {
    if (!imageUrl) return;
    await extractPalette(imageUrl);
  }

  function getColorValue(color) {
    switch (colorFormat) {
      case "rgb": return color.rgb;
      case "hsl": return color.hslString;
      default: return color.hex.toUpperCase();
    }
  }

  async function copyColor(value, index) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 1500);
    } catch {
      setError("Failed to copy to clipboard.");
    }
  }

  function onDrop(e) {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) handlePick(f);
  }

  function onDragOver(e) {
    e.preventDefault();
  }

  function handleColorTweak(index, newHex) {
    const updated = [...colors];
    const newColorObj = completeColor(newHex);
    newColorObj.name = updated[index].name;
    updated[index] = newColorObj;
    setColors(updated);
  }

  function exportCSS() {
    const cssVars = colors.map((c, i) => `  --color-${i + 1}: ${c.hex}; /* ${c.name} */`).join("\n");
    const code = `:root {\n${cssVars}\n}`;
    copyColor(code, "exportCSS");
  }

  function exportJSON() {
    const obj = colors.reduce((acc, c, i) => {
      acc[`color-${i+1}`] = c.hex;
      return acc;
    }, {});
    copyColor(JSON.stringify(obj, null, 2), "exportJSON");
  }

  const gradientCode = colors.length > 0 ? `linear-gradient(135deg, ${colors.map(c => c.hex).join(", ")})` : "";

  return (
    <div className="page">
      <ColorBlindnessFilters />
      
      <div className="shell">
        <header className="topbar">
          <div className="brand">
            <h1 className="title">Color Palette Extractor</h1>
            <p className="subtitle">Extract beautiful color palettes from any image.</p>
          </div>
        </header>

        <main className="grid" style={{ filter: colorBlindMode !== "none" ? `url(#${colorBlindMode})` : "none" }}>
          {/* LEFT - Image Upload & Settings */}
          <section className="card cardLeft">
            <div
              className={`drop ${imageUrl ? "hasFile" : ""}`}
              onDrop={onDrop}
              onDragOver={onDragOver}
              onClick={() => inputRef.current?.click()}
              role="button"
              tabIndex={0}
              aria-label="Upload image"
            >
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handlePick(e.target.files?.[0])}
              />

              {!imageUrl ? (
                <div className="dropInner">
                  <div className="dropIcon">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                      <circle cx="8.5" cy="8.5" r="1.5"/>
                      <polyline points="21 15 16 10 5 21"/>
                    </svg>
                  </div>
                  <div className="dropTitle">Drop an image</div>
                  <div className="dropHint">or click to browse</div>
                </div>
              ) : (
                <div className="previewThumb">
                  <img src={imageUrl} alt="Uploaded" className="thumbImg" crossOrigin="anonymous" />
                  <div className="thumbOverlay">
                    <button className="ghost small" onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}>
                      Change
                    </button>
                  </div>
                </div>
              )}
            </div>

            {!imageUrl && (
              <div className="demoSection">
                <div className="demoTitle">Try with a demo image</div>
                <div className="demoImages">
                  {DEMO_IMAGES.map((url, i) => (
                    <img 
                      key={i} src={url} alt="Demo" className="demoImg" crossOrigin="anonymous"
                      onClick={(e) => { e.stopPropagation(); handleLoadDemo(url); }} 
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="settings">
              <div className="row">
                <label className="label">
                  Number of colors <span className="muted">{colorCount}</span>
                </label>
                <input
                  className="range"
                  type="range"
                  min="3"
                  max="12"
                  step="1"
                  value={colorCount}
                  onChange={(e) => setColorCount(Number(e.target.value))}
                />
              </div>

              <div className="row">
                <label className="label">Color format</label>
                <div className="formatToggle">
                  <button className={`formatBtn ${colorFormat === "hex" ? "active" : ""}`} onClick={() => setColorFormat("hex")}>HEX</button>
                  <button className={`formatBtn ${colorFormat === "rgb" ? "active" : ""}`} onClick={() => setColorFormat("rgb")}>RGB</button>
                  <button className={`formatBtn ${colorFormat === "hsl" ? "active" : ""}`} onClick={() => setColorFormat("hsl")}>HSL</button>
                </div>
              </div>

              <div className="row">
                <label className="label">Color Blindness Simulation</label>
                <select className="dropdown" value={colorBlindMode} onChange={e => setColorBlindMode(e.target.value)}>
                  <option value="none">Normal Vision</option>
                  <option value="protanopia">Protanopia (Red-blind)</option>
                  <option value="deuteranopia">Deuteranopia (Green-blind)</option>
                  <option value="tritanopia">Tritanopia (Blue-blind)</option>
                  <option value="achromatopsia">Achromatopsia (Monochromacy)</option>
                </select>
              </div>

              <button className="primary extractBtn" onClick={handleReextract} disabled={!imageUrl || isExtracting}>
                {isExtracting ? "Extracting..." : "Re-extract Colors"}
              </button>

              {error && <div className="error">{error}</div>}
            </div>

            <div className="infoCard">
              Click any color to copy. Click the color area to tweak it manually.
            </div>
          </section>

          {/* RIGHT - Color Palette */}
          <section className="card cardRight">
            <div className="paletteHeader">
              <div className="sectionTitle">Palette</div>
              <div className="exportMenu">
                {colors.length > 0 && (
                  <>
                    <button className="ghost clearBtn" onClick={exportCSS}>
                      {copiedIndex === "exportCSS" ? "Copied!" : "CSS"}
                    </button>
                    <button className="ghost clearBtn" onClick={exportJSON}>
                      {copiedIndex === "exportJSON" ? "Copied!" : "JSON"}
                    </button>
                  </>
                )}
                <button className="ghost clearBtn" onClick={clearAll} disabled={!imageUrl && colors.length === 0}>
                  Clear
                </button>
              </div>
            </div>

            <div className="paletteArea">
              {colors.length === 0 ? (
                <div className="empty">
                  {isExtracting ? "Extracting colors..." : "Upload an image to extract colors"}
                </div>
              ) : (
                <div className="colorGrid">
                  {colors.map((color, index) => (
                    <div
                      key={index}
                      className="colorCard"
                      style={{ backgroundColor: color.hex, color: color.contrast }}
                    >
                      <input 
                        type="color" 
                        value={color.hex} 
                        onChange={e => handleColorTweak(index, e.target.value)}
                        className="colorPickerOverlay"
                        title="Tweak Color"
                      />
                      <div style={{ pointerEvents: "none" }}>
                        <div className="colorValue">{getColorValue(color)}</div>
                        <div className="colorMeta" style={{ opacity: 0.8 }}>{color.name}</div>
                      </div>
                      <button 
                        className="ghost small" 
                        style={{ position: 'absolute', right: '12px', top: '12px', background: 'rgba(0,0,0,0.2)', border: 'none', color: color.contrast, zIndex: 10, cursor: 'pointer', padding: '6px 10px', borderRadius: '8px', fontWeight: 'bold' }}
                        onClick={(e) => { e.stopPropagation(); copyColor(getColorValue(color), index); }}
                      >
                        {copiedIndex === index ? "Copied" : "Copy"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {colors.length > 0 && (
              <div className="paletteStrip">
                {colors.map((color, index) => (
                  <div key={index} className="stripColor" style={{ backgroundColor: color.hex }} title={color.hex} />
                ))}
              </div>
            )}
          </section>
        </main>

        {/* BOTTOM SECTION - Advanced Tools */}
        {colors.length > 0 && (
          <div className="bottomGrid">
            <section className="card" style={{ minHeight: 'auto' }}>
              <div className="tabsHeader">
                <button className={`tabBtn ${activeTab === 'gradient' ? 'active' : ''}`} onClick={() => setActiveTab('gradient')}>Gradient</button>
                <button className={`tabBtn ${activeTab === 'contrast' ? 'active' : ''}`} onClick={() => setActiveTab('contrast')}>Contrast Checker</button>
                <button className={`tabBtn ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>History</button>
              </div>

              {activeTab === 'gradient' && (
                <div>
                  <div className="gradientPreview" style={{ background: gradientCode }}></div>
                  <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '8px', alignItems: 'center'}}>
                    <div className="label">CSS Code</div>
                    <button className="ghost small" onClick={() => copyColor(`background: ${gradientCode};`, "grad")}>
                      {copiedIndex === "grad" ? "Copied!" : "Copy Code"}
                    </button>
                  </div>
                  <div className="codeBlock">background: {gradientCode};</div>
                </div>
              )}

              {activeTab === 'contrast' && (
                <div>
                  <p className="subtitle" style={{marginBottom: '16px'}}>Test if text is readable on a background color.</p>
                  <div className="contrastGrid">
                    <div className="contrastBox">
                      <label className="label">Background</label>
                      <select className="dropdown" value={contrastColor1} onChange={e => setContrastColor1(Number(e.target.value))}>
                        {colors.map((c, i) => <option key={i} value={i}>{c.name} ({c.hex})</option>)}
                      </select>
                    </div>
                    <div className="contrastBox">
                      <label className="label">Text Color</label>
                      <select className="dropdown" value={contrastColor2 >= colors.length ? colors.length - 1 : contrastColor2} onChange={e => setContrastColor2(Number(e.target.value))}>
                        {colors.map((c, i) => <option key={i} value={i}>{c.name} ({c.hex})</option>)}
                      </select>
                    </div>
                  </div>
                  
                  {(() => {
                    const idx1 = contrastColor1 >= colors.length ? 0 : contrastColor1;
                    const idx2 = contrastColor2 >= colors.length ? colors.length - 1 : contrastColor2;
                    const bg = colors[idx1]?.hex || "#ffffff";
                    const fg = colors[idx2]?.hex || "#000000";
                    const ratio = getContrastRatio(bg, fg);
                    const passesAA = ratio >= 4.5;
                    const passesAAA = ratio >= 7;
                    
                    return (
                      <div className={`contrastResult ${passesAA ? 'contrastPass' : 'contrastFail'}`} style={{ background: bg, color: fg }}>
                        <div className="contrastScore">{ratio}:1</div>
                        <div className="contrastLabel">
                          {passesAAA ? "Passes AAA (Great)" : passesAA ? "Passes AA (Good)" : "Fails (Poor Contrast)"}
                        </div>
                      </div>
                    )
                  })()}
                </div>
              )}

              {activeTab === 'history' && (
                <div>
                  {history.length === 0 ? (
                    <div className="empty" style={{minHeight: '100px'}}>No saved palettes yet.</div>
                  ) : (
                    <div className="historyGrid">
                      {history.map(item => (
                        <div key={item.id} className="historyItem" onClick={() => loadHistoryPalette(item)}>
                          <div className="historyStrip">
                            {item.colors.map((hex, i) => (
                              <div key={i} className="historyColor" style={{backgroundColor: hex}}></div>
                            ))}
                          </div>
                          <div style={{fontSize: '11px', color: 'var(--muted)', textAlign: 'center'}}>
                            {new Date(item.id).toLocaleDateString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        )}

        <footer className="credit">
          <a className="creditLink" href="https://github.com/adhi-debug" target="_blank" rel="noreferrer">
            Coded by @adhi-debug
          </a>
        </footer>
      </div>
    </div>
  );
}

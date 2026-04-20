# ColorCommand

An advanced web app to extract beautiful color palettes from any image, built with React and Vite. 
No signup. No API limits. Just clean, powerful extraction.

---

## Features

- **Drag & drop** or click to upload any image (or try the built-in demo images)
- Extract **3 to 12 colors** instantly using a smart median cut algorithm
- **CSS Gradient Generator**: Automatically generates beautiful CSS gradients using your extracted palette
- **WCAG Contrast Checker**: Test background and foreground combinations for accessibility compliance
- **Color Blindness Simulation**: Preview your palettes with native SVG filters (Protanopia, Deuteranopia, Tritanopia, Achromatopsia)
- **Palette History**: Your palettes are automatically saved to your browser so you never lose them
- **Export Tools**: One-click copy your palette as CSS variables or a JSON object
- **Shareable URLs**: Palettes generate a unique URL string so you can easily share them
- **Smart Color Naming**: Colors are automatically named (e.g., "Midnight Blue") via the Color Pizza API
- **Native Color Tweaking**: Click any extracted color card to fine-tune the hex code via your system's native color picker
- View colors in **HEX, RGB, or HSL** formats
- Fully responsive (mobile-friendly)

---

## Tech Stack

- React (Vite)
- Canvas API (for client-side color extraction)
- Vanilla CSS (No bulky frameworks)
- Color Pizza API (for automatic color naming)

---

## How It Works

1. Drop or select any image file (or click a demo image)
2. Colors are extracted locally using the Canvas API
3. The app automatically fetches the human-readable names for your colors
4. Use the bottom tabs to check contrast ratios, generate gradients, or view past palettes
5. Use the Export menu to grab the CSS or JSON code!

---

## Privacy

All image processing happens **locally in your browser**.
No image data is ever uploaded or sent to any server. Your photos remain 100% private.

---

## Installation

```bash
# Clone the repo
git clone https://github.com/adhi-debug/ColorCommand.git

# Go into the project directory
cd ColorCommand

# Install dependencies
npm install

# Run the local development server
npm run dev
```

---

Coded by [@adhi-debug](https://github.com/adhi-debug)

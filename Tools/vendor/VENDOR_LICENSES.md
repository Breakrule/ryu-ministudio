# Mini Studio Offline Vendor Licenses (`Tools/vendor/`)

Every file in `Tools/vendor/` is pre-verified for commercial YouTube YPP animation use and zero external CDN dependence during headless renders.

## Fonts (`Tools/vendor/fonts/`) — SIL Open Font License 1.1 (SIL OFL)
All 18 bundled font files are open-source SIL OFL 1.1 fonts (commercial video embedding permitted with zero royalties):
- `Plus Jakarta Sans` (500, 800)
- `Inter` (500, 600, 700) & `Inter Tight` (700, 800)
- `JetBrains Mono` (500)
- `Bebas Neue` & `Barlow Condensed` (600)
- `Poppins` (400, 600) & `Lora` (Variable Serif)
- `Pixelify Sans` (700)
- `Fredoka`, `Nunito`, `Baloo 2`, `Bungee`

## JavaScript Libraries (`Tools/vendor/js/`)
- **`three.module.js` + `three.core.js`** (`Three.js r188`): **MIT License** (https://github.com/mrdoob/three.js)
- **`gsap.min.js`** (`GSAP 3.15.1`): **GSAP Standard "No Charge" License** (free for commercial YouTube video/animation rendering; not for paid-wall multi-user web tools)

## Usage in Project HTML
Copy needed fonts/JS into `Project/<N>_project/src/vendor/` or serve from an importmap pointing to local relative copies so every render works 100% offline.

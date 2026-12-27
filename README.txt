Pelagia VR | 44acdfe
Unzip and publish the contents of dist on any HTTPS static host. Keep index.html at the web root alongside the other five files. No build is needed. For local preview run python -m http.server 8000 inside dist and open http://localhost:8000. For headset use open the HTTPS site in a WebXR browser.
Optional source rebuild from the extracted project directory with Node.js installed:
npm install three@0.175.0 esbuild
npx esbuild dive.js --bundle --minify --outfile=dist/app.js

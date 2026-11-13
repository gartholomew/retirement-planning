// PROTOTYPE, throw away. base './' so the build also works from a file path or an artifact host.
// Polling, because file events don't reach WSL from a Windows drive.
import { defineConfig } from 'vite';
export default defineConfig({ base: './', server: { watch: { usePolling: true, interval: 300 } } });

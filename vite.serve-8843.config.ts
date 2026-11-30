// LOCAL ONLY (not for commit): serve the built showcase on the tailnet for review.
// Same config as vite.config.ts plus the tailnet MagicDNS host in preview.allowedHosts.
import { mergeConfig } from 'vite';
import base from './vite.config';

export default mergeConfig(base, {
  preview: { host: '0.0.0.0', port: 8843, strictPort: true, allowedHosts: ['studio.taila30dc.ts.net', '.taila30dc.ts.net'] },
});

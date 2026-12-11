# wax-sync.app

Learn to match records by ear. No sync button. No shortcuts. Just listening, timing and the art of the pitch fader. Next.js App Router vinyl beatmatching tutorial and Web Audio practice simulator.

Run `npm install` then `npm run dev` and open http://localhost:3000.

For static deployment run `npm run build`; publish `out` to Cloudflare Pages (build command `npm run build`, root `/`, output `out`). Node 22 recommended. Commit the generated package-lock.json after installation. The audio simulator requires a browser supporting Web Audio and a user click to start. Progress is session-only. Production build has not been tested in this environment.

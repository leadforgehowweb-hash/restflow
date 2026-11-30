====================================================================
  HOWWEB LABS — RESTAURANT OS (USB + VERCEL CLOUD DEMO EDITION)
====================================================================

1) USB ME COPY AUR CHALANE KA TARIKA (OFFLINE / LOCAL WI-FI):
   - Poora "demo Howweb Labs" folder apni USB drive me copy kar lein.
   - Kisi bhi laptop/PC me USB lagayein:
     * Windows par: "START-DEMO-WINDOWS.bat" par double-click karein.
     * Mac / Linux par: terminal me "./START-DEMO-MAC-LINUX.sh" chalayein.
   - Agar us PC par pehle se Node.js install nahi hai to https://nodejs.org
     se 1 bar Node.js (LTS) install kar lein.
   - Software khud start ho kar browser me http://localhost:3000 khol dega.

2) GITHUB + VERCEL PAR LIVE SERVER DEPLOY KARNE KA TARIKA:
   - Step 1: Sirf "demo Howweb Labs" folder ka tamam code ek naye GitHub
     repository me push karein (or Vercel Root Directory = "demo Howweb Labs").
   - Step 2: Vercel.com -> "Add New Project" -> apna GitHub repo select
     karein aur Deploy dabayein ("vercel.json" aur "api/index.ts" pehle se
     ready hain).
   - Step 3 (IMPORTANT — Tamam Mobiles ki Live Sync ke liye):
     * Vercel Project -> "Storage" tab -> "Create Database" -> "Upstash Redis"
       (Free tier) add karke apne project se Connect kar dein.
     * Is se UPSTASH_REDIS_REST_URL aur UPSTASH_REDIS_REST_TOKEN khud add
       ho jayenge aur Guest Mobile, Waiter Mobile, Chef Mobile aur POS ek
       sath real-time data share karenge!
     * Env add karne ke baad Vercel par 1 bar "Redeploy" kar dein.

3) MOBILE PHONES PAR AUTO-SCAN (GUEST / WAITER / CHEF):
   - Laptop / TV screen par top bar me "Auto-Scan QRs" button dabayein.
   - Screen par 4 baray QR Codes khul jayen ge:
     1. Guest Mobile QR  -> Kisi bhi phone se scan karein (Menu, Order, WiFi, Game, Bill Pay)
     2. Waiter Mobile QR -> Scan karte hi auto-login + auto-hazri -> Live Table Alerts!
     3. Chef Mobile QR   -> Scan karte hi auto-login + auto-hazri -> Live Kitchen Orders!
     4. KDS Screen QR    -> Kitchen tablet / TV par scan karein.

4) DEMO DATA RESET:
   - Demo ke baad naya demo dikhane ke liye "Auto-Scan QRs" modal ke andar
     "Reset Demo Data" button dabayein — sab orders & tables fresh ho jayen ge.

5) NOTE (PRODUCTION VS DEMO):
   - Yeh Demo folder sirf live demo dikhane ke liye hai (passwords &
     device locks unlocked hain taake kisi bhi mobile par foran scan ho jaye).
   - Client ke system par install karte waqt main secured version use karein
     jisme Owner Master Passcode, Device Pairing Lock aur RBAC security ON hoti hai.
====================================================================

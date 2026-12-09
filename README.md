# A Little World Made Just for You

A **100% frontend** React + Vite + Tailwind CSS + Framer Motion + GSAP digital love letter with a completely neutral, ordinary name entrance screen.

---

## How the Two-Stage Experience Works

1. **Neutral Entrance (`NameGate`)**:
   - Anyone visiting the link sees only a clean, ordinary light-themed page titled **"Welcome"** asking for their name (`"Please enter your name to continue."`).
   - Zero romantic theme, zero stars, zero hearts, and zero hints about what is inside.
   - Wrong names see a plain message: `"Sorry, access isn't available for this name."`
2. **Unlocked Experience**:
   - Entering the accepted name (default `Siva`, trimmed and case-insensitive) transitions smoothly into the midnight starry night sky, optional procedural ambient piano music, `"Hey, Siva..."` welcome, 7-paragraph story, 5 unspoken thoughts, glowing moon & GSAP heart-light proposal reveal, and final respectful choices (WhatsApp link or taking time).

---

## Quick Start

### 1. Prerequisites
- **Node.js >= 20** and **npm**

### 2. Install & Run
```bash
npm run install:all
npm run dev
```
Open `http://localhost:5173`.

---

## Customizing the Accepted Name, Story, or WhatsApp Number

You have two simple options:

1. **Edit `client/src/config/letterConfig.js`** directly — all text, accepted name, display name, WhatsApp number, and messages live in one clean file.
2. **Use `client/.env`** (copy `.env.example` to `client/.env`):
   ```env
   VITE_ACCEPTED_NAME=Siva
   VITE_DISPLAY_NAME=Siva
   VITE_WHATSAPP_NUMBER=919360478741
   VITE_WHATSAPP_MESSAGE=Hi! I saw your website. I'd like to talk to you.
   ```

---

## Testing & Production Build

Run unit tests:
```bash
npm test
```

Build the static production site (`client/dist`):
```bash
npm run build
```

Preview the production build locally:
```bash
npm run preview
```

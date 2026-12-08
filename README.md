# SafePlate 🛡️

**Eat with confidence.**

**Try it live:** https://safeplate-ruby.vercel.app/

## What is it?

SafePlate is an app that reads food labels for you — and tells you if that food is actually safe for *your* allergies.

Take a photo of any ingredient list. In a few seconds, you get a simple answer:

- ✅ **SAFE** — nothing that hurts you is in there
- ⚠️ **CAUTION** — there's a "may contain traces" warning you should know about
- 🚫 **AVOID** — this food contains something you're allergic to

## Why do people need this?

Reading ingredient labels is honestly scary when you have allergies. Companies hide allergens behind fancy science words:

- "Sodium caseinate"? That's **milk**.
- "Arachis oil"? That's **peanut**.
- "Surimi"? That's **fish**.

Unless you have a chemistry degree, you can't catch these. And missing one could mean a hospital visit.

Plus, those tiny "may contain traces of..." warnings at the bottom? Super easy to miss. SafePlate never misses them.

## How does it work?

1. **Point your phone at the label** (or upload a photo, or just type the ingredients in)
2. **SafePlate reads it** — right on your phone, so your photo stays private
3. **You get your answer** — a big clear SAFE, CAUTION, or AVOID, with the risky ingredients highlighted right in the list

## The part we're most proud of

**We made sure SafePlate can never accidentally say "safe."**

Here's the thing — most scanning apps have a dangerous flaw. If the photo is blurry and the app can't read properly, it might miss the word "peanuts" and tell you the food is fine. For someone with a peanut allergy, that's terrifying.

We built SafePlate the opposite way:

- **Blurry photo?** SafePlate says "I can't read this clearly — retake the photo" instead of guessing.
- **It always double-checks** the whole ingredient list against your specific allergies.
- **The final answer comes from a strict checklist, not a feeling** — so it plays it safe, every single time.

And there's a friendly **AI assistant** you can ask follow-up questions like *"what is sodium caseinate?"* or *"why did this get flagged?"* — it explains things in plain words. But it's not allowed to change the verdict. If the scan said AVOID, it stays AVOID.

## Everything else it does

- **Remember your allergies** — pick from the common ones (peanuts, dairy, eggs, gluten...) or add your own
- **Keep your scan history** — so you can check what you scanned last week at the store
- **Works on your phone** — designed for one-handed use while shopping
- **Your data is private** — your allergy profile is yours, never shared with anyone

## For developers

Want to run it yourself or dig into the code?

```bash
git clone https://github.com/NotApel/safeplate-rebuild.git
cd safeplate-rebuild
npm install
cp .env.example .env.local   # add your Supabase + Gemini keys
npx supabase db push         # set up the database
npm run dev                  # http://localhost:3000
```

Built with Next.js 16, Supabase (Postgres + auth), Tesseract.js for on-device OCR, and Gemini — with the API key kept server-side. Tests included: `npx vitest run`.

## Try it

Add your allergies, then scan something in your kitchen that contains one of them. Watch it get flagged in red instantly — then ask the assistant why. 🥜🚫

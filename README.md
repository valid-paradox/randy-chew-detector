# Chew detector

A web page with one switch. It listens through the microphone and shows one of four levels, each with its own GIF. Audio is analyzed in the browser. It is never recorded or uploaded, and there is no server code.

## Run it

Needs Node.js 22 or newer.

    npm run dev     # local copy, address shown in the terminal
    npm test        # detector tests

Microphones only work on `https://` addresses or `localhost`.

## Deploy to Cloudflare

**From GitHub:** push this repo, then in the Cloudflare dashboard create a Workers application and import the repo. There is no build command. The deploy command is `npx wrangler deploy`. Later pushes deploy automatically.

**From your computer:** `npx wrangler login`, then `npm run deploy`.

The site's name comes from `name` in `wrangler.jsonc`.

## How detection works

`public/detector.js` looks for cracks and smacks above 1 kHz that have no pitch, measured against the room's background noise. Cracks close together count as one chew. Three or more chews, 0.35 to 1.7 seconds apart and not perfectly even, count as chewing. Voices are ignored, so talking and yelling stay at OK.

## Levels

The thresholds are fixed in `public/levels.js`, in dB above the room's background noise.

| Level | When | GIF |
|---|---|---|
| Quiet | Nothing but soft noise | `public/gifs/quiet.gif` |
| OK | Talking, other sounds, or faint chewing | `public/gifs/ok.gif` |
| Chomping | Chewing at 12 dB or more | `public/gifs/chomping.gif` |
| GOING RANDY | Chewing at 22 dB or more | `public/gifs/going-randy.gif` |

GOING RANDY also sets off a red warning light. Only chewing can reach the top two. If a GIF is missing, a drawn mouth shows instead.

## Known limits

- It can't tell whose mouth it is.
- Sipping, clicking, coughing, dripping water and ticking clocks can set it off.
- Single words with pauses, such as counting aloud, can sometimes set it off. Normal conversation did not in tests.
- Music, a noisy room or constant talking hides chewing.
- It has been tuned on synthetic chewing, not on recordings of people eating. Expect to adjust the numbers in `public/levels.js`.
- The screen has to stay on and the page open, especially on phones.

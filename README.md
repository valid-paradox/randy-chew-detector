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

`public/detector.js` looks for short bursts of unpitched sound above 1.5 kHz, measured against the room's background noise. Four or more bursts, 0.35 to 1.4 seconds apart and not perfectly even, count as chewing. Bursts next to a voice are ignored.

## Levels

The thresholds are fixed in `public/levels.js`, in dB above the room's background noise.

| Level | When | GIF |
|---|---|---|
| Quiet | Nothing but soft noise | `public/gifs/quiet.gif` |
| OK | Talking, other sounds, or faint chewing | `public/gifs/ok.gif` |
| Chomping | Chewing at 15 dB or more | `public/gifs/chomping.gif` |
| GOING RANDY | Chewing at 28 dB or more | `public/gifs/going-randy.gif` |

GOING RANDY also sets off a red warning light. Only chewing can reach the top two. If a GIF is missing, a drawn mouth shows instead.

## Known limits

- It can't tell whose mouth it is.
- Footsteps are the most common false alarm, then slow typing.
- Music, a noisy room or constant talking hides chewing.
- It has been tested on synthetic chewing, not on recordings of people eating. Expect to adjust the numbers in `public/levels.js`.
- The screen has to stay on and the page open, especially on phones.

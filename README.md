# Chew detector

A web page that listens through the microphone and alerts you when someone's chewing goes over a limit you set. Audio is analyzed in the browser. It is never recorded or uploaded, and there is no server code.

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

`public/detector.js` looks for short bursts of unpitched sound above 1.5 kHz, measured against the room's background noise. Four or more bursts, 0.35 to 1.4 seconds apart and not perfectly even, count as chewing. Bursts next to a voice are ignored. "Too loud" means the bursts' typical peak is over the limit, in dB above the room.

## Known limits

- It can't tell whose mouth it is.
- Footsteps are the most common false alarm, then slow typing.
- Music, a noisy room or constant talking hides chewing.
- It has been tested on synthetic chewing, not on recordings of people eating. Expect to adjust the limit and hearing settings.
- The screen has to stay on and the page open, especially on phones.

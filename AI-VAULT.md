# Automatic photo edits

Spot the Difference generates 6–8 localized edits per new round. It requests
photographic changes such as clothing colors, glasses removal, hairstyles and
shoes when those features are present. It also uses other objects to fill out
the requested count. Two boards receive different subsets of the edits.

## Run locally

Use Node.js 20 or newer. Set `OPENAI_API_KEY` in your shell environment, then run
`npm start` and open the address printed by the server. On macOS with zsh you
can enter the key without putting it in shell history.

```sh
read -s OPENAI_API_KEY
export OPENAI_API_KEY
npm start
```

The default image model is `gpt-image-2.5-sunburst` and the verification model
is `gpt-4.1`. Set `SPOT_IMAGE_MODEL` or `SPOT_VISION_MODEL` in the server
environment to use another compatible model. Your API project needs access
and billing enabled. Never put the key in HTML or browser JavaScript.

Choose a photo, then select New round or Generate vault. The confirmation
explains that the photo is sent to OpenAI and that API charges apply. Each
attempt makes an image edit and a vision verification request. Batch sizes
can incur substantial charges. Stop takes effect after the current request.
Rounds are saved in this browser's local storage database.

The verifier rejects rounds with fewer than the selected number of distinct
reported changes. A photo with few suitable features may fail verification.
AI can still introduce visual artifacts or misidentify a difference.

The GitHub Pages/static version cannot run this server. Use the local address
for AI generation. A hosted version would need an authenticated backend with
rate limits and a private API key. The included server binds to loopback only.

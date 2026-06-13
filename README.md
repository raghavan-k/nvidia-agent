# NVIDIA Integration Agents

**React Native + Expo SDK 54** starter project demonstrating integration with **NVIDIA AI Agents** and **NIM** (NVIDIA Inference Microservices).

This project was initialized with:

- `npx create-expo-app@latest . --template blank@sdk-54 --yes`
- Expo SDK 54 (`expo@~54.0.34`)
- React Native 0.81
- Preconfigured for NVIDIA's hosted inference endpoints (https://integrate.api.nvidia.com)

## Features

- 4 ready-to-use agent personas (Llama Assistant, Nemotron Reasoner, Code Expert, Agent Builder)
- Beautiful dark NVIDIA-themed UI (green #76B900 accents)
- Secure on-device storage of your NVIDIA API key via `expo-secure-store`
- Direct chat completion calls to NVIDIA models
- Easy to extend with tool calling, memory, RAG, or proxy backend

## Prerequisites

- Node 18+
- Expo Go app (for dev client testing) or development builds
- NVIDIA account + API key (free tier available)

## Get an NVIDIA API Key

1. Visit [https://build.nvidia.com/](https://build.nvidia.com/)
2. Sign in with your NVIDIA account (or create one)
3. Generate an API key (starts with `nvapi-...`)
4. Copy it — you will paste it into the app

> **Security note**: This starter calls the NVIDIA API directly from the mobile client (demo only).  
> For real apps, always proxy requests through your own authenticated backend.

## Setup & Run

```bash
# From this directory (~\nvidia\grok\nvidia\2)

# 1. Install dependencies (already done during init)
npm install

# 2. Install the secure store module (if not present)
npx expo install expo-secure-store

# 3. Start the dev server
npx expo start
```

- Press `a` for Android emulator, `i` for iOS simulator, or scan QR with Expo Go.
- Web is also supported (`w`).

## Using the App

1. Open **Settings** section at the bottom.
2. Paste your `nvapi-...` key and tap **Save Key Securely**.
3. Select an Agent from the horizontal pills.
4. Type a message and tap **Send**.
5. Enjoy responses powered by NVIDIA models.

Clear chat with the small "Clear" button. Change agents at any time (conversation resets for the new persona).

## Project Structure (after init)

```
.
├── App.js                 # Main demo app + chat + agent logic
├── app.json               # Expo config (name, slug, plugins, etc.)
├── package.json
├── assets/
├── .env.example
├── README.md
└── ...
```

## Extending for Real Agentic Use Cases

This starter uses simple chat completions. To build production-grade agents:

- Add **tool calling** / function calling (many NVIDIA models support it)
- Use a backend (Node/FastAPI) + LangGraph / NeMo Agent Toolkit / NVIDIA Blueprints
- Add retrieval (vector search) or memory (conversation summary + RAG)
- Deploy your own NIM microservice and point the client at your URL
- Add multimodal (vision) by sending base64 images when the model supports it
- Use `expo-camera`, `expo-image-picker`, `expo-speech` etc. for rich mobile agents

Useful NVIDIA resources:
- https://docs.nvidia.com/nim/
- https://build.nvidia.com/
- NVIDIA NeMo, NIM, and Agent Blueprints

## Scripts

| Script          | Description                  |
|-----------------|------------------------------|
| `npm start`     | Start Expo dev server        |
| `npm run android` | Launch on Android          |
| `npm run ios`   | Launch on iOS                |
| `npm run web`   | Launch in browser            |

## Notes

- The folder name in this workspace is `2` because of the parent `nvidia/grok/nvidia/` layout used for experiments.
- The published app name/slug is `nvidia-integration-agents`.
- The template used the `blank@sdk-54` variant to pin Expo SDK 54 explicitly.

Built as part of NVIDIA + Grok integration exploration.
## License

MIT (example / starter)

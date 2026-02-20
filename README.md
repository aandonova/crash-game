# Crash Game — Angular Implementation

A real-time crash game built with Angular 17, SignalR, and a sleek dark arcade aesthetic.

## Features

- 🎮 Real-time multiplier updates via SignalR WebSocket
- 💰 Place Bet / Cash Out flow with server confirmation
- 📡 Automatic reconnection handling with exponential backoff
- 🔴 Connection status banner (connecting / reconnecting / disconnected)
- 📊 Round history with color-coded crash multipliers
- 🎨 Dark retro-futuristic UI with Orbitron font

## Project Structure

```
src/ 
├── app/
│   ├── components/
│   │   ├── multiplier-display/   # Animated multiplier with phase styling
│   │   ├── bet-controls/         # Place Bet / Cashout button with states
│   │   ├── connection-status/    # Network status banner + reconnect
│   │   └── round-history/        # Recent crash history chips
│   ├── models/
│   │   └── game.models.ts        # All interfaces & enums
│   ├── services/
│   │   ├── signalr.service.ts    # SignalR hub connection & messages
│   │   ├── game-api.service.ts   # HTTP API for bet placement & cashout
│   │   └── game.service.ts       # Central game state management
│   └── app.component.ts
├── styles.scss                   # Global CSS variables & animations
└── index.html
```

## Setup & Run

### 1. Install dependencies

```bash
npm install
```

This installs Angular 17 and `@microsoft/signalr`.

### 2. Start development server

```bash
npm start
```

Open [http://localhost:4200](http://localhost:4200)

### 3. Build for production

```bash
npm run build
``` 

## Game Flow

| Round State | UI |
|---|---|
| `RoundCreated (200)` | **BETTING PHASE** — Place Bet button active |
| `RoundRunning (210)` | **MULTIPLIER CLIMBING** — Cash Out button active |
| `RoundFinished (220)` | **CRASHED** — Shows crash multiplier, awaits next round |
| `RoundRecovered (230)` | **RECONNECTED** — Recovers mid-round state |

## Architecture

### SignalR Flow

1. Connect to `https://rlgl-dev.bluecroco.com/hubs/1.0/transactions` with Bearer token
2. Subscribe to `roundUpdate` → drives phase transitions
3. Subscribe to `creditResult` → confirms bet placement, updates balance
4. Subscribe to `debitResult` → confirms cashout, updates balance

### Bet Flow

1. User clicks **Place Bet** during `RoundCreated` phase
2. POST to `/request-place-bet` → HTTP 200 = server received
3. `creditResult` via SignalR = bet confirmed, `betReferenceId` stored
4. User clicks **Cash Out** during `RoundRunning` phase  
5. POST to `/request-cashout-bet` with `betReferenceId`
6. `debitResult` via SignalR = cashout confirmed, new balance shown

### Reconnect Handling

- SignalR `.withAutomaticReconnect()` with exponential backoff (1s → 2s → 4s → ... → 30s max)
- Manual reconnect button shown when fully disconnected
- Connection state banner: `connecting` | `reconnecting` | `disconnected`

## Configuration

Session token and API URLs are in:
- `src/app/services/signalr.service.ts` — `SESSION_TOKEN`, `HUB_URL`
- `src/app/services/game-api.service.ts` — `SESSION_TOKEN`, `BASE_URL`

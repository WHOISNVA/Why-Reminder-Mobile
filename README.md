# WhyReminder Mobile

Expo React Native client for [WhyReminderMD](../WhyReminderMD). Replaces the whiteboard with a Tinder-style swipe deck (right = next, left = previous). Program, Struggling, and auth match the web app and talk to the same Express API.

## Setup

1. Start the API from WhyReminderMD (`npm run dev`, port **5000**).
2. In this folder:

```bash
cp .env.example .env
npm install
npx expo start
```

### `EXPO_PUBLIC_API_URL`

| Where you run the app | Value |
|---|---|
| iOS Simulator / web | `http://localhost:5000` |
| Android emulator | `http://10.0.2.2:5000` |
| Physical device | `http://YOUR_LAN_IP:5000` (Mac/PC must allow the port) |

If unset, the app tries to infer your machine IP from Expo’s host URI and still targets port `5000`.

## Auth / cookies

React Native cannot read `Set-Cookie`. WhyReminderMD mirrors the session onto `X-Session-Cookie`; this app stores it (SecureStore) and sends it back on later requests. CORS is enabled on the API for Expo origins.

## Screens

- **Swipe** — reminder cards; browse-only deck; create / edit / delete; search & categories in the menu
- **Program** — MEMORY / SOUL / SKILL / PLAN with Write vs Talk (AI)
- **I'm struggling** — grounding + optional AI moment + support contact

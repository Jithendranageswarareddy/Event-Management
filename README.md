# Responsive Event Website

Responsive event discovery app built with React, TypeScript, and Vite. It meets the assignment requirements for signup/login authentication, session persistence, recommended events with horizontal scrolling, and lazy-loaded upcoming events.

## Project Overview

- Signup and login screens with client-side validation.
- Session persistence through `localStorage`.
- Protected events page with redirect-based auth flow.
- Recommended events fetched from the provided API and looped in a horizontally scrollable strip.
- Upcoming events fetched page by page with intersection-observer based lazy loading.
- Responsive layout tuned for desktop and mobile screens.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Add your Azure function code for the event API in a local `.env.local` file:

```bash
VITE_EVENTS_API_CODE=your-azure-function-code-here
```

3. Start the development server:

```bash
npm run dev
```

4. Build for production:

```bash
npm run build
```

## Design And Technical Decisions

- The app uses Inter as requested, along with the required color palette and border treatment.
- The hero uses the provided banner image link so the layout matches the assignment reference.
- Authentication is handled on the client to keep the assignment demo focused on UX and routing behavior.
- Upcoming events use an `IntersectionObserver` sentinel so the next page is requested only when the user reaches the end of the list.
- Recommended events support native horizontal scrolling on touch and desktop devices.

## Notes

- The API key is read from `VITE_EVENTS_API_CODE`, so the repository remains secret-free.
- User accounts and sessions are stored locally in the browser for the demo.

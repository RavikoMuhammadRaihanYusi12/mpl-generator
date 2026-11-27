# Product Requirements Document (PRD)
## MPL ID & M-Series Match Score Simulator (Desktop App)

---

### 1. Document Overview
* **Product Name:** MPL ID Career & Tournament Simulator
* **Platform:** Desktop Application (Powered by Wails, Go, Next.js, Framer Motion, GSAP, and SQLite)
* **Target Audience:** Esport enthusiasts, Mobile Legends fans, and simulation game players.
* **Document Version:** 1.0.0
* **Status:** Draft / Ready for Development

---

### 2. Executive Summary & Product Vision
The **MPL ID Match Score Simulator** is a rich desktop application that immerses users in a professional Mobile Legends: Bang Bang esports career. Users create their own custom team and compete in a simulated MPL Indonesia environment, progressing from the Regular Season through high-stakes Playoffs, with the ultimate goal of securing a coveted M-Series qualification ticket. 

The application blends robust backend tournament logic (modeled accurately after Liquipedia standards) with a high-performance, polished desktop user interface featuring smooth transitions and cinematic animations.

---

### 3. Tech Stack Architecture
* **Core Framework / Wrapper:** Wails (Go-based desktop bridge for native performance and small bundle size).
* **Backend:** Go (Golang) handling tournament simulation logic, state management, bracket generation, and auto-simulations.
* **Database:** SQLite (local persistent storage for user profiles, match histories, team stats, and multi-season tracking).
* **Frontend:** Next.js (React framework configured for static/SPA export inside Wails WebView).
* **Styling & Animation:** Tailwind CSS, Framer Motion (for layout transitions, modals, and UI states), and GSAP (for complex timelines, match reveals, and M-Series ticket celebration animations).

---

### 4. User Flow & Key Features

#### Phase 1: Onboarding & Welcome
* **Welcome Screen:** Engaging introductory greeting explaining the nature of the application (an MPL ID professional league simulation).
* **Team Creation:** User inputs a custom team name and optionally uploads/selects a custom team logo image.
* **Opponent Initialization:** The system initializes 7 preset professional opponent teams:
  * ONIC ID (Fnatic ONIC)
  * Alter Ego
  * Geek Fam ID
  * Team Liquid ID
  * Team Falcons
  * Team Vitality
  * Evos ID
  * *(Total 8 teams including the user's team for the Regular Season).*

#### Phase 2: Dashboard, History, & Multi-Season System
* **Main Dashboard:** Displays current standings (Live Standings table), team statistics (Win-Loss record, Net Game Wins), and next match indicators.
* **History Match:** Comprehensive log of past match results across the current season.
* **Multi-Season Support:** Once a season concludes (including Playoffs and Grand Finals), users can advance to the next season, preserving legacy data and career history.

#### Phase 3: Tournament Format & Rules (Liquipedia Standard)
1. **Regular Season (Double Round Robin):**
   * Each team plays every other team twice (Home and Away).
   * Match format: **Best of 3 (Bo3)**.
   * Top 6 teams advance to Playoffs; bottom 2 teams are eliminated.
2. **Playoffs (Hybrid Double Elimination):**
   * **Upper Bracket Semifinals:** Ranks 1 and 2 start here (with a safety net).
   * **Play-In / Round 1:** Ranks 3 through 6 face off in a single-elimination context.
   * **Lower Bracket:** Teams dropping from Upper Bracket fight for survival.
   * **Series Format:** Bo5 for standard bracket matches; **Bo7** for the Grand Final.
3. **M-Series Qualification Slots (2 Slots):**
   * Secured by the **Grand Finalists** (Winner and Runner-up) or determined via the **Lower Bracket Final** depending on bracket progression matching Liquipedia rules (Top 2 teams qualify for the world championship).

#### Phase 4: Match Execution & Simulation Loop
* **Contextual Notifications:** Before every match, a notification modal provides details on the upcoming opponent, stakes, and next steps.
* **User Match Input:** When it's the user's turn, they manually input the match outcome (win/loss per game within the Bo3/Bo5/Bo7 series).
* **AI Match Generation:** Matches not involving the user are automatically and randomly simulated by the Go backend based on realistic win-rate probabilities and standings data.

#### Phase 5: M-Series Qualification & Celebration
* **Victory Alert:** If the user qualifies for the M-Series (reaching Grand Finals / Lower Bracket Final), a special celebratory alert triggers.
* **Interactive Ticket Showcase:** A cinematic GSAP/Framer Motion-powered presentation displaying a customized, high-end "M-Series Ticket" featuring the user's team name and logo.

---

### 5. Database Schema Requirements (SQLite)

* **`teams` table:**
  * `id` (INTEGER, PK)
  * `name` (TEXT)
  * `logo_url` (TEXT)
  * `is_user` (BOOLEAN)
* **`seasons` table:**
  * `id` (INTEGER, PK)
  * `season_number` (INTEGER)
  * `status` (TEXT: 'REGULAR', 'PLAYOFFS', 'FINISHED')
* **`matches` table:**
  * `id` (INTEGER, PK)
  * `season_id` (INTEGER, FK)
  * `stage` (TEXT: 'REGULAR', 'PLAY_IN', 'UPPER', 'LOWER', 'GRAND_FINAL')
  * `team_a_id` (INTEGER, FK)
  * `team_b_id` (INTEGER, FK)
  * `score_a` (INTEGER)
  * `score_b` (INTEGER)
  * `winner_id` (INTEGER, FK)
  * `is_completed` (BOOLEAN)

---

### 6. Non-Functional Requirements
* **Performance:** Smooth 60 FPS animations via Framer Motion/GSAP and instantaneous local SQLite queries handled natively by Go.
* **Offline First:** Fully functional offline desktop app without requiring external cloud servers.
* **Responsiveness:** Designed explicitly for fixed desktop window sizes with high fidelity UI styling.

---

### 7. Future Scope / Phase 2 Ideas
* Transfer market / Player roster management (buying/selling pro players).
* Coach drafting mini-game during matches.
* Hall of Fame archive for multi-season championship history.
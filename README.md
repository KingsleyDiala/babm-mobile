# BA Fahrschule Mobile App

Mobile application for BA Fahrschule (German driving school) built with Expo and React Native.

## Features

- **Dual User Modes**: Student and Instructor interfaces
- **Lesson Booking**: Instructors create slots, students request, instructors approve
- **Schedule Management**: Calendar views and availability management
- **Progress Tracking**: Student learning progress and lesson history
- **Multilingual**: German (primary) and English support
- **Biometric Authentication**: Secure login with fingerprint/face
- **Push Notifications**: Real-time updates for bookings and reminders

## Tech Stack

- **Framework**: Expo SDK 54 with React Native
- **Routing**: Expo Router (file-based)
- **Language**: TypeScript (strict mode)
- **State Management**: Jotai (local) + TanStack Query (server)
- **Forms**: React Hook Form + Zod
- **Styling**: React Native StyleSheet + Custom Design System
- **i18n**: i18n-js with expo-localization

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm 8+
- Expo CLI
- iOS Simulator (macOS) or Android Emulator

### Installation

```bash
# Clone the repository
git clone https://github.com/KingsleyDiala/babm-mobile.git
cd babm-mobile

# Install dependencies
pnpm install

# Start the development server
pnpm start
```

### Running on Devices

```bash
# iOS Simulator
pnpm ios

# Android Emulator
pnpm android

# Expo Go (scan QR code)
pnpm start
```

## Project Structure

```
babm-mobile/
├── app/                    # Expo Router pages
│   ├── (auth)/            # Authentication screens
│   ├── (student)/         # Student tab navigator
│   ├── (instructor)/      # Instructor tab navigator
│   ├── _layout.tsx        # Root layout
│   └── index.tsx          # Entry (user type selection)
├── src/
│   ├── api/               # API client & token management
│   ├── components/
│   │   └── ui/            # Reusable UI components
│   ├── hooks/             # Custom React hooks
│   ├── i18n/              # Translations (de/en)
│   ├── services/          # Business logic services
│   ├── store/             # Jotai atoms (state)
│   ├── theme/             # Design system tokens
│   ├── types/             # TypeScript definitions
│   └── utils/             # Utility functions
├── docs/                  # Documentation
└── assets/                # Static assets
```

## Documentation

- [UI Components](docs/COMPONENTS.md) - Button, Card, Input, Avatar, Badge, etc.
- [Custom Hooks](docs/HOOKS.md) - useAuth, useTheme, useTranslation
- [Utilities](docs/UTILITIES.md) - Date, string, and validation helpers
- [Theme & Design System](docs/THEME.md) - Colors, typography, spacing

## Available Scripts

```bash
# Development
pnpm start              # Start Expo dev server
pnpm ios                # Run on iOS simulator
pnpm android            # Run on Android emulator

# Code Quality
pnpm lint               # Run ESLint
pnpm lint:fix           # Fix ESLint issues
pnpm format             # Run Prettier
pnpm typecheck          # TypeScript check
pnpm code-quality       # Run all checks

# Testing
pnpm test               # Run Jest tests
pnpm test:watch         # Watch mode
```

## Code Style

- **Formatting**: Prettier (2 spaces, semicolons, double quotes)
- **Linting**: ESLint with TypeScript rules
- **Commits**: Pre-commit hooks via Husky

### Naming Conventions

| Type       | Convention      | Example            |
| ---------- | --------------- | ------------------ |
| Files      | kebab-case      | `user-profile.tsx` |
| Components | PascalCase      | `UserProfile`      |
| Functions  | camelCase       | `getUserById`      |
| Types      | PascalCase      | `UserResponse`     |
| Constants  | SCREAMING_SNAKE | `API_BASE_URL`     |

## Branch Strategy

- `main` - Production-ready code (reviewed only)
- `develop` - Development branch (active work)
- `feature/*` - Feature branches

## Contributing

1. Create a feature branch from `develop`
2. Make changes and test thoroughly
3. Run `pnpm code-quality` before committing
4. Create a pull request to `develop`

## License

Private - BA Fahrschule

# 🛠️ Jules Bug Fixer

Autonomous, serial bug fixing for your GitHub projects using **Gemini-CLI** and **Jules**.

## 🚀 Features

- **Autonomous Troubleshooting**: Simply paste a bug description or screenshot. The system handles the rest.
- **Gemini-Refined Specs**: Automatically analyzes bug reports and images to create high-quality Technical Specifications before fixing.
- **Serial Execution Queue**: Processes bugs one-by-one to ensure stability and avoid resource contention.
- **State Persistence**: A reliable `queue.json` backend ensures your tasks survive server restarts.
- **Premium UI**: A modern, glassmorphism-inspired interface built with Next.js and Tailwind CSS.

## 🛠️ Tech Stack

- **Frontend**: Next.js 15 (App Router), Tailwind CSS, Lucide React.
- **Backend Queue**: Node.js serial task manager with JSON persistence.
- **AI Core**: `gemini-cli` for multimodal analysis and `jules` for autonomous coding.

## 📋 Prerequisites

Ensure you have the following installed and authenticated:
- [jules](https://github.com/google-deepmind/jules)
- [gemini-cli](https://github.com/google-gemini/gemini-cli)

## 🏗️ Getting Started

1. **Clone the repository**:
   ```bash
   git clone https://github.com/shanghai1707/jules-bug-fixer.git
   cd jules-bug-fixer
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```

4. **Start fixing**: Open `http://localhost:3000` and paste your first bug!

## ⚙️ Configuration

The target repository is currently configured in `src/lib/queue.ts`. By default, it targets the `card` project.

## 📄 License

MIT

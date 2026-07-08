# Ghostwriter 👻

**Ghostwriter** is an AI-powered codebase narrator. It scans your project directory, analyzes the code architecture, determines dependencies, and generates a clean, readable narrative walkthrough of your codebase.

With a minimalist UI and a focus on clarity, Ghostwriter helps new developers onboard quickly by providing plain-English explanations of what each file does, how it connects to others, and its overall role in the system.

---

## Features

- **Codebase Scanning**: Automatically maps your project's file tree and dependencies.
- **Role Detection**: Infers the purpose of files (e.g., Router, Controller, Component, Utility) based on patterns and content.
- **Narrative Generation**: Turns dry dependency graphs into readable prose explaining the architecture.
- **Interactive UI**: A sleek, dark-mode, minimalist React frontend to explore the analysis.
- **Dependency Graph**: A visual map of how your files connect and rely on each other.

---

## Getting Started (Local Development)

### Prerequisites
- Node.js (v18+ recommended)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/Ay-tech89/Ghostwriter.git
   cd Ghostwriter
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the frontend UI:
   ```bash
   npm run frontend:build
   ```

### Usage

1. **Scan a project directory** (this generates the `analysis.json` data):
   ```bash
   # Run the scanner on the current directory
   npx ghostwriter scan .
   
   # Or scan a specific path
   npx ghostwriter scan /path/to/your/project
   ```

2. **Start the local server & UI**:
   ```bash
   npm run dev
   ```

3. Open your browser to `http://localhost:3000` to view the narrative walkthrough of the scanned codebase.

---

## Deployment (Vercel)

Ghostwriter is fully configured to be deployed on [Vercel](https://vercel.com).

Because Vercel's serverless environment cannot scan your local hard drive, the deployment acts as a **Viewer** for pre-scanned data.

### How to deploy:

1. Run a scan locally on the codebase you want to showcase:
   ```bash
   npx ghostwriter scan .
   ```
2. Make sure the generated `.ghostwriter/analysis.json` file is committed to your repository.
3. Push your repository to GitHub.
4. Import the repository in your Vercel Dashboard. Vercel will automatically detect the settings in `vercel.json` and build the frontend. The `api/` serverless functions will serve your pre-scanned `.ghostwriter/analysis.json` data to the UI.

---

## Project Structure

- `/cli`: The core scanning, analysis, and narration engine.
- `/frontend`: The minimalist React web interface (Vite + React).
- `/server`: Local Express server for serving the UI and handling live re-scans.
- `/api`: Serverless functions for Vercel deployment compatibility.

---

## License
MIT

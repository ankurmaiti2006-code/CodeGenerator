# CodeGenerator ⚡

A clean, modern web application that turns natural language English prompts into production-quality code using ultra-fast AI.

---

## 🚀 Quick Start (How to Run)

### 1. Install Dependencies
```bash
npm install
```

### 2. Add your Groq API Key
Open [`.env`](.env) in the project root:
```env
GROQ_API_KEY=gsk_...
```
> Get a free API key instantly at [console.groq.com/keys](https://console.groq.com/keys). Groq is completely free, blazingly fast (~400 tokens/sec), and has no high-demand 503 limits.

*(You can also use a `GEMINI_API_KEY` if preferred; Groq takes priority if both are set).*

### 3. Start the Project
```bash
npm run dev
```

Open your browser and navigate to:
👉 **http://localhost:3000**

---

## 🛠️ Features

- **Multi-Language Generation**: Python (default), JavaScript, TypeScript, Java, C++, C, SQL, and Go.
- **Production-Ready Code**: Generates clean code with error handling, comments, and structure.
- **Dependencies & Install Command**: Displays external libraries needed with a one-click copy install command (`pip install ...`, `npm install ...`, etc.).
- **Code Editor Panel**: Syntax highlighting, line numbers, one-click copy to clipboard, and file download.
- **Light & Dark Theme**: Sleek indigo & navy aesthetic with auto-detection and manual toggle.

---

## 📦 Build for Production

```bash
npm run build
```

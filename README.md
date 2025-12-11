# Signature Engine

Signature Engine is a robust full-stack application designed to facilitate the injection of various fields—such as signatures, text, dates, images, and radio buttons—into PDF documents. It features a modern, interactive React frontend for visual editing and a Node.js backend for secure PDF processing and audit logging.

## 🚀 Features

-   **Visual PDF Editor**: Interactive, drag-and-drop interface to place fields directly onto PDF pages.
-   **Multiple Field Types**:
    -   **Signature**: Upload and place signature images.
    -   **Text**: Add custom text annotations.
    -   **Date**: Insert date fields (defaults to current date).
    -   **Image**: Place arbitrary images (e.g., stamps, logos).
    -   **Radio**: Add interactive-looking radio buttons.
-   **Field Management**:
    -   **Drag & Drop**: Easily move fields around.
    -   **Resize**: Adjustable field dimensions.
    -   **Edit & Delete**: Select any field to modify its properties or remove it.
-   **Live Preview**: Preview exactly how the document will look before signing.
-   **Secure Signing**: Backend processing ensures fields are embedded as native PDF elements / images.
-   **Audit Trail**: Every signed document generates an SHA-256 hash and transaction log stored in SQLite.

## 🛠️ Tech Stack

### Frontend
-   **React 18** (Vite): Fast, modern UI library.
-   **React-PDF**: For rendering PDF pages in the browser.
-   **React-Draggable & React-Resizable**: For interactive field manipulation.
-   **Lucide React**: For beautiful iconography.
-   **CSS**: Vanilla CSS for custom, collision-free styling.

### Backend
-   **Node.js & Express**: API server for handling file uploads and signing requests.
-   **PDF-Lib**: Powerful library for modifying PDF documents programmatically.
-   **SQLite**: Lightweight database for storing audit logs (signatures, timestamps, file hashes).

## 📦 Installation & Setup

### Prerequisites
-   Node.js (v16+ recommended)
-   npm (Node Package Manager)

### 1. Clone the Repository
```bash
git clone https://github.com/Heerav04/signature-Engine.git
cd signature-Engine
```

### 2. Setup Backend
```bash
cd server
npm install
node index.js
```
*The server will start on `http://localhost:3000`.*
*It will automatically initialize the `audit.sqlite` database.*

### 3. Setup Frontend
Open a new terminal window:
```bash
cd client
npm install
npm run dev
```
*The client will start on `http://localhost:5173` (or similar).*

## 📖 Usage Guide

1.  **Open the App**: Navigate to the client URL (e.g., `http://localhost:5173`).
2.  **Upload PDF**: Click "Choose File" in the sidebar to load your PDF.
3.  **Add Fields**: Click on any field type (Signature, Text, etc.) in the sidebar matching your needs. It will appear on the document.
4.  **Edit Fields**:
    -   **Move**: Drag the box to the desired location.
    -   **Resize**: Drag the bottom-right corner handle.
    -   **Configure**: Select a field to see properties in the right panel (e.g., upload signature image, change text).
    -   **Delete**: Select a field and press `Delete` or use the trash icon.
5.  **Preview**: Click the "Preview" button to see the final layout.
6.  **Sign & Save**: Click "Sign". The signed PDF will be generated and automatically downloaded to your machine.

## 🔒 Audit Logging

All signing operations are logged. You can view the logs in the server console or by inspecting the `server/audit.sqlite` database file. Records include:
-   Timestamp
-   Original File Name
-   PDF SHA-256 Hash (for integrity verification)

---
*Deployed with ❤️ by Antigravity*

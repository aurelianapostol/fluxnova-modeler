# Fluxnova Modeler Architecture

This document provides a technical overview of the **Fluxnova Modeler** codebase. It explains how the application is structured, how the Electron processes interact, and what is contained in the key directories.

## 1. High-Level Architecture

Fluxnova Modeler is a desktop application built with **Electron**. It follows the standard Electron architecture:

*   **Main Process**: Runs Node.js. It manages the application lifecycle, creates browser windows, handles native OS interactions (file system, menus, dialogs), and communicates with the renderer.
*   **Renderer Process**: Runs the web-based user interface (React). It handles the actual modeling component (BPMN/DMN/CMMN), user interactions, and visual presentation.

Communication between these two processes happens via **IPC (Inter-Process Communication)**.

## 2. Directory Structure

### Root Directory
*   `package.json`: Definies project dependencies, workspaces (`app`, `client`), and scripts.
*   `dev.js`: The development entry point. It sets up the development environment, installs dev tools (React DevTools), and launches the main process.
*   `app/`: Source code for the **Electron Main Process**.
*   `client/`: Source code for the **Frontend/Renderer Process**.
*   `resources/`: Static assets (icons, default diagrams, plugins).
*   `tasks/`: Build and distribution scripts.

### `app/` (Main Process)
This directory contains the backend logic of the desktop application.

*   **`lib/`**: The core application logic.
    *   `index.js`: The main entry point. Initializes the app, handles single-instance locking, and creates the main window.
    *   `menu/`: Defines the native application menu (File, Edit, etc.).
    *   `window-manager/`: Handles the creation and management of browser windows.
    *   `plugins/`: Logic for loading and managing plugins.
    *   `zeebe-api/`: Interfaces with the Zeebe workflow engine.
    *   `util/`: Helpers for file operations, logging, and interaction with the renderer.
*   **`preload/`**: Scripts that run before the renderer is loaded. This is the bridge between Node.js and the browser, exposing safe APIs via `window`.
*   **`prod.js`**: The production entry point.

### `client/` (Renderer Process)
This directory contains the React application and the modeling tools.

*   **`src/`**: Source code.
    *   `index.js`: The frontend entry point. Mounts the React app to the DOM.
    *   `app/`: Main React components.
        *   `App.js`: The root component that orchestrates the layout.
        *   `tabs/`: Logic for different tab types (BPMN, DMN, etc.).
        *   `slot-fill/`: A system for injecting UI components into specific slots.
    *   `remote/`: Client-side wrappers for IPC calls to the main process (e.g., saving files, opening dialogs).
    *   `styles/`: Base styles (Less/CSS).
    *   `plugins/`: Client-side plugin handling.

### `resources/`
*   `diagram/`: Example/template diagrams.
*   `element-templates/`: JSON templates for BPMN elements.
*   `plugins/`: Built-in plugins.
*   `icons`: App icons for different platforms.

## 3. Key Workflows

### Startup
1.  **Development**: Running `npm run app:dev` executes `dev.js`. It sets `NODE_ENV=development`, enables hot-reloading (`electron-reloader`), and requires `app/lib`.
2.  **Production**: The built app runs `app/prod.js`, which sets `NODE_ENV=production` and requires `app/lib`.
3.  **Bootstrap**: `app/lib/index.js` bootstraps the application (config, flags, plugins) and emits `ready`.
4.  **Window Creation**: `app.createEditorWindow()` initializes the `BrowserWindow`, loads `index.html` (served from `client/build` in prod or memory in dev), and sets up the IPC listeners.

### Inter-Process Communication (IPC)
The application avoids direct Node.js access in the renderer for security (Context Isolation is enabled).
*   **Renderer**: Sends messages via `ipcRenderer` (wrapped in `client/src/remote` helpers).
    *   Example: `backend.send('menu:action', 'save')`
*   **Main**: Listens on `renderer.on(...)` in `app/lib/index.js` or specific modules.
    *   Example: `renderer.on('file:read', ...)` handles file reading requests safely.

## 4. Scripts (NPM Commands)

*   `npm start`: Runs the application in development mode with both client and app watching for changes.
*   `npm run client:dev`: Starts the frontend build in watch mode.
*   `npm run app:dev`: Starts the Electron backend in watch mode.
*   `npm run build`: Builds the entire application for production (client + electron).
*   `npm run test`: Runs the test suite.
*   `npm run lint`: Lint the codebase.

## 5. Development Tips

*   **Modifying the UI**: Work primarily in `client/src`. The `App.js` and `tabs/` directory are good starting points.
*   **Adding specific backend logic**: Work in `app/lib`. If you need to expose this to the frontend, you'll need to add an IPC handler in `app/lib/index.js` (or a dedicated module) and a corresponding specific wrapper in `client/src/remote`.

# Auto Path Organizer

A desktop application for FIRST Robotics Competition (FRC) teams to design, organize, and manage autonomous robot paths. Built with Electron, React, and TypeScript.

## Features

- **Field Canvas**: Draw autonomous paths on the official FRC field (2026 season)
- **Team Integration**: Connect to [The Blue Alliance](https://www.thebluealliance.com/) API to fetch team info and avatars
- **Path Management**: Organize paths by team number, search, filter, and sort
- **Import/Export**: Share paths via JSON files or QR codes
- **Path Optimization**: Automatic simplification using Ramer-Douglas-Peucker algorithm
- **Smooth Rendering**: Catmull-Rom splines for smooth path visualization
- **Auto-Naming**: Automatically name paths based on field regions
- **Whiteboard Annotations**: Add notes and drawings to the field

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm

### Installation

```bash
$ npm install
```

### Development

```bash
$ npm run dev
```

### Building

```bash
# For Windows
$ npm run build:win

# For macOS
$ npm run build:mac

# For Linux
$ npm run build:linux
```

## TBA API Setup

To use The Blue Alliance integration:
1. Get a TBA API key from [thebluealliance.com/apidocs](https://www.thebluealliance.com/apidocs)
2. Enter your API key in the sidebar settings
3. Optionally set your team number to automatically filter paths

## Keyboard Shortcuts

- `Ctrl+Z`: Undo
- `Ctrl+Y` / `Ctrl+Shift+Z`: Redo
- `Delete`: Delete selected path
- `Ctrl+S`: Save changes

## License

MIT

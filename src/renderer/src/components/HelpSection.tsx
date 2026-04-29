import { useState } from 'react';
import { Icons } from './Icons';
import styles from '../styles.module.css';

interface Props {
  onClose: () => void;
}

export function HelpSection({ onClose }: Props) {
  const [activeTab, setActiveTab] = useState<'features' | 'shortcuts' | 'tba'>('features');

  return (
    <div className={styles.helpOverlay} onClick={onClose}>
      <div className={styles.helpDialog} onClick={e => e.stopPropagation()}>
        <div className={styles.helpHeader}>
          <h2 className={styles.cardTitle} style={{ fontSize: '1.25rem', margin: 0 }}>Help & Guide</h2>
          <button className={styles.toolButton} onClick={onClose}>
            <Icons.ArrowLeft />
          </button>
        </div>

        <div className={styles.helpTabs}>
          <button 
            className={`${styles.helpTab} ${activeTab === 'features' ? styles.helpTabActive : ''}`}
            onClick={() => setActiveTab('features')}
          >
            Features
          </button>
          <button 
            className={`${styles.helpTab} ${activeTab === 'shortcuts' ? styles.helpTabActive : ''}`}
            onClick={() => setActiveTab('shortcuts')}
          >
            Shortcuts
          </button>
          <button 
            className={`${styles.helpTab} ${activeTab === 'tba' ? styles.helpTabActive : ''}`}
            onClick={() => setActiveTab('tba')}
          >
            TBA Setup
          </button>
        </div>

        <div className={styles.helpContent}>
          {activeTab === 'features' && (
            <div>
              <h3>Core Features</h3>
              <ul>
                <li><strong>Path Drawing:</strong> Click and drag on the field to draw autonomous paths.</li>
                <li><strong>Path Editing:</strong> Open an existing path and click "Edit Path" to drag waypoints.</li>
                <li><strong>Team Organization:</strong> Filter paths by team number, sync with TBA.</li>
                <li><strong>Whiteboard:</strong> Use the annotation tools to draw notes on the field.</li>
                <li><strong>Import/Export:</strong> Share paths via JSON files or QR codes.</li>
                <li><strong>Undo/Redo:</strong> Ctrl+Z to undo, Ctrl+Y to redo changes.</li>
              </ul>

              <h3>Path Management</h3>
              <ul>
                <li>View all paths in the grid view, search by name/notes/tags.</li>
                <li>Sort paths by date or alphabetically.</li>
                <li>Duplicate paths to create variations quickly.</li>
                <li>Each path shows a thumbnail preview of the route.</li>
              </ul>
            </div>
          )}

          {activeTab === 'shortcuts' && (
            <div>
              <h3>Keyboard Shortcuts</h3>
              <table className={styles.shortcutTable}>
                <thead>
                  <tr>
                    <th>Shortcut</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><code>Ctrl+Z</code></td>
                    <td>Undo last action</td>
                  </tr>
                  <tr>
                    <td><code>Ctrl+Y</code> or <code>Ctrl+Shift+Z</code></td>
                    <td>Redo action</td>
                  </tr>
                  <tr>
                    <td><code>Delete</code></td>
                    <td>Delete selected path</td>
                  </tr>
                  <tr>
                    <td><code>Ctrl+S</code></td>
                    <td>Save path edits</td>
                  </tr>
                  <tr>
                    <td><code>Escape</code></td>
                    <td>Cancel editing or close dialog</td>
                  </tr>
                </tbody>
              </table>

              <h3>Mouse Controls</h3>
              <ul>
                <li><strong>Click & Drag:</strong> Draw new path or move waypoints when editing.</li>
                <li><strong>Hover over waypoint:</strong> Highlight waypoint for dragging.</li>
              </ul>
            </div>
          )}

          {activeTab === 'tba' && (
            <div>
              <h3>The Blue Alliance Integration</h3>
              <p>Connect to TBA to automatically fetch team information and avatars.</p>
              
              <h4>Setup Steps:</h4>
              <ol>
                <li>Get a TBA API key from <a href="https://www.thebluealliance.com/apidocs" target="_blank" rel="noreferrer">thebluealliance.com/apidocs</a>.</li>
                <li>Enter your API key in the sidebar settings.</li>
                <li>Set your team number to filter paths and load team info.</li>
                <li>Select an event code to load teams from a specific event.</li>
              </ol>

              <h4>Features Enabled:</h4>
              <ul>
                <li>Team nicknames and full names displayed.</li>
                <li>Team avatars loaded automatically.</li>
                <li>Event-based team lists for easy selection.</li>
              </ul>
            </div>
          )}
        </div>

        <div className={styles.helpFooter}>
          <p>Auto Path Organizer v1.0.0 • For FRC Teams</p>
        </div>
      </div>
    </div>
  );
}

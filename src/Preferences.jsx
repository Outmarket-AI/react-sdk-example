import { useState } from 'react';
import { OutmarketWorkflowPreferences } from '@outmarket-ai/react-sdk';

// One workflow's preferences: the user's own, or, for an admin of the Outmarket account, the account's for
// every user. The component stores each change itself. Outmarket decides who is an admin: `canManageOrg` only
// hides the choice from everyone else.
export default function Preferences({ workflowId, canManageOrg, onBack }) {
  const [level, setLevel] = useState('user');

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={onBack}>Back to the workflow</button>
        {canManageOrg && (
          <>
            <button disabled={level === 'user'} onClick={() => setLevel('user')}>
              My preferences
            </button>
            <button disabled={level === 'org'} onClick={() => setLevel('org')}>
              Everyone's preferences
            </button>
          </>
        )}
      </div>
      <div style={{ flex: 1, minHeight: 0 }}>
        <OutmarketWorkflowPreferences key={level} workflowId={workflowId} level={level} />
      </div>
    </div>
  );
}

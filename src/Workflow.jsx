import { useState } from 'react';
import {
  OutmarketWorkflowConversation,
  OutmarketWorkflowForm,
  OutmarketWorkflowHistory,
} from '@outmarket-ai/react-sdk';
import Preferences from './Preferences.jsx';

// One workflow: its form beside its past runs. A run, new or past, opens in their place, and so do the
// workflow's preferences.
export default function Workflow({ workflowId, canManageOrgPreferences }) {
  const [conversationId, setConversationId] = useState(null);
  const [showsPreferences, setShowsPreferences] = useState(false);

  if (conversationId) {
    return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button style={{ alignSelf: 'flex-start' }} onClick={() => setConversationId(null)}>
          Back to the workflow
        </button>
        <OutmarketWorkflowConversation conversationId={conversationId} />
      </div>
    );
  }

  if (showsPreferences) {
    return (
      <Preferences
        workflowId={workflowId}
        canManageOrg={canManageOrgPreferences}
        onBack={() => setShowsPreferences(false)}
      />
    );
  }

  return (
    <div style={{ height: '100%', display: 'flex', gap: 16 }}>
      <div style={{ width: 280, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button style={{ alignSelf: 'flex-start' }} onClick={() => setShowsPreferences(true)}>
          Preferences
        </button>
        <div style={{ flex: 1, minHeight: 0 }}>
          <OutmarketWorkflowHistory workflowId={workflowId} onSelectConversation={setConversationId} />
        </div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <OutmarketWorkflowForm workflowId={workflowId} onConversationCreated={setConversationId} />
      </div>
    </div>
  );
}

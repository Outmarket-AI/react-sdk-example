import { useEffect, useState } from 'react';
import { OutmarketPolicyCheck, OutmarketWorkflowHistory } from '@outmarket-ai/react-sdk';

// The open check in this page's URL (?policyCheck=<id>), or null for the start (?policyCheck= with no id).
function readPolicyCheck() {
  return new URLSearchParams(window.location.search).get('policyCheck') || null;
}

// Policy Checking beside the user's past checks, with the open check kept in the page's URL: a reload
// opens the same check, and the browser's Back button returns to the start. Policy Checking lists no past
// checks itself: <OutmarketWorkflowHistory policyCheck> does, and a check picked there opens in its place.
// A finished check can start an Endorsement Check: App.jsx shows it in the Endorsement Check.
export default function PolicyCheck({ onOpenEndorsementCheck }) {
  const [conversationId, setConversationId] = useState(readPolicyCheck);

  // Back and Forward: hand the URL's check to the component.
  useEffect(() => {
    const onPopState = () => setConversationId(readPolicyCheck());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const showCheck = (next) => {
    setConversationId(next);
    const url = new URL(window.location.href);
    url.searchParams.set('policyCheck', next ?? '');
    window.history.pushState(null, '', url);
  };

  return (
    <div style={{ height: '100%', display: 'flex', gap: 16 }}>
      <div style={{ width: 280, flexShrink: 0 }}>
        <OutmarketWorkflowHistory policyCheck onSelectConversation={showCheck} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <OutmarketPolicyCheck
          conversationId={conversationId}
          onConversationChange={showCheck}
          onOpenEndorsementCheck={onOpenEndorsementCheck}
        />
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { MODULE_TITLE, OutmarketProvider } from '@outmarket-ai/react-sdk';
import '@outmarket-ai/react-sdk/styles.css';
import Assistant from './Assistant.jsx';
import EndorsementCheck from './EndorsementCheck.jsx';
import Module from './Module.jsx';
import PolicyCheck from './PolicyCheck.jsx';
import Vault from './Vault.jsx';
import Workflow from './Workflow.jsx';

// Which Outmarket environment the SDK talks to. Production unless you set it.
const environment = import.meta.env.VITE_OUTMARKET_ENVIRONMENT || 'production';

// The SDK calls Outmarket through this app's own server (the proxy in vite.config.js),
// so it works from localhost. Once Outmarket allow-lists your site's origin, you can
// drop `apiUrls` and let the SDK call Outmarket directly.
const apiUrls = {
  api: '/outmarket/api/v1',
  nexus: '/outmarket/nexus/api/v1',
  gateway: '/outmarket/gateway/api/v1',
};

// The Vault keeps its folder in the page's URL (see Vault.jsx), so a URL with ?tab= is the Vault.
const isVaultUrl = () => new URLSearchParams(window.location.search).has('tab');
// The Endorsement Check keeps its open check there too (see EndorsementCheck.jsx): ?check= is the Endorsement Check.
const isEndorsementCheckUrl = () => new URLSearchParams(window.location.search).has('check');
// Policy Checking keeps its open check there too (see PolicyCheck.jsx): ?policyCheck= is Policy Checking.
const isPolicyCheckUrl = () => new URLSearchParams(window.location.search).has('policyCheck');
// The Assistant keeps its open chat there too (see Assistant.jsx): ?chat= is the Assistant.
const isAssistantUrl = () => new URLSearchParams(window.location.search).has('chat');
// The views that keep their place in the URL: Back to an entry without one returns to the workflows.
const URL_VIEWS = ['vault', 'policy_check', 'endorsement_check', 'assistant'];

function viewFromUrl() {
  if (isVaultUrl()) return { kind: 'vault' };
  if (isPolicyCheckUrl()) return { kind: 'policy_check' };
  if (isEndorsementCheckUrl()) return { kind: 'endorsement_check' };
  if (isAssistantUrl()) return { kind: 'assistant' };
  return { kind: 'list' };
}

export default function App() {
  const [session, setSession] = useState(null);
  const [error, setError] = useState(null);
  const [modules, setModules] = useState([]);
  const [module, setModule] = useState('commercial_lines');
  const [hasVault, setHasVault] = useState(false);
  const [hasPolicyCheck, setHasPolicyCheck] = useState(false);
  const [hasEndorsementCheck, setHasEndorsementCheck] = useState(false);
  const [hasAssistant, setHasAssistant] = useState(false);
  const [canManageOrgPreferences, setCanManageOrgPreferences] = useState(false);
  const [view, setView] = useState(viewFromUrl);

  // Back and Forward between the workflows, the Vault, Policy Checking, the Endorsement Check and the Assistant.
  useEffect(() => {
    const onPopState = () => {
      const next = viewFromUrl();
      if (next.kind !== 'list') setView(next);
      else setView((current) => (URL_VIEWS.includes(current.kind) ? next : current));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const showModule = (m) => {
    if (isVaultUrl() || isPolicyCheckUrl() || isEndorsementCheckUrl() || isAssistantUrl()) {
      window.history.pushState(null, '', window.location.pathname);
    }
    setModule(m);
    setView({ kind: 'list' });
  };

  const showVault = () => {
    if (!isVaultUrl()) window.history.pushState(null, '', '?tab=shared&path=');
    setView({ kind: 'vault' });
  };

  const showPolicyCheck = () => {
    if (!isPolicyCheckUrl()) window.history.pushState(null, '', '?policyCheck=');
    setView({ kind: 'policy_check' });
  };

  const showEndorsementCheck = () => {
    if (!isEndorsementCheckUrl()) window.history.pushState(null, '', '?check=');
    setView({ kind: 'endorsement_check' });
  };

  // The check the user started from a finished policy check.
  const openEndorsementCheck = (conversationId) => {
    window.history.pushState(null, '', `?check=${encodeURIComponent(conversationId)}`);
    setView({ kind: 'endorsement_check' });
  };

  const showAssistant = () => {
    if (!isAssistantUrl()) window.history.pushState(null, '', '?chat=');
    setView({ kind: 'assistant' });
  };

  // 1. Ask your own backend for the session it minted for the signed-in user.
  useEffect(() => {
    fetch('/api/outmarket-session', { method: 'POST' })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(`${response.status} ${JSON.stringify(body)}`);
        setSession(body);
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <pre style={{ padding: 16 }}>Could not get a session: {error}</pre>;
  if (!session) return <p style={{ padding: 16 }}>Signing in…</p>;

  // 2. Pass the session to the SDK unchanged, then show its components.
  return (
    <OutmarketProvider
      session={session}
      environment={environment}
      apiUrls={apiUrls}
      onReady={({ workflowsByModule, features, permissions }) => {
        const available = Object.keys(workflowsByModule).filter((m) => workflowsByModule[m].length > 0);
        setModules(available);
        if (available.length > 0 && !available.includes(module)) setModule(available[0]);
        // Offer the Vault, Policy Checking, the Endorsement Check and the Assistant only when the user's
        // workspace and plan include them.
        setHasVault(features.vault);
        setHasPolicyCheck(features.policyCheck);
        setHasEndorsementCheck(features.endorsementCheck);
        setHasAssistant(features.assistant);
        // Only an admin of the Outmarket account can change its workflow preferences.
        setCanManageOrgPreferences(permissions.manageOrgPreferences);
      }}
    >
      <header>
        {modules.map((m) => (
          <button key={m} disabled={m === module && view.kind === 'list'} onClick={() => showModule(m)}>
            {MODULE_TITLE[m]}
          </button>
        ))}
        {hasVault && (
          <button disabled={view.kind === 'vault'} onClick={showVault}>
            Vault
          </button>
        )}
        {hasPolicyCheck && (
          <button disabled={view.kind === 'policy_check'} onClick={showPolicyCheck}>
            Policy Checking
          </button>
        )}
        {hasEndorsementCheck && (
          <button disabled={view.kind === 'endorsement_check'} onClick={showEndorsementCheck}>
            Endorsement Check
          </button>
        )}
        {hasAssistant && (
          <button disabled={view.kind === 'assistant'} onClick={showAssistant}>
            Assistant
          </button>
        )}
        <span style={{ marginLeft: 'auto' }}>{session.user.email} · {session.instance.name}</span>
      </header>

      <main>
        {view.kind === 'list' && (
          <Module
            key={module}
            module={module}
            onSelectWorkflow={(workflowId) => setView({ kind: 'workflow', workflowId })}
          />
        )}
        {view.kind === 'workflow' && (
          <Workflow
            key={view.workflowId}
            workflowId={view.workflowId}
            canManageOrgPreferences={canManageOrgPreferences}
          />
        )}
        {view.kind === 'vault' && <Vault />}
        {view.kind === 'policy_check' && <PolicyCheck onOpenEndorsementCheck={openEndorsementCheck} />}
        {view.kind === 'endorsement_check' && <EndorsementCheck onCancel={() => showModule(module)} />}
        {view.kind === 'assistant' && <Assistant />}
      </main>
    </OutmarketProvider>
  );
}

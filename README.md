# Outmarket React SDK example

A minimal React app that embeds Outmarket workflows, the Vault, Policy Checking, the Endorsement Check and the
Assistant with [`@outmarket-ai/react-sdk`](https://www.npmjs.com/package/@outmarket-ai/react-sdk).

It does three things:

1. **Your server** exchanges your Outmarket API key for a signed-in user's session.
2. **Your page** passes that session to `<OutmarketProvider>`.
3. **The SDK** renders Outmarket's workflow catalog, a workflow's form and preferences, past runs and
   their conversations, the Vault, Policy Checking, the Endorsement Check and the Assistant.

The whole integration is ten files:

| File | What it shows |
| --- | --- |
| [`server/mint-session.js`](server/mint-session.js) | The server-side API call that mints the session |
| [`src/App.jsx`](src/App.jsx) | Passing the session to the SDK and switching between its components |
| [`src/Module.jsx`](src/Module.jsx) | A module's workflows beside the user's past runs of them |
| [`src/Workflow.jsx`](src/Workflow.jsx) | A workflow's form beside its past runs, and the conversation a run opens |
| [`src/Preferences.jsx`](src/Preferences.jsx) | A workflow's preferences: the user's own, and the account's for an admin |
| [`src/Vault.jsx`](src/Vault.jsx) | The Vault beside its past chats, with its folder kept in the page's URL |
| [`src/PolicyCheck.jsx`](src/PolicyCheck.jsx) | Policy Checking beside its past checks, with the open check kept in the page's URL |
| [`src/EndorsementCheck.jsx`](src/EndorsementCheck.jsx) | The Endorsement Check beside its past checks, with the open check kept in the page's URL |
| [`src/Assistant.jsx`](src/Assistant.jsx) | The Assistant beside its past chats, with the open chat kept in the page's URL |
| [`vite.config.js`](vite.config.js) | The two server routes this example needs. In your app, your backend serves them |

## 1. Get an API key

A tenant admin creates the key in Outmarket:

1. Go to **Settings → API keys** and create a key.
2. **Permissions:** choose the `auth` scope (user sign-in). Full access (`*`) also works, but give the
   key only what it needs.
3. **Allowed IP addresses:** enter your servers' static egress IPs, so the key only works from your
   servers.
4. Copy the key and keep it in your server's secret store.

The key can sign in as any eligible member of your tenant. Keep it on your server: never send it to a
browser, commit it, or put it in a `VITE_*` or `NEXT_PUBLIC_*` variable.

## 2. Mint a session (server side)

When a user signs in to your app, your backend asks Outmarket for that user's session:

```bash
curl -X POST https://gateway.outmarket.ai/api/v1/auth/sessions \
  -H "Authorization: Bearer $OUTMARKET_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"email":"jane@example.com"}'
```

- `email` is your signed-in user. Take it from your own server-side records (a verified address),
  never from the browser. The user must already be a member of your Outmarket tenant.
- Mint once per sign-in, not on every page load. The SDK refreshes the session itself.

A `201` response is the session:

```json
{
  "access_token": "…",
  "refresh_token": "…",
  "token_type": "bearer",
  "expires_in": 604800,
  "expires_at": 1790049600,
  "user": { "id": "…", "email": "jane@example.com", "name": "Jane Doe" },
  "instance": { "id": "…", "name": "Acme Brokerage", "url": "https://….supabase.co", "public_key": "…" }
}
```

Return it to your page in the response to a same-origin request, with `Cache-Control: no-store`. It
holds the user's tokens, so keep it out of URLs and logs.

Common refusals:

| Response | Meaning |
| --- | --- |
| `403` with reason `key_not_eligible` | The key is revoked or expired, or API access is off for your tenant |
| `403` with reason `user_not_eligible` | This user can't be signed in this way. The reason is never given |
| `403` with reason `browser_origin_not_allowed` | The call came from a browser. Call from your server |
| `403` `{"message": "Source IP not allowed for this API key"}` | Your server's IP isn't in the key's allowed IP addresses |

The [SDK README](https://www.npmjs.com/package/@outmarket-ai/react-sdk) lists every error.

## 3. Render the SDK

Pass the session to `<OutmarketProvider>` unchanged and put the SDK's components inside it:

```jsx
import { OutmarketProvider, OutmarketWorkflowsList } from '@outmarket-ai/react-sdk';
import '@outmarket-ai/react-sdk/styles.css';

<OutmarketProvider session={session}>
  <OutmarketWorkflowsList
    module="commercial_lines" // or personal_lines, benefits
    onSelectWorkflow={(workflowId) => {
      /* show <OutmarketWorkflowForm workflowId={workflowId} … /> */
    }}
  />
</OutmarketProvider>;
```

[`src/App.jsx`](src/App.jsx) switches between the modules, the workflows, the Vault, Policy Checking,
the Endorsement Check and the Assistant.
[`src/Module.jsx`](src/Module.jsx) shows a module's catalog beside the user's past runs of its
workflows (`<OutmarketWorkflowHistory module>`), and picking one opens its conversation in their
place. [`src/Workflow.jsx`](src/Workflow.jsx) shows the workflow's form beside its past runs
(`<OutmarketWorkflowHistory workflowId>`). Running the form, or picking a past run, opens the
conversation in their place.

The workflow's **Preferences** button opens [`src/Preferences.jsx`](src/Preferences.jsx): the user's own
preferences for that workflow (`<OutmarketWorkflowPreferences>`), such as its custom instructions. The
component stores each change itself. An admin of your Outmarket account can also switch to the account's
preferences for every user (`level="org"`). The example offers that only when `onReady` reports
`permissions.manageOrgPreferences`, and Outmarket refuses the change from anyone else.
The component is new: until it reaches the version of the components that production loads, it shows
"Outmarket could not load" there.

`<OutmarketWorkflowHistory>` always takes one scope: `workflowId`, `module`, `vault`, `policyCheck`,
`endorsementCheck` or `assistant`.

[`src/Vault.jsx`](src/Vault.jsx) shows the Vault (`<OutmarketVault>`) beside the user's past Vault
chats (`<OutmarketWorkflowHistory vault>`). It keeps the open folder in the page's URL, so a reload
reopens it and the browser's Back button walks back through folders. Starting a chat, or picking a
past one, opens it in their place. The header offers the Vault only when `onReady` reports
`features.vault`.

[`src/PolicyCheck.jsx`](src/PolicyCheck.jsx) shows Policy Checking (`<OutmarketPolicyCheck>`): the start, and
each check's findings, actions and report, beside the user's past checks
(`<OutmarketWorkflowHistory policyCheck>`). Picking a past check opens it in Policy Checking. It keeps the open
check in the page's URL (`?policyCheck=<id>`), so a reload reopens it and the browser's Back button returns to
the start. When the user starts an Endorsement Check from a finished check, `onOpenEndorsementCheck` hands its
id to `src/App.jsx`, which opens it in the Endorsement Check. The header offers Policy Checking only when
`onReady` reports `features.policyCheck`.

[`src/EndorsementCheck.jsx`](src/EndorsementCheck.jsx) shows the Endorsement Check
(`<OutmarketEndorsementCheck>`): the intake, and each check's report and rounds, beside the user's past
checks (`<OutmarketWorkflowHistory endorsementCheck>`). Picking a past check opens it in the
Endorsement Check. It keeps the open check in the page's URL (`?check=<id>`), so a reload reopens it and the
browser's Back button returns to the intake, and its Cancel goes back to the workflows. The header
offers it only when `onReady` reports `features.endorsementCheck`. It needs your workspace's Applied
Epic connection.

[`src/Assistant.jsx`](src/Assistant.jsx) shows the Assistant (`<OutmarketAssistant>`): a new chat, and
each chat with its answers and artifacts, beside the user's past chats (`<OutmarketWorkflowHistory assistant>`).
Picking a past chat opens it in the Assistant. It keeps the open chat in the page's URL (`?chat=<id>`), so a
reload reopens it and the browser's Back button returns to the chat before; the "Assistant" crumb above it
starts a new chat. The header offers it only when `onReady` reports `features.assistant`.

## Run this example

You need Node.js 20 or later, an API key from step 1, and the email of a member of your tenant.

```bash
git clone https://github.com/Outmarket-AI/react-sdk-example.git
cd react-sdk-example
cp .env.example .env   # then set OUTMARKET_API_KEY
npm install
```

Set `SIGNED_IN_USER_EMAIL` in [`server/mint-session.js`](server/mint-session.js) to a member of your
tenant. It stands in for the user signed in to your app. Then start the app:

```bash
npm run dev
```

Open http://localhost:5173. The key's allowed IP addresses apply, so run it from a machine whose IP
is on that list. The first load in development takes a little while.

The dev server listens on localhost only, and its session route answers only this page. Don't
expose it with `--host` or a tunnel. If the session ends (you signed out, or 30 days passed),
restart `npm run dev` to get a new one.

### Before you copy the session route

The route in `vite.config.js` stands in for your backend and serves one local user. Your real route
must:

- check that the caller is signed in to your app, and refuse anyone who isn't;
- take the email from that user's record on your server, never from the request;
- keep one session per signed-in user, not one for the whole server;
- answer only your own site, with `Cache-Control: no-store`;
- keep the API key on the server: never prefix it with `VITE_`.

### Calling Outmarket from the browser

The SDK calls Outmarket's APIs from the browser, and Outmarket only accepts those calls from origins
it has allow-listed. localhost isn't one, so this example forwards the SDK's calls through its own
dev server (`apiUrls` in `src/App.jsx` and the proxy in `vite.config.js`). For your production site,
ask your Outmarket representative to allow-list your domain (for example `https://app.example.com`);
approval takes 1–2 business days. Then drop `apiUrls`, or keep forwarding the calls through your
backend.

## Notes

- The SDK needs React 19.
- The SDK is proprietary. Using it requires Outmarket's approval: see its license on
  [npm](https://www.npmjs.com/package/@outmarket-ai/react-sdk).
- For `onReady`, signing out and the other options, see the
  [SDK README](https://www.npmjs.com/package/@outmarket-ai/react-sdk).

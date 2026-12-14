<p align="center"><img src="images/preview.svg?sanitize=true" alt="cState HTML embed lets you add a dot indicator or show an alert if your cState status page has active issues"></p>

✔ SUPER SMALL bits of code that check if a cState-powered status page (using its read-only API) has active issues; if they do, an alert can be shown, or you can write a custom callback. Or, it is possible to simply embed a dot indicator in a place like your footer.

The snippets are compatible with the cState v7 index JSON contract. Status indicators use `summaryStatus`; the dialog can also select the highest-priority active record and show its kind, title, summary, and permalink.

## Floating widget (v7 development)

Open `widget.html` to configure and preview the new widget. Copy `cstate-widget.mjs` to your site's assets and add:

```html
<script type="module" src="/cstate-widget.mjs"></script>
<cstate-widget src="https://status.example.com/" variant="card"
  theme="system" position="bottom-left"></cstate-widget>
```

`variant` accepts `card`, `compact`, or `badge` (an inline footer badge). `theme` accepts `light`, `dark`, or `system`. Positions are `top-left`, `top-center`, `top-right`, `bottom-left`, `bottom-center`, and `bottom-right`. Add `show-healthy` to keep the healthy indicator visible or `show-records` for active v7 operational notices. Completed, archived and future records stay out. Cards contain the incident title/status and update link; they do not copy record descriptions.

The widget polls every 60 seconds (`poll="30"` changes this, minimum 10 seconds), isolates its styles in Shadow DOM, and remembers dismissal for the current update in session storage. A new incident/update reappears. Footer badges are persistent. Updates use HTTP(S) links; feed text stays text. The feed must allow cross-origin reads when hosted on another origin. No MonitorBot token or backend is required.

Current v7 pages include a content revision so body-only updates reappear even without Git timestamps. Older pages keep the timestamp fallback. Use the homepage feed (`index.json`); an incompatible feed reports unavailable and retains last-known context instead of disappearing.

Listen for `cstate:status`, `cstate:error`, and `cstate:dismiss` on the element for a custom host integration. `test/widget-browser.html` runs browser acceptance checks against the actual component. `npm test` also checks its v7 selection contract. Existing dot/dialog snippets remain available.

## Prerequisites

* You have a cState status page set up with a [read-only API](https://github.com/cstate/cstate/wiki/API)
* You have modified your headers (for Netlify users, it's the `netlify.toml` file in the root) to allow for cross-origin access
* Your browser (or environment) supports `fetch()`

The demo page uses this for its `netlify.toml`:

```toml
[[headers]]
    for = "/*.json"
    [headers.values]
      Access-Control-Allow-Origin = "*"
```

For `vercel.json`:

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Access-Control-Allow-Origin", "value": "*" },
        { "key": "Access-Control-Allow-Methods", "value": "GET,OPTIONS" },
        { "key": "Access-Control-Allow-Headers", "value": "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version" }
      ]
    }
  ]
}
```

## No UI needed?

The `basic-v1.js` file has the basic JavaScript you can use from v1.


## First UI: Dot Indicator

Grab the code from `dot-indicator.js` and add it to your page.

Modify the embed to your liking. Make sure to define your status page link variable.

This is a great option for footers and if you want to have a persistent icon showing that your services are online / there are no posted issues.

This code is only run on page load.

If `.status-indicator` is missing, the snippet now exits without breaking the host page.

There is an example in `dot-indicator.html`. [View it here.](https://cstate-embed.pages.dev/dot-indicator.html)

## Second UI: Alert Box

Grab the code from `dialog.js`.

Modify the embed to your liking:

- You might also want to change the text if your main user language is not English.
- Disruptions and outages always take priority. Healthy pages and notice-only updates stay quiet by default.
- To surface the highest-priority active record on an otherwise healthy page, define `cStateShowRecordNotices = true` before loading `dialog.js`.
- You might want to change the colors if you have, for example, a dark website.
- By default the code only runs on page load but can be edited to do so every x seconds or programatically.
- In cState v7, disruption dialogs include the highest-priority active record as supporting context. Record notices use the record permalink when one is available.
- Explicit completed and archived states stay out of notices, including legacy records with `severity: ongoing`. Future experiments stay out until their start date.
- Record titles, summaries, and kinds render as text. Update links accept HTTP(S) URLs without embedded credentials; invalid links fall back to your configured status-page root.

There is an example in `dialog.html`. [View it here.](https://cstate-embed.pages.dev/dialog.html)

## Checks

`npm test` checks the canonical v7 JSON fixture, notice priorities, lifecycle states, escaped record text, and update links. Set `CSTATE_V7_FIXTURE` if the cState repository is outside the sibling `cstate` directory.

`npm run test:browser` also checks hostile values in real Chromium at desktop and mobile widths. It requires an installed Playwright runtime and browser; set `CSTATE_PLAYWRIGHT_MODULE` to a bundled Playwright module path when needed. Set `CSTATE_EMBED_SCREENSHOTS` to a directory to save screenshots. The browser fixture intercepts all requests and performs no external writes.

## License

The idea for this project was [originally inspired](https://github.com/cstate/cstate/issues/131) by the GitHub / cState user @ririko5834. A big thanks to them!

Contributing rules same as on main [cState repository](https://github.com/cstate/cstate)

Licensed MIT, made by Mantas Vilčinskas since 2020. Thank you for your support!

## v7 data selection (development source)

Ship `cstate-widget.mjs` **and** `status-contract.mjs` together on your site. The configurator also needs `widget.html` and `widget-demo.mjs`. Existing dot/dialog embeds remain independent.

The floating component accepts comma-separated `components` (system names), `record-types` and `metrics` IDs, plus `show-maintenance` and `show-upstreams`. Records need `show-records`; selecting explicit record types permits their completed public records as well. Metrics are approved public series only and remain opt-in. With no data options the existing healthy-hidden card behavior remains. Use `show-healthy` to keep it visible on an operational page.

```html
<script type="module" src="/cstate-widget.mjs"></script>
<cstate-widget src="https://status.example.test/" components="API" show-maintenance show-upstreams metrics="api-latency" theme="system"></cstate-widget>
```

Selected components compute their own displayed status. Missing selections and stale upstreams are Unknown; upstream incidents never change the site's own status. Maintenance and upstream notices use a separate indicator. Metric zero/gaps/freshness are preserved and sparklines leave gaps unconnected. The support bridge vendors the same pure `status-contract.mjs`; its source test checks parity when the sibling checkout is present. These changes are local development source, not a new published package.

### Widget setup and data states (v7 development)

Open `widget.html`, choose Example or Your status page, and use Check source to test the actual public feed. Cross-origin status feeds must permit requests from the host page. Download both `cstate-widget.mjs` and `status-contract.mjs`, upload them together, and set Widget module path to the uploaded entry module before copying the code. No write token belongs in an embed.

Missing observations stay as chart gaps, including zero-valued samples. Sparse charts show points and a time/range context. Feed errors and timeouts show Status unavailable with last-known context; successful polling restores normal status. Unchanged refreshes retain keyboard focus. Mobile preview precedes installation, with Preview/Settings/Install navigation.

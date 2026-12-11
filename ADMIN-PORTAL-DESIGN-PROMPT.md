# Build a branded staff portal

Build a working staff portal for **[client]**. Staff use it to **[primary task]**. Their main record is **[record type]**, and its workflow is **[stages]**. Infer these from the project when available. Use the existing authentication, data source, and deployment structure.

## Match the client

Inspect the public site, its stylesheets and logo assets, and a comparable signed-in portal if one is available. Use the client’s actual logo, typefaces, weights, colors, icon style, focus states, and hover behavior. Map the palette to sidebar, workspace, surface, border, text, selection, and status roles. Check contrast on the actual surfaces. Use the reference for layout and density; take the visual identity from this client.

## Design the signed-out screen

Center a compact login card horizontally and vertically. Place the client’s actual logo and a modest centered sign-in heading above a single column of clearly labeled fields. Align the labels with their inputs and make the submit button the full field width. Check the logo, keyboard focus, error state, and fit on a phone before reviewing the signed-in workspace.

## Give each part of the screen one job

- **Sidebar for navigation.** Put the client mark and workspace identity at the top. List real queues or sections with consistent outline icons, text labels, and a clearly selected destination. Apply the selection background when the user activates a destination. Keep sidebar tabs visually steady on pointer hover and give keyboard focus a distinct outline. Use a related fill shade for button hover. Support expanded and icon-only modes, remember the desktop preference, and provide accessible names and tooltips in both modes. On phones, use a compact toggle that closes after selection.
- **Top bar for utilities.** Keep its height close to one control row. Put search on the left, aligned with the content below. State what it searches and whether it searches the current queue or the entire workspace. Put a small set of working utilities on the right. Give each icon a consistent visual size, comfortable hit area, accessible name, and tooltip.
- **Notifications for actionable work.** If the workflow has real events or outstanding items, connect the bell to that data. Explain what the indicator represents, show a useful empty state, and link directly to the relevant record or queue. Distinguish unread events from records awaiting action. Choose the one that fits the business.
- **Workspace for the primary task.** Open directly to the most useful queue. Give it a modest heading. Use one outlined surface for the list, a lightly tinted header row, aligned columns, and subtle separators. Choose three to five fields staff need to decide what to open. Include full-queue search, useful filters, pagination, and loading, empty, and failed states.
- **Detail view for decisions.** Open a row in a focused dialog. Start with identity and the main operational action. Group longer material into a few labeled sections using a shared left edge and a thin outline or divider. Keep full narratives in this view. Closing the dialog restores the queue, filter, scroll, and keyboard focus.

## Keep the interface quiet

Use a consistent spacing scale, icon family, border weight, and small set of surface colors. Use contrast for hierarchy, a single accent for selection or primary actions, and meaningful colors for statuses. Set heading sizes for a working application. Reserve elevation for things that actually float, such as dialogs and popovers. Include a control, badge, metric, or extra panel only when it helps someone complete a real task.

## Verify the signed-in result

Use fictional records for demonstrations. Exercise search beyond the first page, queue changes, sidebar collapse and persistence, notifications, dialog focus and Escape, saving a change, and logout. Verify staff authorization on every protected read and write. Check desktop and phone widths, keyboard navigation, overflow, and readable contrast. Deliver screenshots of the signed-in queue and an open record using the client’s branding.

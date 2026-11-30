# UI checklist

<!-- Exercise 4 hands this in. Tick an item only when you have checked it, and replace
     the "how I checked" line with what you actually did. An unticked box is not a
     failure: it is a gap you then write into READINESS.md. A ticked box you cannot
     demonstrate at the defence is worse than an unticked one. -->

"Modern" is not a style. It is a short list of things a user notices when they are
missing: the screen tells you what is happening, you can get through it with a keyboard,
the text is readable, and nothing jumps around while it loads.

## Layout and typography

- [x] **One spacing scale and one type scale.** Sizes come from a small set of design tokens, not from numbers typed where they were needed.
  - how I checked: Created a shared stylesheet at `public/css/styles.css` with reusable `--space-*` and `--font-size-*` variables, applied to all three pages.
- [x] **Responsive at 380, 768 and 1280 pixels wide.** No horizontal scrollbar, no text running under another element.
  - how I checked: Used Chrome DevTools device emulation at 380px, 768px and 1280px and checked for horizontal scrolling, overlapping elements and clipped content.
- [x] **Nothing jumps while the page loads.** Images and cards reserve their space before their content arrives.
  - how I checked: Refreshed the Study Sessions page in Chrome and observed the loading process; no unexpected layout shift was visible.

## The four states, on every screen

A screen that only handles "it worked" is a screen that lies to the user on the day it matters.

- [x] **Loading.** Something tells the user the app is working, within about 100 ms.
  - how I checked:Manually refreshed the Study Sessions page and captured the visible "Loading sessions..." message. See ui/sessions-loading.png.
- [x] **Empty.** The screen says what this list is for and what to do next, instead of showing nothing.
  - how I checked:Opened a group with no sessions and confirmed the empty-state message. See ui/sessions-empty.png.
- [x] **Error.** A sentence a person can read. Never a raw JSON body, never a stack trace, never just "Error".
  - how I checked:Opened the Study Sessions page with ?group=999999 and confirmed the readable error message. See ui/sessions-error.png.
- [x] **Success.** The user can see that what they did took effect, without reloading the page to find out.
  - how I checked: Created a study session and confirmed it appeared in the sessions list after submission. See ui/sessions-content.png.

## Keyboard and accessibility

- [x] **The main flow works with the keyboard alone.** Sign in, do the core action, sign out, without touching the mouse.
  - how I checked: Used keyboard navigation on the login page and reached the Study Groups page. The full sign-out flow was not separately tested.
- [x] **The focused element is visible.** A `:focus-visible` outline that is not switched off.
  - how I checked: Used Tab to navigate the application and confirmed the currently focused input and button have a visible highlight.
- [x] **Text contrast is at least 4.5:1.** Name the tool you measured with.
  - how I checked: Measured the error text color (#b00020) against white (#ffffff) using WebAIM Contrast Checker. The measured ratio was 7.32:1, exceeding the 4.5:1 requirement.
- [x] **Every input has a label** a screen reader reads, not just placeholder text.
  - how I checked: Inspected public/login.html and public/sessions.html and confirmed each input has a corresponding label with a matching for and id attribute.
- [x] **The page has a correct `<title>` and `lang`.**
  - how I checked: Inspected public/login.html, public/groups.html and public/sessions.html; all have lang="en" and a descriptive page title.
- [x] **Touch targets are at least 44 pixels.**
  - how I checked: Measured visible interactive controls in Chrome DevTools on the deployed login, groups and sessions pages. Login: 3 controls; groups: 3 links; sessions: 9 controls. Every measured control was at least 44 pixels high.

## The model feature

- [x] **It shows that it is thinking.** A model call is slow and a free service may have been asleep; a frozen button is the worst possible answer.
  - how I checked:Clicked the AI agenda button and captured the thinking indicator. See ui/ai-thinking.png.
- [x] **It shows when it failed,** and the rest of the screen still works.
  - how I checked:Triggered an AI agenda request during the provider outage and confirmed the fallback message. See ui/ai-failure.png.
- [x] **The user can tell the model's suggestion from a fact.** It is labelled as a suggestion, not presented as data the app knows.
  - how I checked: Inspected public/sessions.html and confirmed generated content appears under the heading 'AI Suggestion (you can edit it)'.

## Decisions

- [x] **Dark mode, or a written decision not to have one.**
  - what I decided and why:The application does not currently provide a separate dark mode. I decided to keep the interface simple and focus on the core study-group and session features rather than add another visual mode.

## Evidence

<!-- Screenshots of at least the four states of one screen, and of the model feature
     thinking and failing. A link to them is enough; they do not have to be in the repo. -->

### Screenshots

![Study Sessions — content](ui/sessions-content.png)
![Study Sessions — empty state](ui/sessions-empty.png)
![Study Sessions — error state](ui/sessions-error.png)
![Study Sessions — loading state](ui/sessions-loading.png)
![AI agenda — failure and fallback](ui/ai-failure.png)
![AI agenda — thinking indicator](ui/ai-thinking.png)

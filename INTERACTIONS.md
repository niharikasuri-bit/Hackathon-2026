# Health Campaign Calendar: interactions in the prototype

Every interaction in the prototype, screen by screen: what you click, hover, type or select, and what happens.

Live: https://niharikasuri-bit.github.io/Hackathon-2026/#/view

This is a prototype: nothing is sent anywhere. Sign-up, campaigns, follows and messages are kept in the browser (localStorage), so they stay after a reload and are cleared with the browser's site data.

---

## Screens and addresses

| Address | Screen | Signed in? |
|---|---|---|
| `#/view` | Globe page: the public home | No |
| `#/view/country/XXX` | Calendar for one country (for example `#/view/country/TCD`) | No |
| `#/view/all` | Calendar for all countries | No |
| `#/login` | Sign-up wizard | No |
| `#/home` | Home | Yes |
| `#/my` | My Campaigns | Yes |
| `#/add` | Add Campaign | Yes |
| `#/profile` | My Profile | Yes |
| `#/changes/ID` | Change Log for one campaign | Yes |

**Navigation rules**
- When signed in, the browser Back button cannot fall out of the signed-in pages onto the public globe or sign-up. Links to the public calendar are the deliberate way out.
- Any unknown address opens the globe page.

---

## 1. Globe page (`#/view`)

**Header**
- **Add Campaign to Calendar**: opens sign-up (`#/login`).

**Country search card** ("See health campaigns running in a country")
- Searchable dropdown: type a country name to narrow the list.
- Picking a country opens its calendar (`#/view/country/XXX`).

**Globe**
- **Turning:**
  - Turns slowly on its own.
  - Drag, or swipe with two fingers on a trackpad, to turn it by hand. It pauses for a moment after a swipe, then carries on.
- **Pause / play** button: stops or starts the turning. It starts paused for people who have "reduce motion" switched on.
- **Colours:** each country with campaigns is filled with the colour of the disease running there today, or else of its next campaign. Countries with a campaign running today pulse.
- **Hover a country:** a card shows the country, its number of campaigns, and disease counts grouped under Running today, Coming up and Finished (for example "Polio - 2 campaigns").
- **Click a country:** opens its calendar.

**Summary pill** ("On the calendar: N campaigns running today in N countries")
- Shows the totals and updates when the legend filters change. Not clickable.

**Legend under the globe** (Polio, Measles, Malaria, NTDs, Vitamin A deficiency, Running today)
- Click a disease to show only that disease on the globe; click it again to show all.
- Click **Running today** to show only countries with a campaign running today.
- **Show all** appears while a filter is on and clears it.

**Kalenda** (see section 9): bottom-right.

---

## 2. Calendar pages (`#/view/country/XXX`, `#/view/all`)

**Top**
- **Back**: returns to the page you came from.
- **Heading:** the country (or "All countries"), with tags for the number of campaigns and how many are running today.

**Filter panel (left)**
- **Country:** multiselect. Changing it changes the page; chips show each country, with **Clear All**. One country shows its name in the box instead of "1 selected".
- **Disease:** one choice ("All diseases", or one disease). Each option shows its count, for example "Polio - 2 campaigns".
- **Campaign Type, Organisation Running the Campaign, Platform Used:** dropdowns that filter the calendar at once.
- **Small screens:** the panel slides in from the side with a **Filter** button. **Close** or **Escape** shuts it and returns focus to the Filter button.

**Date bar**
- **Date field:** opens a date picker. Days with campaigns are marked. Click outside or press **Escape** to close it; focus returns to the field.
- **Today:** jumps back to today.
- **Previous / Next** arrows: move by a day, week, month or year, depending on the view.
- **Day / Week / Month / Year:** switch the view.

**Keyboard shortcuts** (when not typing in a field)

| Key | Action |
|---|---|
| T | Today |
| D | Day view |
| W | Week view |
| M | Month view |
| Y | Year view |
| ← / → | Previous / next |

**Month view**
- **Week label** on the left (for example "14–20 Dec"): opens that week.
- **Day number:** opens that day. Today is shown as an orange circle.
- **Campaign bar:**
  - Hover: a card shows the campaign, disease, country and dates (country only, no districts).
  - Click: opens the campaign details.
  - A co-delivered campaign lists every disease.
- **"+N more"** on a busy day: opens that week.

**Week and Day views**
- Every campaign on those days is listed. Choosing a day scrolls to it (smoothly, or instantly when "reduce motion" is on).

**Year view**
- Months with a campaign count; click a month to open it.

**Timeline**
- One row per campaign; it scrolls sideways.
- Hover a round for its dates; click it for the details.

**Campaign details panel** (opens from any bar or card)
- Shows the campaign, organisation, disease(s), what is delivered, dates and every round, boundaries, stage and platform.
- **Follow:** opens a short form to get updates. After following, the button reads **Following**; clicking it again stops following and shows a note.
- **Add to my calendar:** a menu with:
  - Google Calendar or Outlook (opens in a new tab).
  - A calendar file (.ics) to download. A campaign with several rounds downloads every round.
- **View all campaign boundaries:** downloads the boundaries as a CSV file.
- **Close** or **Escape** shuts it; focus returns to the bar you opened it from.

**Toasts** (for example "Calendar file downloaded with 3 campaigns…"): disappear after about 3 seconds.

**Kalenda**: bottom-right, always visible on these pages.

---

## 3. Sign-up wizard (`#/login`)

There are 6 steps. A segmented bar and "Step N of 6" show where you are. **Back** goes to the previous step.

**Every step**
- Split card: an illustration on the left that changes as you answer, and the question on the right.
- Required fields have a red asterisk. A missing answer shows an error under the field.

**Step 1 – Sign up with Google**
- One demo account is shown. **Continue as Amina** goes on.
- Nothing is sent to Google.

**Step 2 – Select your language**
- English, Français, Português or Kiswahili. The speech bubble for the chosen language turns orange.

**Step 3 – What should we call you?**
- Filled in from the Google account; it can be changed.

**Step 4 – Tell us about your organisation**
- Organisation name and type of organisation.

**Step 5 – Where are you located?**
- "We use this to send you campaigns coming up in your country."
- One country, from a searchable dropdown.
- The illustration's map pin, country tag and "Coming up" notice turn orange and blue once a country is chosen.

**Step 6 – Add your logo** (optional)
- Upload a logo, or **Skip for Now**.
- **Finish** or **Skip for Now** completes sign-up.

**After sign-up:** opens Add Campaign.

---

## 4. Home (`#/home`)

**Left navigation:** Home, My Campaigns, My Profile.

**Top bar**
- **Bell:**
  - Shows the number of unread updates.
  - Click it to jump to the Updates section; focus moves there.
- **Organisation name:** opens My Profile.

**Country search card:** same as on the globe page. Picking a country opens its calendar.

**Metric cards**
- The four cards: My campaigns, Campaigns at the same time as yours, New updates, Other campaigns (next 3 months).
- Clicking a card **scrolls smoothly to its section, moves focus there and briefly highlights it**.
- **Other campaigns card:** reads "In Chad", or "In all countries" when no country is set.

**My campaigns section**
- Cards for your campaigns.
- **View All My Campaigns** opens My Campaigns; **Add Campaign** opens Add Campaign.

**At the same time as yours**
- Other organisations' campaigns on the same days as yours in the same country, with dates and shared boundaries.
- **View** opens that country's calendar.

**Updates**
- Changes to campaigns you follow. Unread items have a dot and a "new" label.
- **Mark All as Read** clears the dots, the labels and the bell's count. The button stays.

**Other organisations' campaigns**
- Cards for the next 3 months. Each card opens that country's calendar.
- **See All Campaigns** opens the country's calendar.

**Kalenda**: bottom-right, always visible.

---

## 5. My Campaigns (`#/my`)

**Header**
- **Add Campaign** opens Add Campaign.

**Success banner** after adding a campaign ("Your campaign is on the calendar")
- **See It on the Calendar:** opens the country's calendar on the campaign's start date.
- **Disappears by itself after 1 minute.**

**List / Cards toggle:** switches between a table and cards.

**Table columns**
- Campaign (with a disease tag per disease), Country, Dates.
- Status:
  - Ongoing / Completed: from the dates.
  - Planned: before the start date.
  - Confirmed: campaigns from the HCM Console.
- Added through: platform logo.
- Followers: right-aligned.
- Actions: left-aligned.

**Row actions**
- **Delete:** asks for a reason in a popup, then removes the campaign and logs it.
- **Change Log** (campaigns added on the calendar): opens that campaign's log.
- **Edit** (campaigns added on the calendar): asks for a reason, then opens an edit popup; saving shows a toast.
- **Edit in DHIS2 / HCM Console / …** (campaigns from another system): opens that system in a new tab.

**Kalenda**: bottom-right, always visible.

---

## 6. Add Campaign (`#/add`)

**Choose how to add**
- **Connect a platform:** DHIS2, HCM Console, CommCare and others.
  - **Sign in:** a box for that platform, with "What We Read" (campaign names, dates and boundaries).
  - **Pick campaigns:** found campaigns are listed with their country and dates; tick each one to add.
- **Upload a file.**
- **Add details manually.**

**Manual steps:** Type → When → Where → Stage. A summary box on the right fills in as you answer.

**Type**
- **Disease:** a multiselect.
  - Choose one disease → one **Campaign type** dropdown. Its last option is **Co-delivery (more than one campaign together)**.
  - Choose two or more diseases (co-delivery) → one **Campaign type** dropdown per disease. Co-delivery is not offered there.
  - One disease shows its name in the box, with no chip.
  - Polio offers Immunisation campaign and Polio.

**When**
- Start and end dates.
- **Campaign events** (optional), in a grey box:
  - Add events with names and dates.
  - The **cross** removes the whole events box.

**Where**
- Country, then boundaries level by level. Each level is a multiselect.

**Stage**
- Planning, All planned or Ongoing. Ongoing is chosen automatically when the start date has passed.

**Publish:** runs the clash check (section 7).

**Errors**
- Field errors appear under the field.
- Other errors show in a red toast for about 6 seconds.

**Kalenda:** not shown here, so it never covers the form buttons.

---

## 7. Clash check and messaging

**When a campaign is flagged**
- The other campaign shares at least one boundary with yours and the match is **60% or more**.
- Campaigns in different boundaries are never flagged.
- A match of 95% or more is treated as possibly the same campaign.

**Score**
- Same disease: 40%.
- Overlapping days: up to 30%.
- Shared boundaries: up to 30%.
- Strong match: 80% or more. Good match: 60–79%.

**Clash alert**
- Heading: "Campaign Runs at the Same Time", or "Campaign May Already Be on the Calendar" for a likely duplicate.
- Several matches: buttons at the top switch between them.
- **Comparison table** (Detail | Your campaign | This campaign | Result), with a tag per row:
  - **Match**
  - **N days in common** / **N boundaries in common**
  - **Different**
- **What You Can Do:** suggestions in a blue info box.
- **Buttons:**
  - **Skip and Add My Campaign:** adds the campaign.
  - **View Their Campaign:** opens their details.
- **Cross:** closes it; your draft stays as it was.

**Their Campaign popup** (the alert closes; your draft is kept)
- Logo, name, organisation, disease, what is delivered, dates and rounds, boundaries and stage.
- **Buttons:**
  - **Skip and Add My Campaign**
  - **Send a Message**
- **Cross:** back to your draft.

**Message popup**
- Blue heading "Message to …" with a description.
- **Match box:** red for a strong match, amber for a good one. It lists the score, % of days overlapping, % of boundaries shared, and whether the campaign type matches.
- **Your request or idea:** optional text box.
- **Sticky bottom block:**
  - Two tick boxes: "I agree to share my campaign details…" and "I agree to share my name and email…".
  - **Cancel** and **Send Message.** Send Message stays disabled until **both** boxes are ticked.
- The content above scrolls behind the sticky block on small screens.

**Message Sent Successfully popup**
- Green tick, and "We sent your message to … by email. In the meantime, you can add your campaign to the calendar."
- **Add My Campaign:** adds the campaign and opens My Campaigns.
- **Cross:** back to your draft.

---

## 8. My Profile (`#/profile`) and Change Log (`#/changes/ID`)

**My Profile**
- Shows the organisation name, type, country and logo.
- **Add Logo / Change Logo:** pick an image; the new logo shows at once with a toast ("Logo changed…") for about 4 seconds.

**Change Log**
- Breadcrumb: Home / My Campaigns / Change Log.
- A table of every change, newest first: date and time, what changed (for example "Changed the boundaries from … to …"), and the reason ("Not given" if none).
- Opened from a campaign's row, it shows only that campaign.

---

## 9. Kalenda (chat helper)

**Where it appears:** the globe page, the calendar pages, Home and My Campaigns. Always bottom-right, in the same spot and the same size, and always visible. It is not shown on Add Campaign, sign-up, My Profile or Change Log.

**Opening and closing**
- **Ask Kalenda:** opens the chat. The avatar waves on hover or keyboard focus.
- **Escape** or **Close** shuts it; **Start a new chat** clears it.

**Language:** English, Français or Português. All words, answers and the voice change with it.

**Asking**
- **Typing:** type a question, or tap a suggested question (blue chips).
- **Voice:** a microphone button, in browsers that support it.
- **Context:** on a country page, "here" means that country. Moving to another country adds a note to the chat.

**Answers**
- A typing indicator, then a card with dates and campaigns.
- **See all N campaigns** (small secondary button): opens the calendar.
- After an answer, the chat scrolls to your last question.

**Listen**
- Reads the answer aloud.
- While reading, the answer is highlighted and each word is marked as it is read.
- The button reads **Stop reading** while speaking.

**Feedback:** thumbs up / down on the right, then "Thanks for telling me." as a reply.

---

## Accessibility (built into all of the above)

- **Keyboard:** everything works by keyboard. Popups and panels return focus to where you were.
- **Escape** closes menus, pickers, panels and the chat.
- **Smooth scrolling:** switches to instant when "reduce motion" is on, and the globe starts paused.
- **Contrast:** text and controls meet WCAG 2.2 AA contrast. Disabled buttons use dark grey text on light grey.
- **Screen readers:**
  - Icons are hidden from them.
  - Every control has a readable name.
  - Required fields say "(required)".

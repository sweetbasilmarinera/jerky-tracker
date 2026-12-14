# Jerky Batches

An iPad page for logging jerky batches. You enter the date, batch number, best before date, start and final weight, number of bags, then the readings for each dehydrator in use (temp at 2 hr, temp at 5 hr, final temp, water activity). When a batch is marked done it is saved to a Google Sheet. If you edit a finished batch later, its row in the sheet is updated. Every batch can be printed as a one-page record with lines for name, signature and date.

## Files

- `index.html`: the page. GitHub Pages hosts it.
- `Code.gs`: the Google Apps Script that saves batches into the sheet.

## Setup

### 1. Connect the Google Sheet (about 5 minutes, on a computer)

1. Create a new Google Sheet, for example "Jerky Batches".
2. In the sheet, open **Extensions > Apps Script**.
3. Delete whatever is in the editor, paste in all of `Code.gs`, and click **Save**.
4. Click **Deploy > New deployment**. Click the gear next to "Select type" and choose **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
5. Click **Deploy**, then approve the permissions. Google will warn that the app isn't verified. Click **Advanced**, then **Go to project (unsafe)**. This is normal for your own script.
6. Copy the **Web app URL**. It ends in `/exec`.

A "Batches" tab with column headers is created the first time a batch is saved.

### 2. Set up the iPad

1. Open the GitHub Pages link in Safari.
2. Paste the Web app URL into the yellow box and tap **Save link**.
3. Tap the Share button, then **Add to Home Screen**. If there's an **Open as Web App** switch, turn it **off**, then tap **Add**. The iPad blocks printing in web app mode, so the icon needs to open in Safari for **Print** to work.

The link is stored on that iPad only. Any other device needs it pasted once too. You can change it later under **Google Sheet settings** at the bottom of the batch list.

## How it saves

- In-progress batches are kept on the iPad while he works on them.
- **Mark batch done** (tap twice) saves the batch to the sheet as a new row.
- Opening a finished batch, changing a number, and tapping **Save changes to sheet** updates that same row. It doesn't add a new one.
- If the iPad is offline, the batch shows **Not saved yet** and saves when he taps **Try again**. It also tries again each time the page opens.
- When the page opens, it loads finished batches from the sheet, so they show on any device.

## If you change Code.gs later

Use **Deploy > Manage deployments**, then edit the existing deployment and pick **New version**. That keeps the same URL.

Live at https://sweetbasilmarinera.github.io/jerky-tracker/

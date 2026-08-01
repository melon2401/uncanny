# Privacy

Uncanny has no server, account, analytics or tracking.

- **Checking a page.** When you press Check, the extension takes six frames from the video in the current tab. They stay in memory until you check another video or close the panel.
- **Checking a file.** The file is read in your browser and never uploaded.
- **Save test sample.** Writes the six frames, your label and the video's link to a file on your computer, only when you press the button.
- **The website** downloads the detector from GitHub Pages the first time you check a file and keeps it in your browser's cache. GitHub can see that request, like any page visit.

Permissions: `activeTab` and `scripting` let the extension read the video on the tab where you clicked its icon. `sidePanel` lets it open beside the page.

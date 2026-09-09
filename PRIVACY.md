# Privacy

Uncanny has no server, account, analytics or tracking.

- **Checking a page.** When you click the button, the extension takes six frames from the video. They stay in memory until you move to another video or close the tab. It also looks for the site's own AI label on or just below the video. Nothing is read before you click.
- **Your site choices.** The sites you switch off or add are saved with Chrome's own sync storage, so they follow your Chrome profile. Nothing else is saved.
- **Checking a file on the website.** The file is read in your browser and never uploaded.
- **Save test sample.** Writes the six frames, your label and the video's link to a file on your computer, only when you press the button.
- **The website** downloads the detector from GitHub Pages the first time you check a file and keeps it in your browser's cache. GitHub can see that request, like any page visit.

Permissions: the extension runs on YouTube, Instagram and TikTok so it can show its button. `activeTab` and `scripting` let it check a video on another page when you click the toolbar icon. `storage` keeps your site choices. If you add a site, Chrome asks you to allow access to that one site. `offscreen` gives the detector a hidden page to run in.

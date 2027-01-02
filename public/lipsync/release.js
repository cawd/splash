// Everything the site shows about releases. This file is public.
window.RELEASE = {
  name: 'LipSync',
  version: '1.0.9', // Matches the release tag
  build: '1798859562', // Matches the app's build number

  // Set `url` to a public download to turn the button into a direct link.
  // While it is null, the button explains that the download is coming soon.
  download: {
    url: 'https://github.com/cawd/lipsync/releases/latest/download/LipSync.dmg',
    size: '119 MB', // Size of LipSync.dmg
    notify: null, // optional link for updates, e.g. 'mailto:…' or a waitlist URL
  },

  // Serves latest.json from the newest GitHub release. Newer versions found
  // there replace the version, build and size above and top the changelog.
  // What is written here shows until then, and whenever it can't be loaded.
  feed: '/lipsync/latest.json',

  requirements: {
    summary: ['macOS 15+', 'iPhone with Face ID'], // Shown under the download button
    list: [
      ['Mac', 'Apple silicon, macOS 15 or later'],
      ['iPhone', 'iPhone with Face ID, iOS 18 or later'],
      ['Storage', '12 GB for setup and local models'],
      ['Connection', 'Both devices on the same Wi-Fi'],
      ['Language', 'English'],
    ],
  },

  // Newest first. Each note is [lead, detail].
  changelog: [
    {
      version: '1.0.9',
      date: '2027-01-01',
      notes: [
        ['Simpler hint.', 'A cleaner hint shows how to start reading from your Mac or iPhone.'],
      ],
    },
    {
      version: '1.0.8',
      date: '2027-01-01',
      notes: [
        ['First-use guide.', 'A new screen shows how to start your first reading from your Mac or iPhone.'],
        ['Steadier live text.', 'Text in the status box now stays steady as new lines appear.'],
      ],
    },
    {
      version: '1.0.7',
      date: '2027-01-01',
      notes: [
        ['Right display.', 'The floating pill now appears on the display you’re working on.'],
        ['Consistent status box.', 'The status box looks more consistent and grows with your text while you read.'],
        ['Keyboard control.', 'Every item in the menu bar menu now works from the keyboard.'],
      ],
    },
    {
      version: '1.0.6',
      date: '2027-01-01',
      notes: [
        ['New menu bar menu.', 'The menu bar menu has a fresh design.'],
        ['Named Macs.', 'Your Mac shares its name with your iPhone, so the iPhone app can label saved Macs.'],
      ],
    },
    {
      version: '1.0.5',
      date: '2027-01-01',
      notes: [
        ['Steadier tracking.', 'Face tracking holds up better over Wi-Fi.'],
        ['One-key shortcut.', 'A single modifier key can now be your hold-to-read shortcut.'],
        ['Restyled status.', 'The disconnected status box has a new look.'],
      ],
    },
    {
      version: '1.0.4',
      date: '2027-01-01',
      notes: [
        ['Drag to allow typing.', 'Drag LipSync into System Settings to grant permission.'],
        ['Hourly update checks.', 'LipSync checks for updates every hour and when you return to the app.'],
      ],
    },
    {
      version: '1.0.3',
      date: '2027-01-01',
      notes: [
        ['Redesigned setup.', 'An illustrated iPhone guides each step.'],
        ['Clearer errors.', 'Setup explains more clearly what went wrong.'],
      ],
    },
    {
      version: '1.0.2',
      date: '2027-01-01',
      notes: [
        ['Quieter pill.', 'The floating pill now appears only while you read or review.'],
        ['Menu bar icon.', 'Get quick access to LipSync from the menu bar.'],
        ['Faster updates.', 'Updates are smaller, and future ones download in the background.'],
      ],
    },
    {
      version: '1.0.1',
      date: '2027-01-01',
      notes: [
        ['Easier install.', 'The download now opens to a drag-and-drop installer.'],
        ['Simpler setup.', 'The first setup screen is simpler.'],
      ],
    },
    {
      version: '1.0.0',
      date: '2027-01-01',
      notes: [
        ['Silent dictation.', 'Live captions as you mouth a phrase, then the text is typed at your cursor.'],
        ['Self improvement.', 'Correct a misread word and LipSync remembers it next time. Turn it on in Learning.'],
        ['No time limit.', 'Dictate for as long as you like. If the connection drops, what you’ve said so far is saved to History.'],
        ['Shortcuts.', 'A few words expand into a full message.'],
        ['Wireless pairing.', 'Your iPhone connects over Wi-Fi and reconnects on its own.'],
        ['History.', 'Your last 50 phrases, kept on your Mac.'],
      ],
    },
  ],
};

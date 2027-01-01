// Everything the site shows about releases. This file is public.
window.RELEASE = {
  name: 'LipSync',
  version: '1.0.0', // Matches the release tag
  build: '1',     // Matches the app's build number

  // Set `url` to a public download to turn the button into a direct link.
  // While it is null, the button explains that the download is coming soon.
  download: {
    url: 'https://github.com/cawd/lipsync/releases/latest/download/LipSync.dmg',
    size: null,   // e.g. '12 MB'
    notify: null, // optional link for updates, e.g. 'mailto:…' or a waitlist URL
  },

  requirements: {
    summary: ['macOS 15+', 'iPhone with Face ID'], // Shown under the download button
    list: [
      ['Mac', 'Apple silicon, macOS 15 or later'],
      ['iPhone', 'iPhone with Face ID, iOS 18 or later'],
      ['Storage', 'About 12 GB free for setup, including 6.8 GB of models'],
      ['Connection', 'Both devices on the same Wi-Fi'],
      ['Language', 'English'],
    ],
  },

  // Newest first. Each note is [lead, detail].
  changelog: [
    {
      version: '1.0.0',
      date: '2027-01-01',
      notes: [
        ['Silent dictation.', 'Live captions as you mouth a phrase, then the text is typed at your cursor.'],
        ['Self improvement.', 'Correct a misread word and LipSync remembers it next time. Turn it on in Settings.'],
        ['No time limit.', 'Dictate for as long as you like. If the connection drops, what you’ve said so far is saved to History.'],
        ['Shortcuts.', 'A few words expand into a full message.'],
        ['Wireless pairing.', 'Your iPhone connects over Wi-Fi and reconnects on its own.'],
        ['History.', 'Your last 50 phrases, kept on your Mac.'],
      ],
    },
  ],
};

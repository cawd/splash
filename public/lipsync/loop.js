// What happens in media/iphone.mp4, so the Mac view can follow it.
// Update this file whenever the video changes. Times are seconds into the video.
window.LOOP = {
  // The moment shown in media/iphone.jpg, used when the video doesn't play.
  still: 4.2,

  // start: the hold begins. words: when each word appears. stop: the hold ends. done: the final text arrives.
  readings: [
    { start: 1.1, words: [1.75, 1.92, 2.26, 2.59, 2.92, 3.29, 3.62], stop: 5.13, done: 5.87, text: 'add a dark mode toggle to settings' },
  ],
};

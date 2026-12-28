/**
 * Auto-synced fallback for js/hero-videos.json (for direct file:/// loading).
 * Owner-supplied videos only — add additional MP4/WebM files in assets/videos/
 * and mirror entries in both js/hero-videos.json and js/hero-videos.js.
 */
window.HERO_VIDEOS = {
  "intervalMs": 3000,
  "transitionMs": 600,
  "note": "Owner-supplied homepage hero videos. Add more entries under 'videos' (e.g. assets/videos/hero-2.mp4) to cycle every 3 seconds with a 600ms crossfade. Synced fallback: js/hero-videos.js.",
  "videos": [
    {
      "src": "assets/videos/showreel.mp4",
      "type": "video/mp4",
      "poster": "assets/media/hindu-wedding/hindu-wedding-0049-full.webp",
      "title": "Miracle Weddings Cinematic Showreel"
    }
  ],
  "fallbackImages": [
    {
      "src": "assets/media/hindu-wedding/hindu-wedding-0049-full.webp",
      "alt": "Hindu Wedding couple smiling during ceremony",
      "objectPosition": "center 24%"
    },
    {
      "src": "assets/media/brahmin-wedding/brahmin-wedding-0188-full.webp",
      "alt": "Brahmin Wedding couple smiling in jasmine garlands",
      "objectPosition": "center 24%"
    },
    {
      "src": "assets/media/christian-wedding/christian-wedding-0080-full.webp",
      "alt": "Christian Wedding couple outside white cathedral",
      "objectPosition": "center 22%"
    },
    {
      "src": "assets/media/pre-wedding/pre-wedding-0385-full.webp",
      "alt": "Pre & Post Wedding couple framed by flowers",
      "objectPosition": "center 40%"
    },
    {
      "src": "assets/media/portraits/portraits-0094-full.webp",
      "alt": "Evening reception couple portrait under fairy lights",
      "objectPosition": "center 18%"
    }
  ]
};

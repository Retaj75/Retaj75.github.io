/* Personal writing is intentionally left in the commented HTML placeholders.
   Change the GitHub values here; all regular site navigation stays available. */
globalThis.MS_PAC_CONFIG = Object.freeze({
  githubUsername: 'Retaj75',
  websiteRepository: 'Retaj75.github.io',
  // Visual pacing. Leave these defaults for a gentler, camera-smoothed run.
  motion: {maxSpeed:6.5,followTime:.28,cameraTime:.26,cameraDeadzone:1.1},
  stages: [
    { id: 'home', label: 'Home', event: 'READY!', kind: 'ready', x: 12, y: 21, source: 'home-title', color: 'pink' },
    { id: 'about', label: 'About', event: 'POWER PELLET', kind: 'power', x: 1, y: 21, source: 'about-title', color: 'pink' },
    { id: 'qualifications', label: 'Qualifications', event: 'GHOST CAUGHT', kind: 'ghost', points: 200, x: 1, y: 5, source: 'qualifications-title', color: 'pink' },
    { id: 'activities', label: 'Activities', event: 'FRUIT BONUS', kind: 'fruit', points: 300, x: 6, y: 5, source: 'activities-title', color: 'pink' },
    { id: 'projects', label: 'Project 1', event: 'POWER PELLET', kind: 'power', x: 23, y: 1, source: 'project-1-title', color: 'cyan' },
    { id: 'project-2', label: 'Hour of Code', event: 'GHOST CAUGHT', kind: 'ghost', points: 400, x: 23, y: 5, source: 'project-2-title', color: 'cyan' },
    { id: 'project-3', label: 'Robotics', event: 'GHOST CAUGHT', kind: 'ghost', points: 800, x: 23, y: 21, source: 'project-3-title', color: 'cyan' },
    { id: 'skills', label: 'Skills', event: 'FRUIT BONUS', kind: 'fruit', points: 500, x: 11, y: 17, source: 'skills-title', color: 'lilac' },
    { id: 'finish', label: 'Level clear', event: 'LEVEL CLEAR!', kind: 'clear', x: 12, y: 9, source: 'finish-title', color: 'lilac' }
  ]
});

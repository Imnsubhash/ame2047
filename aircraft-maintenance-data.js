// Shared data for the Aircraft Maintenance Engineering module and topic pages.
window.AME = {
  topics: [
    { slug: 'key-words', name: 'Key Words', icon: '🔑' },
    { slug: 'numericals', name: 'Numericals', icon: '🧮' },
    { slug: 'practical-simulators', name: 'Practical Simulators', icon: '🛠️' },
    { slug: 'notes', name: 'Notes', icon: '📝' },
    { slug: 'practice-quiz', name: 'Practice Quiz', icon: '❓' },
    { slug: 'diagrams-and-videos', name: 'Diagrams & Videos', icon: '🎬' }
  ],
  // Sections that open their own page instead of the generic topic page, per module number.
  links: {
    3: { 'practice-quiz': 'ModuleMock.html', 'practical-simulators': 'practical-simulators.html' }
  },
  // Extra sections shown only on the listed module's page, after the shared topics.
  extras: {
    3: [
      { name: 'Mock Test: 7 Tests', icon: '⭐', href: 'ModuleMock.html' },
      { name: 'DGCA Questions Topic-wise', icon: '📚', href: 'aircraft-dgca-m3-questions.html' }
    ],
    4: [{ name: 'DGCA Questions Topic-wise', icon: '📚', href: 'aircraft-dgca-m4-questions.html' }],
    5: [{ name: 'DGCA Questions Topic-wise', icon: '📚', href: 'aircraft-dgca-m5-questions.html' }],
    6: [{ name: 'DGCA Questions Topic-wise', icon: '📚', href: 'aircraft-dgca-m6-questions.html' }],
    8: [{ name: 'DGCA Questions Topic-wise', icon: '📚', href: 'aircraft-dgca-m8-questions.html' }],
    9: [{ name: 'DGCA Questions Topic-wise', icon: '📚', href: 'aircraft-dgca-m9-questions.html' }],
    10: [
      { name: 'For Dec Session Special', icon: '⭐', href: 'aircraft-dgca-m10-dec-session-special.html' },
      { name: 'Practice Exam: 1,200+ Questions', icon: '📝', href: 'aircraft-dgca-m10-practice-exam.html?set=bank' },
      { name: 'DGCA Questions Topic-wise', icon: '📚', href: 'aircraft-dgca-m10-questions.html' }
    ],
    14: [{ name: 'DGCA Questions Topic-wise', icon: '📚', href: 'aircraft-dgca-m14-questions.html' }],
    17: [{ name: 'DGCA Questions Topic-wise', icon: '📚', href: 'aircraft-dgca-m17-questions.html' }]
  },
  modules: {
    1: 'Foundation of Aviation Theory',
    2: 'Aircraft Fundamentals and Systems',
    3: 'Electrical Fundamentals',
    4: 'Electronic Fundamentals',
    5: 'Digital Techniques / Electronic Instrument Systems',
    6: 'Materials and Hardware',
    7: 'Maintenance Practices',
    8: 'Basic Aerodynamics',
    9: 'Human Factors',
    10: 'Aviation Legislation',
    11: 'Turbine Aeroplane Aerodynamics, Structures and Systems',
    12: 'Piston Aeroplane Aerodynamics, Structures and Systems',
    13: 'Helicopter Aerodynamics, Structures and Systems',
    14: 'Propulsion',
    15: 'Gas Turbine Engine',
    16: 'Piston Engine',
    17: 'Propeller'
  }
};

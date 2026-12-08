window.SUNSIGNS = window.SUNSIGNS || {};

window.SUNSIGNS.SIGN_ORDER = [
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpio',
  'sagittarius',
  'capricorn',
  'aquarius',
  'pisces',
];

window.SUNSIGNS.SIGNS = {
  aries: {
    id: 'aries',
    icon: './img/aries.png',
    element: 'fire',
    quality: 'cardinal',
    rulingPlanet: 'Mars',
    birthStart: { month: 3, day: 21 },
    birthEnd: { month: 4, day: 20 },
    bestMatches: ['leo', 'sagittarius', 'libra'],
  },
  taurus: {
    id: 'taurus',
    icon: './img/taurus.png',
    element: 'earth',
    quality: 'fixed',
    rulingPlanet: 'Venus',
    birthStart: { month: 4, day: 21 },
    birthEnd: { month: 5, day: 21 },
    bestMatches: ['virgo', 'cancer', 'capricorn'],
  },
  gemini: {
    id: 'gemini',
    icon: './img/gemini.png',
    element: 'air',
    quality: 'mutable',
    rulingPlanet: 'Mercury',
    birthStart: { month: 5, day: 22 },
    birthEnd: { month: 6, day: 21 },
    bestMatches: ['libra', 'aquarius', 'aries'],
  },
  cancer: {
    id: 'cancer',
    icon: './img/cancer.png',
    element: 'water',
    quality: 'cardinal',
    rulingPlanet: 'Moon',
    birthStart: { month: 6, day: 22 },
    birthEnd: { month: 7, day: 23 },
    bestMatches: ['pisces', 'scorpio', 'taurus'],
  },
  leo: {
    id: 'leo',
    icon: './img/leo.png',
    element: 'fire',
    quality: 'fixed',
    rulingPlanet: 'Sun',
    birthStart: { month: 7, day: 24 },
    birthEnd: { month: 8, day: 23 },
    bestMatches: ['aries', 'sagittarius', 'libra'],
  },
  virgo: {
    id: 'virgo',
    icon: './img/virgo.png',
    element: 'earth',
    quality: 'mutable',
    rulingPlanet: 'Mercury',
    birthStart: { month: 8, day: 24 },
    birthEnd: { month: 9, day: 23 },
    bestMatches: ['taurus', 'capricorn', 'cancer'],
  },
  libra: {
    id: 'libra',
    icon: './img/libra.png',
    element: 'air',
    quality: 'cardinal',
    rulingPlanet: 'Venus',
    birthStart: { month: 9, day: 24 },
    birthEnd: { month: 10, day: 23 },
    bestMatches: ['gemini', 'leo', 'aquarius'],
  },
  scorpio: {
    id: 'scorpio',
    icon: './img/scorpio.png',
    element: 'water',
    quality: 'fixed',
    rulingPlanet: 'Pluto',
    birthStart: { month: 10, day: 24 },
    birthEnd: { month: 11, day: 22 },
    bestMatches: ['pisces', 'cancer', 'capricorn'],
  },
  sagittarius: {
    id: 'sagittarius',
    icon: './img/sagittarius.png',
    element: 'fire',
    quality: 'mutable',
    rulingPlanet: 'Jupiter',
    birthStart: { month: 11, day: 23 },
    birthEnd: { month: 12, day: 21 },
    bestMatches: ['aries', 'leo', 'gemini'],
  },
  capricorn: {
    id: 'capricorn',
    icon: './img/capricorn.png',
    element: 'earth',
    quality: 'cardinal',
    rulingPlanet: 'Saturn',
    birthStart: { month: 12, day: 22 },
    birthEnd: { month: 1, day: 20 },
    bestMatches: ['taurus', 'virgo', 'pisces'],
  },
  aquarius: {
    id: 'aquarius',
    icon: './img/aquarius.png',
    element: 'air',
    quality: 'fixed',
    rulingPlanet: 'Uranus',
    birthStart: { month: 1, day: 21 },
    birthEnd: { month: 2, day: 19 },
    bestMatches: ['gemini', 'libra', 'sagittarius'],
  },
  pisces: {
    id: 'pisces',
    icon: './img/pisces.png',
    element: 'water',
    quality: 'mutable',
    rulingPlanet: 'Neptune',
    birthStart: { month: 2, day: 20 },
    birthEnd: { month: 3, day: 20 },
    bestMatches: ['scorpio', 'capricorn', 'taurus'],
  },
};

window.SUNSIGNS.getSignCopy = function (lang, signId) {
  var all = window.SUNSIGNS.SIGNS_BY_LANG || {};
  var dict = all[lang] || all.en || {};
  return dict[signId] || (all.en && all.en[signId]) || {};
};

window.SUNSIGNS.getSignByBirthday = function (month, day) {
  var ORDER = window.SUNSIGNS.SIGN_ORDER;
  var SIGNS = window.SUNSIGNS.SIGNS;
  for (var i = 0; i < ORDER.length; i++) {
    var def = SIGNS[ORDER[i]];
    var s = def.birthStart;
    var e = def.birthEnd;
    if ((month === s.month && day >= s.day) || (month === e.month && day <= e.day)) {
      return def.id;
    }
  }
  return 'aries';
};

window.SUNSIGNS.getPairingReading = function (lang, mySignId, partnerSignId) {
  var S = window.SUNSIGNS;
  var ui = S.getUI(lang);
  var myDef = S.SIGNS[mySignId];
  var partnerDef = S.SIGNS[partnerSignId];
  var myCopy = S.getSignCopy(lang, mySignId);
  var partnerCopy = S.getSignCopy(lang, partnerSignId);

  var isTopMatch = myDef && myDef.bestMatches.indexOf(partnerSignId) !== -1;
  var custom = myCopy && myCopy.matches && myCopy.matches[partnerSignId];

  if (custom) {
    return {
      isTopMatch: isTopMatch,
      shortWhy: custom.shortWhy,
      fullWhy: custom.fullWhy,
      balanceTip: custom.balanceTip,
    };
  }

  var sameSign = mySignId === partnerSignId;
  var sameElement = myDef.element === partnerDef.element;
  var myEl = ui.elements[myDef.element];
  var partnerEl = ui.elements[partnerDef.element];

  var tpl = sameSign
    ? ui.fallbackSameSign
    : sameElement
    ? ui.fallbackSameElement
    : ui.fallbackDifferent;

  function fill(str) {
    return String(str)
      .replace(/\{mySign\}/g, myCopy.name)
      .replace(/\{partnerSign\}/g, partnerCopy.name)
      .replace(/\{myEl\}/g, myEl)
      .replace(/\{partnerEl\}/g, partnerEl);
  }

  return {
    isTopMatch: false,
    shortWhy: fill(tpl.shortWhy),
    fullWhy: fill(tpl.fullWhy),
    balanceTip: fill(tpl.balanceTip),
  };
};

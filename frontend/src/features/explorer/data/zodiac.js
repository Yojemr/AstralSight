// The ecliptic crosses Ophiuchus between Scorpius and Sagittarius.
export const zodiac = ['ari', 'tau', 'gem', 'cnc', 'leo', 'vir', 'lib', 'sco', 'sgr', 'cap', 'aqr', 'psc']
  .map(key => 'con-' + key)
export const eclipticRoute = [...zodiac.slice(0, 8), 'con-oph', ...zodiac.slice(8)]

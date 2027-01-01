// Suggestions for the "Which university?" box. Students can still type any school that is not listed.
export const UNIVERSITIES = [
  'University of Benin (UNIBEN)', 'University of Lagos (UNILAG)', 'University of Ibadan (UI)', 'Obafemi Awolowo University (OAU)',
  'University of Nigeria, Nsukka (UNN)', 'Ahmadu Bello University (ABU)', 'University of Ilorin (UNILORIN)', 'University of Port Harcourt (UNIPORT)',
  'University of Calabar (UNICAL)', 'University of Jos (UNIJOS)', 'University of Uyo (UNIUYO)', 'University of Abuja (UNIABUJA)',
  'University of Maiduguri (UNIMAID)', 'Bayero University Kano (BUK)', 'Usmanu Danfodiyo University (UDUS)', 'Nnamdi Azikiwe University (UNIZIK)',
  'Federal University of Technology, Akure (FUTA)', 'Federal University of Technology, Minna (FUTMINNA)', 'Federal University of Technology, Owerri (FUTO)',
  'Federal University of Agriculture, Abeokuta (FUNAAB)', 'Michael Okpara University of Agriculture, Umudike (MOUAU)', 'Federal University, Oye-Ekiti (FUOYE)',
  'Federal University, Lokoja (FULOKOJA)', 'Federal University, Lafia (FULAFIA)', 'Federal University, Otuoke (FUOTUOKE)', 'Federal University, Wukari (FUWUKARI)',
  'Federal University, Dutse (FUD)', 'Federal University, Dutsin-Ma (FUDMA)', 'Federal University, Birnin Kebbi (FUBK)', 'Federal University, Gusau (FUGUSAU)',
  'Federal University, Kashere (FUKASHERE)', 'Federal University, Gashua (FUGASHUA)', 'Federal University, Ndufu-Alike Ikwo (FUNAI)', 'Federal University of Petroleum Resources, Effurun (FUPRE)',
  'Nigerian Defence Academy (NDA)', 'Nigerian Army University, Biu (NAUB)', 'National Open University of Nigeria (NOUN)',
  'Lagos State University (LASU)', 'Ambrose Alli University (AAU)', 'Delta State University (DELSU)', 'Rivers State University (RSU)', 'Imo State University (IMSU)',
  'Enugu State University of Science and Technology (ESUT)', 'Abia State University (ABSU)', 'Ebonyi State University (EBSU)', 'Akwa Ibom State University (AKSU)',
  'Cross River University of Technology (CRUTECH)', 'Olabisi Onabanjo University (OOU)', 'Ekiti State University (EKSU)', 'Adekunle Ajasin University (AAUA)',
  'Osun State University (UNIOSUN)', 'Ladoke Akintola University of Technology (LAUTECH)', 'Tai Solarin University of Education (TASUED)', 'Nasarawa State University (NSUK)',
  'Kogi State University (KSU)', 'Kwara State University (KWASU)', 'Plateau State University (PLASU)', 'Benue State University (BSU)', 'Bauchi State University', 'Gombe State University (GSU)',
  'Kaduna State University (KASU)', 'Kano University of Science and Technology (KUST)', 'Sokoto State University', 'Niger Delta University (NDU)', 'Bayelsa Medical University',
  'Covenant University', 'Babcock University', 'Afe Babalola University (ABUAD)', 'Bowen University', 'Landmark University', 'Redeemer\'s University', 'Pan-Atlantic University',
  'Bells University of Technology', 'Covenant University, Ota', 'American University of Nigeria (AUN)', 'Baze University', 'Nile University of Nigeria', 'Veritas University',
  'Igbinedion University', 'Benson Idahosa University (BIU)', 'Wellspring University', 'Madonna University', 'Godfrey Okoye University', 'Caleb University', 'Lead City University',
  'Ajayi Crowther University', 'Joseph Ayo Babalola University (JABU)', 'Crawford University', 'Elizade University', 'Achievers University', 'Mountain Top University', 'Southwestern University',
  'Lagos State University of Science and Technology (LASUSTECH)', 'Federal University of Health Sciences, Otukpo', 'Federal University of Technology, Ikot Abasi'
].filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => a.localeCompare(b))

// Public facts used on the public pages. Keep them true: they describe what the product does today.
// The hospital help address is separate from the SafeTrack Pro Global address on purpose.
export const HOSPITAL_EMAIL = (process.env.REACT_APP_HOSPITAL_EMAIL || 'info@hospital.safetrackproglobal.com').trim();
export const TRIAL_DAYS = 30;

// Photos: Wikimedia Commons, public domain or CC0. Product pictures are screenshots of the demo hospital (made-up patients).
export const PHOTO_CREDITS = [
  { slug: 'xray-review', what: 'Doctor explains an X-ray', lic: 'Public domain', page: 'https://commons.wikimedia.org/wiki/File:Doctor_explains_x-ray_to_patient.jpg' },
  { slug: 'consultation', what: 'Doctor talking with a patient', lic: 'Public domain', page: 'https://commons.wikimedia.org/wiki/File:Doctor_talking_with_a_patient.jpg' },
  { slug: 'laboratory', what: 'Laboratory technician (Senior Airman Taylor Curry, U.S. Air Force)', lic: 'Public domain', page: 'https://commons.wikimedia.org/wiki/File:MDG_provides_comfort_from_the_inside_out_140528-F-NB144-004.jpg' },
  { slug: 'surgical-team', what: 'Surgical team (U.S. Navy)', lic: 'Public domain', page: 'https://commons.wikimedia.org/wiki/File:Flickr_-_Official_U.S._Navy_Imagery_-_Cmdr._Brice_Nicholson_performs_cataract_surgery..jpg' },
  { slug: 'operating-room', what: 'Operating room (Luv)', lic: 'Public domain', page: 'https://commons.wikimedia.org/wiki/File:Moderner_Operationssaal.jpg' },
  { slug: 'hospital-lobby', what: 'Hospital lobby', lic: 'CC0', page: 'https://commons.wikimedia.org/wiki/File:Looking_at_the_Main_Lobby_at_the_Clinical_Research_Center_at_NIH_-0091.jpg' },
];

// NEWS2 (Royal College of Physicians 2017, SpO2 scale 1). Same rules as the server (hx_news2).
export function news2(v) {
  const s = {
    respiration: v.rr <= 8 ? 3 : v.rr <= 11 ? 1 : v.rr <= 20 ? 0 : v.rr <= 24 ? 2 : 3,
    spo2: v.spo2 <= 91 ? 3 : v.spo2 <= 93 ? 2 : v.spo2 <= 95 ? 1 : 0,
    oxygen: v.o2 ? 2 : 0,
    systolic_bp: v.sbp <= 90 ? 3 : v.sbp <= 100 ? 2 : v.sbp <= 110 ? 1 : v.sbp <= 219 ? 0 : 3,
    pulse: v.hr <= 40 ? 3 : v.hr <= 50 ? 1 : v.hr <= 90 ? 0 : v.hr <= 110 ? 1 : v.hr <= 130 ? 2 : 3,
    consciousness: v.acvpu === 'A' ? 0 : 3,
    temperature: v.temp <= 35.0 ? 3 : v.temp <= 36.0 ? 1 : v.temp <= 38.0 ? 0 : v.temp <= 39.0 ? 1 : 2,
  };
  const total = Object.values(s).reduce((a, b) => a + b, 0);
  let risk = 'low';
  let response = 'Ward-based response: continue routine observations.';
  if (total >= 7) { risk = 'high'; response = 'Emergency response: urgent assessment by a team with critical care skills.'; }
  else if (total >= 5) { risk = 'medium'; response = 'Urgent response: urgent review by a clinician competent in assessing acutely ill patients.'; }
  else if (Object.values(s).includes(3)) { risk = 'low-medium'; response = 'One parameter scores 3: urgent ward-based review by a clinician.'; }
  return { total, risk, response, parts: s };
}

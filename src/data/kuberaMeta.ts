export interface NearbyPlace {
  name: string;
  category: "Education" | "Transport" | "Hospitals" | "Temple / Worship" | "Leisure";
  distanceHint: string;
  mapsQuery: string;
}

export const SITE_COORDS = {
  lat: 17.86220911106224,
  lng: 83.2036709442533,
};

export const PROJECT_INFO = {
  brand: "Kubera",
  developer: "Gomatha Realtors",
  locationShort: "Chinthalapalem · Kothavalasa Mandal",
  locationFull: "Chinthalapalem, Kothavalasa Mandal, Vizianagaram Dist, Andhra Pradesh",
  surveyLine1: "Plots 1–62: Survey 401-1,2",
  surveyLine2: "Plots 63–90: Survey 376",
  ratePerSqYd: 13000,
  highlights: [
    "Clear-title residential plotted layout with blacktop 30' wide internal avenues",
    "Grand entrance archway, avenue plantations, solar-ready LED streetlights & drainage",
    "Immediate construction activity underway — Guest House completed on Plot 9 & 4 houses under construction",
    "Direct access near Kothavalasa Railway Station & Pendurthi Highway Bypass",
  ],
};

export const NEARBY_PLACES: NearbyPlace[] = [
  {
    name: "St. Ann's School & College",
    category: "Education",
    distanceHint: "~6 min drive",
    mapsQuery: "St.+Ann's+School+Kothavalasa+Vizianagaram",
  },
  {
    name: "Defence Academy & Colleges",
    category: "Education",
    distanceHint: "~8 min drive",
    mapsQuery: "Defence+Academy+Kothavalasa+Vizianagaram",
  },
  {
    name: "Bhasyam School",
    category: "Education",
    distanceHint: "~9 min drive",
    mapsQuery: "Bhasyam+School+Kothavalasa",
  },
  {
    name: "Kothavalasa Railway Station",
    category: "Transport",
    distanceHint: "~7 min drive",
    mapsQuery: "Kothavalasa+Railway+Station",
  },
  {
    name: "Pendurthi Highway Bypass",
    category: "Transport",
    distanceHint: "~12 min drive",
    mapsQuery: "Pendurthi+Bypass+Visakhapatnam",
  },
  {
    name: "Parmeshwari Multi Speciality Hospital",
    category: "Hospitals",
    distanceHint: "~8 min drive",
    mapsQuery: "Parmeshwari+Multi+Speciality+Hospital+Kothavalasa",
  },
  {
    name: "NR Hospital",
    category: "Hospitals",
    distanceHint: "~10 min drive",
    mapsQuery: "NR+Hospital+Kothavalasa",
  },
  {
    name: "Uttarandhra Ayyappa Swamy Temple",
    category: "Temple / Worship",
    distanceHint: "~10 min drive",
    mapsQuery: "Uttarandhra+Ayyappa+Swamy+Temple+Kothavalasa",
  },
  {
    name: "Vizag Water World & Arena Water Park",
    category: "Leisure",
    distanceHint: "~15 min drive",
    mapsQuery: "Vizag+Water+World+Arena+Water+Park",
  },
];

export const SITE_MEDIA_ITEMS = [
  {
    id: "walkthrough",
    title: "Kubera Site Walkthrough",
    duration: "1:31",
    tag: "Ground Tour",
    description:
      "On-site walkthrough covering the grand entrance road, finished Plot 9 Guest House, blacktop avenues, and active construction progress.",
  },
  {
    id: "aerial",
    title: "Kubera Aerial Drone Showcase",
    duration: "0:50",
    tag: "Drone Flyover",
    description:
      "High-altitude drone overview illustrating both Survey 401-1,2 and Survey 376 phases alongside the nearby seasonal canal and highway link.",
  },
];

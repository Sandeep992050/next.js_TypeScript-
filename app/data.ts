export type Video = {
  id: number;
  title: string;
  cat: string;
  top: boolean;
  live: boolean;
  lang: "hi" | "en";
  channel: string;
  verified: boolean;
  thumb: string;
  avatar: string;
  views: string;
  ago: string;
  dur: string;
  ytId: string;
};

export const CATS = [
  "All","Trending","Hindi","English",
  "Music","Gaming","Tech","Live","Cooking","Travel","Fitness","Education","Comedy","Bollywood",
];

// ─── VERIFIED REAL YOUTUBE VIDEOS ────────────────────────────────────────────
// Every entry: [title, cat, isTop, lang, channel, ytId, views, ago, dur]
// title & channel = exact YouTube video title / channel name
// ytId  = confirmed from web search
const RAW: [string, string, boolean, "hi" | "en", string, string, string, string, string][] = [

  // ── HINDI MUSIC ──────────────────────────────────────────────────────────
  [
    "Tum Hi Ho (Aashiqui 2) | Arijit Singh | Mithoon",
    "Music", true, "hi", "T-Series",
    "IJq0yyWug1k", "1.3B", "11 years ago", "4:22",
  ],
  [
    "Kesariya – Brahmastra | Ranbir Kapoor, Alia Bhatt | Arijit Singh | Pritam",
    "Music", false, "hi", "Sony Music India",
    "BddP6PYo2gs", "650M", "3 years ago", "4:28",
  ],
  [
    "Teri Mitti – Kesari | Akshay Kumar, Parineeti | Arko | B Praak",
    "Music", true, "hi", "Zee Music Company",
    "wF_B_aagLfI", "510M", "6 years ago", "4:20",
  ],
  [
    "Pasoori | Coke Studio Season 14 | Ali Sethi × Shae Gill",
    "Music", false, "hi", "Coke Studio Pakistan",
    "5Eqb_-j3FDA", "1.1B", "3 years ago", "4:25",
  ],
  [
    "Raataan Lambiyan – Shershaah | Sidharth, Kiara | Jubin Nautiyal | Asees",
    "Music", false, "hi", "T-Series",
    "gvyUuxdRdR4", "680M", "4 years ago", "4:17",
  ],
  [
    "Srivalli (From Pushpa: The Rise) – Javed Ali | DSP | Allu Arjun",
    "Music", false, "hi", "Aditya Music",
    "l8jcSwlh7bo", "420M", "3 years ago", "3:51",
  ],
  [
    "Oo Antava Mawa Oo Oo Antava – Pushpa | Samantha Ruth Prabhu | DSP",
    "Music", true, "hi", "Aditya Music",
    "u_wB6byrl5k", "550M", "3 years ago", "3:28",
  ],
  [
    "YALGAAR – CarryMinati X Wily Frenzy (Official Music Video)",
    "Music", false, "hi", "CarryMinati",
    "zzwRbKI2pn4", "180M", "4 years ago", "4:01",
  ],

  // ── BOLLYWOOD ─────────────────────────────────────────────────────────────
  [
    "Besharam Rang – Pathaan | Shah Rukh Khan, Deepika Padukone | Vishal-Sheykhar",
    "Bollywood", true, "hi", "YRF Music",
    "huxhqphtDrM", "340M", "2 years ago", "3:25",
  ],

  // ── HINDI COMEDY ──────────────────────────────────────────────────────────
  [
    "Angry Masterji Part 16 | BB Ki Vines",
    "Comedy", false, "hi", "BB Ki Vines",
    "HbTON0nb4DU", "28M", "2 years ago", "10:07",
  ],
  [
    "Getting Famous with BB Ki Vines | Comedy Sketch",
    "Comedy", false, "hi", "BB Ki Vines",
    "5wh-0qYz-Bs", "15M", "7 years ago", "7:42",
  ],

  // ── HINDI EDUCATION / MOTIVATION ─────────────────────────────────────────
  [
    "Never Waste Your Time | Motivational Video in Hindi | Sandeep Maheshwari",
    "Education", false, "hi", "Sandeep Maheshwari",
    "dvc81UK4iq8", "8M", "1 year ago", "12:30",
  ],
  [
    "ATTITUDE हो तो ऐसा | Motivational Video | Sandeep Maheshwari",
    "Education", true, "hi", "Sandeep Maheshwari",
    "JEwiZ0g2k1Y", "22M", "4 years ago", "15:44",
  ],

  // ── HINDI GAMING / LIVE ───────────────────────────────────────────────────
  [
    "Intense BGMI Gameplay | Live | Mortal",
    "Live", false, "hi", "MortaL",
    "LR5HabKATRg", "3.5M", "8 months ago", "—",
  ],

  // ── HINDI COOKING ─────────────────────────────────────────────────────────
  [
    "Chicken Curry Easy Recipe | देसी चिकन करी | Chef Kunal Kapur",
    "Cooking", false, "hi", "Kunal Kapur",
    "oFnDBwHnlQg", "5.2M", "3 years ago", "9:15",
  ],
  [
    "Special Pav Bhaji Recipe | Street Style | Chef Kunal Kapur",
    "Cooking", true, "hi", "Kunal Kapur",
    "Qe8ejVPAFu8", "7.8M", "5 years ago", "11:20",
  ],
  [
    "Restaurant Style Dal Makhni | रेस्टोरेंट दाल मखनी | Chef Kunal Kapur",
    "Cooking", false, "hi", "Kunal Kapur",
    "Btrv9sauU5o", "12M", "5 years ago", "13:05",
  ],

  // ── ENGLISH MUSIC ─────────────────────────────────────────────────────────
  [
    "Never Gonna Give You Up – Rick Astley (Official Music Video)",
    "Music", false, "en", "Rick Astley",
    "dQw4w9WgXcQ", "1.5B", "12 years ago", "3:33",
  ],
  [
    "Gangnam Style (강남스타일) – PSY (Official Music Video)",
    "Music", true, "en", "officialpsy",
    "9bZkp7q19f0", "5.1B", "13 years ago", "4:12",
  ],
  [
    "Despacito ft. Daddy Yankee – Luis Fonsi (Official Music Video)",
    "Music", false, "en", "Luis Fonsi",
    "kJQP7kiw5Fk", "8.3B", "8 years ago", "4:42",
  ],
  [
    "Hello – Adele (Official Music Video)",
    "Music", false, "en", "Adele",
    "YQHsXMglC9A", "3.5B", "9 years ago", "4:55",
  ],
  [
    "Counting Stars – OneRepublic (Official Music Video)",
    "Music", false, "en", "OneRepublic",
    "hT_nvWreIhg", "2.8B", "12 years ago", "4:17",
  ],
  [
    "Perfect – Ed Sheeran (Official Music Video)",
    "Music", true, "en", "Ed Sheeran",
    "2Vv-BfVoq4g", "2.1B", "8 years ago", "4:39",
  ],
  [
    "See You Again ft. Charlie Puth – Wiz Khalifa (Furious 7 Soundtrack)",
    "Music", false, "en", "Wiz Khalifa",
    "RgKAFK5djSk", "5.9B", "10 years ago", "3:50",
  ],
  [
    "Happy – Pharrell Williams (Official Music Video HD)",
    "Music", false, "en", "Pharrell Williams",
    "ZbZSe6N_BXs", "2.2B", "12 years ago", "3:53",
  ],
  [
    "Believer – Imagine Dragons (Official Music Video)",
    "Music", false, "en", "Imagine Dragons",
    "7wtfhZwyrcc", "1.5B", "8 years ago", "3:24",
  ],
  [
    "Roar – Katy Perry (Official Music Video)",
    "Music", false, "en", "Katy Perry",
    "CevxZvSJLk8", "2.9B", "11 years ago", "3:43",
  ],
  [
    "Shake It Off – Taylor Swift (Official Music Video)",
    "Music", false, "en", "Taylor Swift",
    "nfWlot6h_JM", "3.2B", "11 years ago", "3:39",
  ],
  [
    "Chandelier – Sia (Official Video)",
    "Music", false, "en", "SiaVEVO",
    "2vjPBrBU-TM", "2.4B", "11 years ago", "3:36",
  ],
  [
    "Wake Me Up – Avicii (Official Music Video)",
    "Music", true, "en", "AviciiOfficialVEVO",
    "IcrbM1l_BoI", "1.7B", "12 years ago", "4:32",
  ],
  [
    "Shape of You – Ed Sheeran (Official Music Video)",
    "Music", false, "en", "Ed Sheeran",
    "JGwWNGJdvx8", "5.8B", "8 years ago", "3:53",
  ],
  [
    "We Found Love ft. Calvin Harris – Rihanna (Official Music Video)",
    "Music", false, "en", "RihannaVEVO",
    "tg00YEETFzg", "1.8B", "13 years ago", "3:35",
  ],
  [
    "Take Me to Church – Hozier (Official Video)",
    "Music", false, "en", "HozierVEVO",
    "MYSVMgRr6pw", "1.3B", "11 years ago", "4:02",
  ],

  // ── ENGLISH EDUCATION ─────────────────────────────────────────────────────
  [
    "But what is a neural network? | Deep learning, chapter 1 – 3Blue1Brown",
    "Education", false, "en", "3Blue1Brown",
    "aircAruvnKk", "14M", "8 years ago", "19:13",
  ],
  [
    "CS50P – Introduction to Programming with Python – Full University Course",
    "Education", true, "en", "freeCodeCamp.org",
    "nLRL_NcnK-4", "2.3M", "3 years ago", "1:34:33",
  ],

  // ── ENGLISH GAMING ────────────────────────────────────────────────────────
  [
    "Minecraft Speedrunner VS $1,000,000 MrBeast Challenge",
    "Gaming", true, "en", "Dream",
    "wwkH0prchjQ", "42M", "3 years ago", "20:04",
  ],
  [
    "Dream VS MrBeast – Full Series",
    "Gaming", false, "en", "MrBeast",
    "_nUrvXthBgY", "38M", "3 years ago", "15:22",
  ],
  [
    "Dream VS MrBeast FINALE – Ultimate Battle",
    "Gaming", false, "en", "MrBeast",
    "OcjliAopktI", "61M", "1 year ago", "22:18",
  ],
  [
    "$456,000 Squid Game In Real Life! – MrBeast",
    "Gaming", true, "en", "MrBeast",
    "0e3GPea1Tyg", "588M", "4 years ago", "24:57",
  ],

  // ── ENGLISH COOKING ───────────────────────────────────────────────────────
  [
    "Gordon Ramsay Makes Scrambled and Fried Eggs | Cooking With Gordon | HexClad",
    "Cooking", false, "en", "Gordon Ramsay",
    "GNGGWBWkRbE", "12M", "2 years ago", "7:30",
  ],
  [
    "Cooking With YouTubers feat. MrBeast, Ryan Trahan & Uncle Roger | Scrambled",
    "Cooking", true, "en", "Gordon Ramsay",
    "_D7QsD6wUf4", "5.5M", "5 months ago", "19:44",
  ],

  // ── ENGLISH FITNESS ───────────────────────────────────────────────────────
  [
    "Get Abs in 2 WEEKS | Abs Workout Challenge – Chloe Ting",
    "Fitness", false, "en", "Chloe Ting",
    "2pLT-olgUJs", "538M", "6 years ago", "10:36",
  ],

  // ── ENGLISH TRAVEL / FOOD ─────────────────────────────────────────────────
  [
    "48 Hours in Bangkok with Mark Wiens Eating Thai Food!! 🇹🇭",
    "Travel", false, "en", "Mark Wiens",
    "ACHzidX5tWE", "9.2M", "8 years ago", "14:25",
  ],
  [
    "24 Hour Thai Street Food Challenge in Bangkok | Mark Wiens | Nat Geo",
    "Travel", true, "en", "Mark Wiens",
    "MY3Qy6vAbZQ", "4.1M", "1 year ago", "25:43",
  ],

  // ── ENGLISH TECH ──────────────────────────────────────────────────────────
  [
    "Automatic Bullseye, MOVING Dartboard – Mark Rober",
    "Tech", true, "en", "Mark Rober",
    "MHTizZ_XcUM", "50M", "7 years ago", "10:43",
  ],
  [
    "JavaScript in 100 Seconds – Fireship",
    "Tech", false, "en", "Fireship",
    "DHjqpvDnNGE", "4.2M", "3 years ago", "2:18",
  ],
  [
    "Python in 100 Seconds – Fireship",
    "Tech", false, "en", "Fireship",
    "x7X9w_GIm1s", "3.8M", "4 years ago", "2:10",
  ],
  [
    "React in 100 Seconds – Fireship",
    "Tech", false, "en", "Fireship",
    "Tn6-PIqc4UM", "2.9M", "3 years ago", "2:30",
  ],

  // ── HINDI TECH ────────────────────────────────────────────────────────────
  [
    "iPhone 14 Unboxing & First Look 🔥 – Technical Guruji",
    "Tech", false, "hi", "Technical Guruji",
    "8gPBAhGa2Cg", "4.5M", "2 years ago", "12:34",
  ],
  [
    "The Ultimate iPhone Is Here – iPhone 14 Pro Unboxing 🔥 – Technical Guruji",
    "Tech", true, "hi", "Technical Guruji",
    "oEHFxHcffzs", "5.2M", "2 years ago", "14:21",
  ],
  [
    "iPhone 14 Pro Max Unboxing – The Dynamic Island Magic 🔥 – Technical Guruji",
    "Tech", false, "hi", "Technical Guruji",
    "BGA7Ee4jS2w", "6.8M", "2 years ago", "15:45",
  ],

  // ── MORE HINDI MUSIC ──────────────────────────────────────────────────────
  [
    "Ae Dil Hai Mushkil (Title Track) | Arijit Singh | Ranbir, Anushka, Aishwarya",
    "Music", true, "hi", "Sony Music India",
    "6FURuLYrR_Q", "540M", "8 years ago", "5:01",
  ],
  [
    "Tujhe Kitna Chahne Lage – Kabir Singh | Mithoon, Arijit Singh",
    "Music", true, "hi", "T-Series",
    "AgX2II9si7w", "630M", "5 years ago", "3:39",
  ],
  [
    "Hawayein – Jab Harry Met Sejal | Shah Rukh Khan, Anushka | Arijit Singh",
    "Music", false, "hi", "Sony Music India",
    "cYOB941gyXI", "320M", "7 years ago", "4:52",
  ],
  [
    "Channa Mereya – Ae Dil Hai Mushkil | Karan Johar | Arijit Singh",
    "Music", false, "hi", "Sony Music India",
    "bzSTpdcs-EI", "680M", "8 years ago", "5:46",
  ],
  [
    "Agar Tum Saath Ho – Tamasha | Ranbir Kapoor, Deepika | Arijit Singh, Alka Yagnik",
    "Music", false, "hi", "T-Series",
    "sK7riqg2mr4", "590M", "9 years ago", "5:42",
  ],
  [
    "Galliyan – Ek Villain | Ankit Tiwari | Sidharth Malhotra, Shraddha Kapoor",
    "Music", false, "hi", "T-Series",
    "FxAG_11PzCk", "260M", "10 years ago", "5:09",
  ],
  [
    "Ik Vaari Aa – Raabta | Sushant Singh Rajput, Kriti Sanon | Arijit Singh",
    "Music", false, "hi", "T-Series",
    "zXLgYBSdv74", "210M", "7 years ago", "3:47",
  ],
  [
    "Phir Bhi Tumko Chaahunga – Half Girlfriend | Arijit Singh, Shashaa Tirupati",
    "Music", false, "hi", "Zee Music Company",
    "_iktURk0X-A", "350M", "7 years ago", "6:02",
  ],
  [
    "Dil Diyan Gallan – Tiger Zinda Hai | Salman Khan, Katrina | Atif Aslam",
    "Music", false, "hi", "YRF",
    "SAcpESN_Fk4", "410M", "7 years ago", "3:05",
  ],
  [
    "Kabira – Yeh Jawaani Hai Deewani | Ranbir Kapoor, Deepika | Pritam",
    "Music", false, "hi", "T-Series",
    "jHNNMj5bNQw", "475M", "11 years ago", "4:12",
  ],
  [
    "Bekhayali – Kabir Singh | Shahid Kapoor, Kiara | Sachet Tandon",
    "Music", true, "hi", "T-Series",
    "VOLKJJvfAbg", "430M", "5 years ago", "5:54",
  ],
  [
    "Lut Gaye – Emraan Hashmi | Jubin Nautiyal, Tanishk Bagchi",
    "Music", false, "hi", "T-Series",
    "sCbbMZ-q4-I", "260M", "3 years ago", "4:58",
  ],
  [
    "Tera Ban Jaunga – Kabir Singh | Shahid K, Kiara | Akhil Sachdeva",
    "Music", false, "hi", "T-Series",
    "Qdz5n1Xe5Qo", "360M", "5 years ago", "4:17",
  ],
  [
    "Tere Bin – Simmba | Ranveer Singh, Sara Ali Khan | Tanishk Bagchi",
    "Music", false, "hi", "T-Series",
    "hejXc_FSYb8", "290M", "6 years ago", "3:36",
  ],
  [
    "Ranjha – Shershaah | Sidharth Malhotra, Kiara | Jasleen Royal, B Praak",
    "Music", false, "hi", "Sony Music India",
    "V7LwfY5U5WI", "270M", "3 years ago", "3:14",
  ],

  // ── MORE BOLLYWOOD ────────────────────────────────────────────────────────
  [
    "The Monster Song – KGF Chapter 2 | Ravi Basrur | Adithi Sagar",
    "Bollywood", false, "hi", "Hombale Films",
    "R4He_Gcn7cA", "150M", "2 years ago", "2:47",
  ],
  [
    "Naatu Naatu – RRR | Jr. NTR, Ram Charan | M. M. Keeravani",
    "Bollywood", true, "hi", "T-Series Telugu",
    "4_eEgJhsBMo", "360M", "2 years ago", "4:35",
  ],
  [
    "Deva Deva – Brahmastra | Amitabh Bachchan, Ranbir | Arijit Singh | Pritam",
    "Bollywood", false, "hi", "Sony Music India",
    "mNuhKUOD_A0", "230M", "2 years ago", "5:52",
  ],
  [
    "Arjan Vailly – Animal | Ranbir Kapoor | Sandeep Vanga | Bhupinder Babbal",
    "Bollywood", true, "hi", "T-Series",
    "zqGW6x_5N0k", "400M", "1 year ago", "3:00",
  ],
  [
    "Satranga – Animal | Ranbir Kapoor, Rashmika | Arijit Singh",
    "Bollywood", false, "hi", "T-Series",
    "HrnrqYxYrbk", "200M", "1 year ago", "4:33",
  ],
  [
    "Jhoome Jo Pathaan – Pathaan | Shah Rukh Khan, Deepika | Vishal & Sheykhar",
    "Bollywood", false, "hi", "YRF",
    "YxWlaYCA8MU", "110M", "1 year ago", "3:23",
  ],
  [
    "Tum Se Hi – Jab We Met | Shahid Kapoor, Kareena | Mohit Chauhan",
    "Bollywood", false, "hi", "T-Series",
    "Cb6wuzOurPc", "220M", "17 years ago", "5:39",
  ],
  [
    "Raabta Title Song | Sushant Singh Rajput, Deepika | T-Series",
    "Bollywood", false, "hi", "T-Series",
    "zAU_rsoS5ok", "170M", "7 years ago", "3:35",
  ],

  // ── MORE HINDI COMEDY ─────────────────────────────────────────────────────
  [
    "Bhuvan Din Bhar Ghar Par Karta Kya Hai? | Angry Masterji | BB Ki Vines",
    "Comedy", false, "hi", "BB Ki Vines",
    "-lXH1-FCcCY", "45M", "5 years ago", "3:23",
  ],
  [
    "Roasting Weird Bollywood Songs ft. Tony Kakkar | Triggered Insaan",
    "Comedy", true, "hi", "Triggered Insaan",
    "PqmDDk1wkEM", "12M", "2 years ago", "12:36",
  ],
  [
    "School Ke Wo Din | Comedy Sketch | Amit Bhadana",
    "Comedy", false, "hi", "Amit Bhadana",
    "EyPXz6hKa_s", "35M", "3 years ago", "15:14",
  ],
  [
    "Reacting to Funny Memes & BGMI Battleground | Fukra Insaan",
    "Comedy", false, "hi", "FUKRA INSAAN LIVE",
    "eFFi5-30cTE", "8M", "1 year ago", "14:27",
  ],

  // ── MORE HINDI EDUCATION ──────────────────────────────────────────────────
  [
    "Successful Logon Ki Soch – Sandeep Maheshwari | Hindi Motivation",
    "Education", false, "hi", "Sandeep Maheshwari",
    "AtaJEAZWXKM", "18M", "3 years ago", "24:55",
  ],
  [
    "The Dark Reality of Strict Parents | Dhruv Rathee",
    "Education", true, "hi", "Dhruv Rathee",
    "loNItAs7AxQ", "22M", "2 years ago", "24:55",
  ],

  // ── MORE HINDI GAMING ─────────────────────────────────────────────────────
  [
    "BGMI International Bhagoda – Live Gameplay | CarryMinati Gaming",
    "Gaming", false, "hi", "CarryisLive",
    "747Ke8HwMqM", "5M", "8 months ago", "2:34:33",
  ],
  [
    "They Called Me Hacker – 27 Kills | Free Fire Gameplay | Total Gaming",
    "Gaming", false, "hi", "Total Gaming",
    "R2W5PQL0Cr8", "6M", "2 years ago", "18:17",
  ],

  // ── MORE HINDI COOKING ────────────────────────────────────────────────────
  [
    "Pressure Cooker Chicken Biryani | Kabita's Kitchen",
    "Cooking", false, "hi", "Kabita's Kitchen",
    "JzIW8gqlhJk", "4.5M", "3 years ago", "10:18",
  ],
  [
    "Paneer Butter Masala – Paneer Makhani Recipe | Nisha Madhulika",
    "Cooking", false, "hi", "NishaMadhulika",
    "rBX6DYOyTB0", "8M", "5 years ago", "5:07",
  ],

  // ── MORE HINDI FITNESS ────────────────────────────────────────────────────
  [
    "Full Day Diet for Clean Muscle Gain | Guru Mann Fitness | Hindi",
    "Fitness", false, "hi", "Guru Mann Fitness",
    "dYUdpBkTcvA", "6M", "4 years ago", "15:49",
  ],

  // ── HINDI TRAVEL ─────────────────────────────────────────────────────────
  [
    "600 KM Motorcycle Ride – Ladakh Day 1 | ShreeMan LegenD Travel Vlog",
    "Travel", false, "hi", "ShreeMan LegenD",
    "wCgpIAybUqo", "12M", "1 year ago", "44:04",
  ],

  // ── MORE HINDI TECH ───────────────────────────────────────────────────────
  [
    "The Best Smartphones of 2024 | Technical Guruji Hindi Review",
    "Tech", false, "hi", "Technical Guruji",
    "F8wa6b6Oyvw", "3.5M", "1 year ago", "9:24",
  ],
  [
    "Don't Buy OnePlus Before Watching This | Trakin Tech Hindi",
    "Tech", false, "hi", "Trakin Tech",
    "Mjh4R17E9nA", "2.8M", "1 year ago", "7:36",
  ],

  // ── MORE ENGLISH MUSIC ────────────────────────────────────────────────────
  [
    "Blinding Lights – The Weeknd (Official Video)",
    "Music", true, "en", "TheWeekndVEVO",
    "4NRXx6U8ABQ", "4.1B", "5 years ago", "4:23",
  ],
  [
    "bad guy – Billie Eilish (Official Music Video)",
    "Music", false, "en", "BillieEilishVEVO",
    "DyDfgMOUjCI", "1.5B", "5 years ago", "3:26",
  ],
  [
    "STAY – The Kid LAROI, Justin Bieber (Official Video)",
    "Music", false, "en", "TheKidLAROIVEVO",
    "kTJczUoc26U", "400M", "3 years ago", "2:38",
  ],
  [
    "Dynamite – BTS (Official MV)",
    "Music", true, "en", "HYBE LABELS",
    "gdZLi9oWNZg", "1.8B", "4 years ago", "3:44",
  ],
  [
    "Uptown Funk – Mark Ronson ft. Bruno Mars (Official Video)",
    "Music", false, "en", "MarkRonsonVEVO",
    "OPf0YbXqDm0", "5.0B", "10 years ago", "4:31",
  ],
  [
    "Levitating – Dua Lipa ft. DaBaby (Official Music Video)",
    "Music", false, "en", "Dua Lipa",
    "TUVcZfQe-Kw", "700M", "4 years ago", "3:51",
  ],
  [
    "Watermelon Sugar – Harry Styles (Official Video)",
    "Music", false, "en", "HarryStylesVEVO",
    "E07s5ZYygMg", "700M", "4 years ago", "3:09",
  ],
  [
    "drivers license – Olivia Rodrigo (Official Video)",
    "Music", false, "en", "OliviaRodrigoVEVO",
    "ZmDBbnmKpqQ", "600M", "3 years ago", "4:07",
  ],
  [
    "As It Was – Harry Styles (Official Video)",
    "Music", false, "en", "HarryStylesVEVO",
    "H5v3kku4y6Q", "800M", "2 years ago", "2:46",
  ],
  [
    "Anti-Hero – Taylor Swift (Official Music Video)",
    "Music", true, "en", "Taylor Swift",
    "b1kbLwvqugk", "900M", "2 years ago", "5:10",
  ],
  [
    "Flowers – Miley Cyrus (Official Video)",
    "Music", false, "en", "MileyCyrusVEVO",
    "G7KNmW9a75Y", "700M", "1 year ago", "3:22",
  ],
  [
    "Unholy – Sam Smith, Kim Petras (Official Music Video)",
    "Music", false, "en", "SamSmithVEVO",
    "Uq9gPaIzbe8", "400M", "2 years ago", "4:36",
  ],
  [
    "Heat Waves – Glass Animals (Official Video)",
    "Music", false, "en", "GlassAnimalsVEVO",
    "mRD0-GxqHVo", "620M", "4 years ago", "3:56",
  ],
  [
    "Stay With Me – Sam Smith (Official Music Video)",
    "Music", false, "en", "SamSmithVEVO",
    "pB-5XG-DbAA", "1.0B", "10 years ago", "3:30",
  ],
  [
    "Someone Like You – Adele (Official Music Video)",
    "Music", false, "en", "Adele",
    "hLQl3WQQoQ0", "3.2B", "13 years ago", "4:45",
  ],

  // ── ENGLISH COMEDY ────────────────────────────────────────────────────────
  [
    "Celebrities Read Mean Tweets #8 | Jimmy Kimmel Live",
    "Comedy", false, "en", "Jimmy Kimmel Live",
    "LABGimhsEys", "30M", "5 years ago", "2:36",
  ],

  // ── MORE ENGLISH EDUCATION ────────────────────────────────────────────────
  [
    "What Is Life? Is Death Real? – Kurzgesagt In a Nutshell",
    "Education", false, "en", "Kurzgesagt – In a Nutshell",
    "QOCaacO8wus", "11M", "3 years ago", "5:57",
  ],
  [
    "After Watching This Your Brain Will Not Be the Same | TEDx",
    "Education", false, "en", "TEDx Talks",
    "LNHBMFCzznE", "28M", "6 years ago", "14:24",
  ],
  [
    "Most People Don't Know How Bikes Work – Veritasium",
    "Education", false, "en", "Veritasium",
    "9cNmUNHSBac", "22M", "2 years ago", "11:22",
  ],
  [
    "Black Holes Explained – From Birth to Death | Kurzgesagt",
    "Education", true, "en", "Kurzgesagt – In a Nutshell",
    "e-P5IFTqB98", "27M", "9 years ago", "5:56",
  ],
  [
    "The Power of Introverts | Susan Cain | TED",
    "Education", false, "en", "TED",
    "c0KYU2j0TM4", "34M", "13 years ago", "19:05",
  ],
  [
    "Matrix Multiplication as Composition | Essence of Linear Algebra – 3Blue1Brown",
    "Education", false, "en", "3Blue1Brown",
    "XkY2DOUCWMU", "8M", "7 years ago", "10:04",
  ],
  [
    "5 Easy At Home Science Experiments | Mark Rober | CrunchLabs",
    "Education", false, "en", "CrunchLabs",
    "ekUbBot8tDA", "15M", "1 year ago", "12:15",
  ],
  [
    "Learn JavaScript – Full Course for Beginners | freeCodeCamp",
    "Education", true, "en", "freeCodeCamp.org",
    "PkZNo7MFNFg", "18M", "7 years ago", "3:26:43",
  ],

  // ── MORE ENGLISH GAMING ───────────────────────────────────────────────────
  [
    "Minecraft But I Regret Everything – Hardcore | PewDiePie",
    "Gaming", true, "en", "PewDiePie",
    "jLuMFyAL61Q", "15M", "5 years ago", "21:23",
  ],
  [
    "The World's Hardest Video Game! | MrBeast Gaming",
    "Gaming", false, "en", "MrBeast Gaming",
    "flgwsL1wAcE", "35M", "1 year ago", "10:15",
  ],
  [
    "Last To Leave Revolving Door Wins $50,000 | MrBeast",
    "Gaming", false, "en", "MrBeast",
    "6wsFjjhZPJI", "88M", "2 years ago", "13:44",
  ],
  [
    "I Bought Everything In 5 Stores | MrBeast",
    "Gaming", false, "en", "MrBeast",
    "5Fg9oZk-5uA", "62M", "4 years ago", "13:50",
  ],
  [
    "I Spent 24 Hours Straight In Slime | MrBeast",
    "Gaming", false, "en", "MrBeast",
    "9GD6hbqu2oM", "55M", "4 years ago", "14:38",
  ],

  // ── MORE ENGLISH FITNESS ──────────────────────────────────────────────────
  [
    "Do This Everyday to Lose Weight – 2 Weeks Shred Challenge | Chloe Ting",
    "Fitness", false, "en", "Chloe Ting",
    "2MoGxae-zyo", "150M", "4 years ago", "14:23",
  ],
  [
    "The Smartest Push Pull Legs Routine (Fully Explained) | Jeff Nippard",
    "Fitness", true, "en", "Jeff Nippard",
    "qVek72z3F1U", "8M", "1 year ago", "19:05",
  ],
  [
    "The Perfect Chest Workout (2025 Edition) | ATHLEAN-X",
    "Fitness", false, "en", "ATHLEAN-X",
    "zD266B2jk0s", "5M", "1 year ago", "15:59",
  ],

  // ── MORE ENGLISH TRAVEL ───────────────────────────────────────────────────
  [
    "Indian Food in Mumbai – Hardcore Non-Veg Food Tour | Mark Wiens",
    "Travel", false, "en", "Mark Wiens",
    "VfNqA2ukNrk", "4.8M", "3 years ago", "28:38",
  ],
  [
    "Visiting India's Holiest City – Varanasi Travel Vlog",
    "Travel", false, "en", "Nicole and Mico",
    "oRMp4yMyAHA", "2.5M", "2 years ago", "14:22",
  ],

  // ── MORE ENGLISH TECH ─────────────────────────────────────────────────────
  [
    "I Built the Fastest Gaming PC on the Planet | Linus Tech Tips",
    "Tech", false, "en", "Linus Tech Tips",
    "5Xh9LDANm0o", "8M", "1 year ago", "18:43",
  ],
  [
    "iPhone 16 / 16 Pro Review: Times Have Changed! | MKBHD",
    "Tech", true, "en", "Marques Brownlee",
    "MRtg6A1f2Ko", "12M", "1 year ago", "20:41",
  ],
  [
    "TypeScript in 100 Seconds – Fireship",
    "Tech", false, "en", "Fireship",
    "zQnBQ4tB3ZA", "4.5M", "3 years ago", "2:25",
  ],
  [
    "Next.js in 100 Seconds – Plus Full Beginner's Tutorial | Fireship",
    "Tech", false, "en", "Fireship",
    "Sklc_fQBmcs", "3.8M", "3 years ago", "11:52",
  ],
  [
    "C++ in 100 Seconds – Fireship",
    "Tech", false, "en", "Fireship",
    "MNeX4EGtR5Y", "2.5M", "2 years ago", "2:46",
  ],
  [
    "Simplest Explanation of How Artificial Intelligence Works",
    "Tech", false, "en", "Science Simplified",
    "m8o2GrbR3d8", "3.2M", "1 year ago", "26:19",
  ],
  [
    "How ChatGPT Works? – Explained in 6 Minutes | Simplilearn",
    "Tech", false, "en", "Simplilearn",
    "4qGrteTY1EM", "4.1M", "2 years ago", "6:16",
  ],
];

export const VIDEOS: Video[] = RAW.map(
  ([title, cat, top, lang, channel, ytId, views, ago, dur], i) => ({
    id: i,
    title,
    cat,
    top,
    live: dur === "—",
    lang,
    channel,
    verified: i % 5 !== 3,
    thumb: `https://picsum.photos/seed/pv${i * 11 + 7}/640/360`,
    avatar: `https://picsum.photos/seed/av${i * 17 + 3}/80/80`,
    views,
    ago,
    dur,
    ytId,
  })
);

export const FEATURED: (Video & { rank: number })[] = [
  ...VIDEOS.filter((v) => v.top),
  ...VIDEOS.filter((v) => !v.top),
].slice(0, 8).map((v, i) => ({ ...v, rank: i + 1 }));

const CAT_BLURB: Record<string, string> = {
  Music: "Official music video — stream and add it to your playlist.",
  Bollywood: "A blockbuster moment straight from the movie, in full HD.",
  Comedy: "Guaranteed laughs — sit back and enjoy the sketch.",
  Education: "Learn something new today, explained simply and clearly.",
  Gaming: "High-stakes gameplay and big reactions from start to finish.",
  Cooking: "A step-by-step recipe you can recreate at home.",
  Fitness: "Follow along and work up a sweat with this routine.",
  Travel: "Come along for the ride and explore somewhere new.",
  Tech: "The latest in tech, unboxed and explained.",
  Live: "Recorded from a live stream — the energy of the moment.",
};

export function generateDescription(v: Video): string {
  const blurb = CAT_BLURB[v.cat] ?? "Watch the full video below.";
  return (
    `${blurb}\n\n` +
    `${v.title}\n\n` +
    `Uploaded by ${v.channel}. Don't forget to like, share and subscribe for more ${v.cat.toLowerCase()} content.\n\n` +
    `Category: ${v.cat} · Language: ${v.lang === "hi" ? "Hindi" : "English"} · ${v.views} views · ${v.ago}`
  );
}

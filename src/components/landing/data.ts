export interface HeroSlide {
  id: number;
  photo: string;
  photoPosition: string;
  titleLines: string[];
  titleSize: string;
  titleLeft: string;
  titleTop: string;
  titleLineHeight?: string;
  captionTitle: string;
  captionBody: string;
  thumbOrderIndex: number; // 0 = top, 1 = middle, 2 = bottom
}

export interface RailThumb {
  id: number;
  slideIndex: number;
  label: string;
  image: string;
}

export interface FeaturedPlace {
  id: string;
  name: string;
  area: string;
  price: number;
  rating: string;
  reviews: number;
  photo700: string;
  photo1400: string;
  description: string;
  hostName: string;
}

export const CLOUD_IMAGE =
  "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005635_6590354a-216c-40a2-9f84-93abe97dc7b1.png&w=2400&q=85";

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 0,
    photo:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005348_d02f5076-330a-4062-960b-b000a310d6e4.png&w=2400&q=85",
    photoPosition: "center 62%",
    titleLines: ["PLAN", "YOUR", "JOURNEY"],
    titleSize: "8.25vw",
    titleLeft: "2.6vw",
    titleTop: "calc(74px + 3.2vh)",
    captionTitle: "Discover & Plan",
    captionBody:
      "Build shared day-by-day itineraries, track budgets, and explore handpicked stays for your group.",
    thumbOrderIndex: 2,
  },
  {
    id: 1,
    photo:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005347_2a7781a6-ffd1-48f1-bb19-051b67063047.png&w=2400&q=85",
    photoPosition: "center 55%",
    titleLines: ["CURATED", "PLACES", "TO", "STAY"],
    titleSize: "8.25vw",
    titleLeft: "2.6vw",
    titleTop: "calc(74px + 3.2vh)",
    captionTitle: "Group Escapes",
    captionBody:
      "Riverside teak houses, sky-high suites, and quiet garden villas ready to drop into your trip.",
    thumbOrderIndex: 1,
  },
  {
    id: 2,
    photo:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005347_73725010-6ca6-46d8-a732-fc33275a02e0.png&w=2400&q=85",
    photoPosition: "center 40%",
    titleLines: ["EXPLORE", "TOGETHER"],
    titleSize: "9.6vw",
    titleLeft: "7vw",
    titleTop: "calc(74px + 5vh)",
    titleLineHeight: "0.95",
    captionTitle: "Smart Splitting",
    captionBody:
      "Split every meal, stay, and ride fairly in any currency with zero spreadsheet headaches.",
    thumbOrderIndex: 0,
  },
];

export const RAIL_THUMBS: RailThumb[] = [
  {
    id: 0,
    slideIndex: 2,
    label: "City Adventures",
    image:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005347_2697af01-b81b-4c9e-bb4f-7200cb1aa1e8.png&w=400&q=85",
  },
  {
    id: 1,
    slideIndex: 1,
    label: "Curated Stays",
    image:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005347_e2768ec3-714b-47bc-b03e-4fc6794d5dd9.png&w=400&q=85",
  },
  {
    id: 2,
    slideIndex: 0,
    label: "River Skylines",
    image:
      "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005347_c5667173-fd6e-4dcb-9547-6c4518e19388.png&w=400&q=85",
  },
];

const CARD_BASE = [
  {
    id: "riverside-teak-villa",
    name: "Riverside Teak Villa",
    area: "Khlong San, Bangkok",
    price: 1300,
    hash: "hf_20261115_005347_d7535a9a-29c3-4714-9c2a-4b8934ed1df2.png",
  },
  {
    id: "baan-suan-teak-house",
    name: "Baan Suan Teak House",
    area: "Thonburi, Bangkok",
    price: 1200,
    hash: "hf_20261115_005405_6867b7fa-e6ec-4c5c-a810-aea29a94cce4.png",
  },
  {
    id: "sathorn-sky-condo",
    name: "Sathorn Sky Condo",
    area: "Sathorn, Bangkok",
    price: 170,
    hash: "hf_20261115_005408_78f07613-5823-4ef1-94a9-cbf8977e5c38.png",
  },
  {
    id: "velvet-night-suite",
    name: "Velvet Night Suite",
    area: "Silom, Bangkok",
    price: 120,
    hash: "hf_20261115_005408_816e6775-3733-4270-8e1f-bbf270fe3fff.png",
  },
  {
    id: "lantern-deck-house",
    name: "Lantern Deck House",
    area: "Bang Rak, Bangkok",
    price: 70,
    hash: "hf_20261115_005408_bf9bfa74-cb9c-4055-a632-b725670fdc9d.png",
  },
  {
    id: "skyline-pool-cabana",
    name: "Skyline Pool Cabana",
    area: "Sukhumvit, Bangkok",
    price: 105,
    hash: "hf_20261115_005413_84e12590-d5b2-4676-9600-c31c6cd0b0f4.png",
  },
  {
    id: "grand-river-residence",
    name: "Grand River Residence",
    area: "Charoen Krung, Bangkok",
    price: 1300,
    hash: "hf_20261115_005414_da006178-018e-4ed8-b340-f6a70f18f1bc.png",
  },
  {
    id: "palm-court-resort",
    name: "Palm Court Resort",
    area: "Bang Na, Bangkok",
    price: 1200,
    hash: "hf_20261115_005417_3c7632ad-341c-4e40-b370-db3c3aaf479e.png",
  },
];

const buildHiggsUrl = (hash: string, width: number) =>
  `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2F${hash}&w=${width}&q=85`;

export const FEATURED_PLACES: FeaturedPlace[] = CARD_BASE.map((item) => ({
  id: item.id,
  name: item.name,
  area: item.area,
  price: item.price,
  rating: "4.8",
  reviews: 128,
  photo700: buildHiggsUrl(item.hash, 700),
  photo1400: buildHiggsUrl(item.hash, 1400),
  hostName: "Ploy Sirikul",
  description:
    "Set along quiet canal paths minutes from iconic riverside temples, night markets, and ferry piers, this stay pairs warm teak craftsmanship with a lantern-lit terrace built for effortless group evenings.",
}));

export const INTERIOR_THUMBS = [
  buildHiggsUrl("hf_20261115_005420_531ca3bc-da2a-48a8-9506-30b46f6725a5.png", 500),
  buildHiggsUrl("hf_20261115_005422_3d48e291-6d44-46fa-a18e-ab2f7c791839.png", 500),
  buildHiggsUrl("hf_20261115_005426_0b8053b2-b0af-4629-85b1-5800d8f100d0.png", 500),
];

export const SAMPLE_AVATARS = [
  buildHiggsUrl("hf_20261115_005635_2bc44540-0fec-4b94-9f47-722c00c851dd.png", 120),
  buildHiggsUrl("hf_20261115_005635_fee8e948-a5dc-4e86-9ecc-dc8dbce6b660.png", 120),
  buildHiggsUrl("hf_20261115_005635_ce259660-2765-42ee-a5b0-3afee70b11aa.png", 120),
];

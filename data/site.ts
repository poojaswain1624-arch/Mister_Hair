export interface TreatmentItem {
  slug: string;
  number: string;
  category: string;
  title: string;
  shortDescription: string;
  sessionsDowntime: string;
  image: string;
  imageAlt: string;
  overview: string;
  protocolNote: string;
  candidacy: string[];
  steps: { title: string; detail: string }[];
  recovery: string;
  faq: { q: string; a: string }[];
}

export interface TechnologyItem {
  id: string;
  name: string;
  badge?: string;
  category: string;
  description: string;
  clinicalRole: string;
  image: string;
  imageAlt: string;
}

export interface ProcessStep {
  number: string;
  title: string;
  subtitle: string;
  description: string;
  duration: string;
  startTime: number;
  endTime: number;
}

export interface ResultCase {
  id: string;
  procedure: string;
  monthsSinceSurgery: string;
  grafts: string;
  doctor: string;
  note: string;
  beforeImage: string;
  afterImage: string;
  beforeAlt: string;
  afterAlt: string;
}

export interface DoctorItem {
  id: string;
  name: string;
  role: string;
  qualification: string;
  registrationNumber: string;
  yearsExperience: string;
  clinic: string;
  focus: string;
  bio: string;
  image: string;
  imageAlt: string;
}

export interface ClinicItem {
  id: string;
  name: string;
  city: string;
  isFlagship?: boolean;
  address: string;
  phone: string;
  phoneHref: string;
  directionsUrl: string;
  hours: string;
  suites: string;
  image: string;
  imageAlt: string;
}

export interface PricingTier {
  id: string;
  title: string;
  category: string;
  price: string;
  unit: string;
  description: string;
  includes: string[];
  note: string;
}

export interface BlogPost {
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  readTime: string;
  author: string;
  image: string;
  imageAlt: string;
  sections: { heading: string; body: string }[];
}

export const siteData = {
  brand: {
    name: "Mister Hair",
    prefix: "Mister",
    accent: "Hair",
    tagline: "Doctor-led hair restoration & scalp diagnostics across Bengaluru & South India.",
    domain: "https://misterhair.in",
    cityPlaceholder: "Bengaluru",
    complianceLine:
      "Results vary. Real patient photographs published with written consent; no AI editing.",
    clinicalDisclaimer:
      "Medical and regulatory claims marked [VERIFY] must be confirmed against current clinical clearance records and local medical advertising regulations before publication.",
  },

  contact: {
    phoneDisplay: "+91 73386 71338",
    phoneHref: "tel:+917338671338",
    email: "reachus@misterhair.in",
    whatsappNumber: "917338671338",
    whatsappDisplay: "+91 73386 71338",
    whatsappHref:
      "https://wa.me/917338671338?text=Hello%20Mister%20Hair%2C%20I%20would%20like%20to%20request%20a%20consultation.",
    headquartersAddress:
      "Princeton Court, 13th Cross Rd, Sadashiva Nagar, Armane Nagar, Bengaluru, Karnataka 560080",
    hoursSummary: "Mon–Sun · 10:00 AM – 8:00 PM",
  },

  navigation: {
    header: [
      { label: "About", href: "/#about" },
      { label: "Treatments", href: "/treatments" },
      { label: "Doctors", href: "/doctors" },
      { label: "Clinics", href: "/clinics" },
      { label: "Pricing", href: "/pricing" },
      // { label: "Blog", href: "/blog" },
      { label: "Contact", href: "/contact" },
    ],
    ctaLabel: "Book a consultation",
    ctaHref: "/contact",
  },

  hero: {
    eyebrow: "BENGALURU'S HAIR RESTORATION CLINIC",
    headingLine1: "Hair, read in depth",
    headingLine2Prefix: "and restored with",
    rotatingPhrases: ["measured protocols", "surgical precision"],
    subcopy:
      "Surgeon-led trichoscopy, donor preservation planning, and natural-angle follicular restoration inside a calm medical suite.",
    consultationLabel: "Free surgeon-reviewed triage line",
    image: "/assets/story/01-portrait.webp",
    imageAlt: "Illustrative visualisation of hair and scalp anatomy",
    illustrativeCaption: "Illustrative imagery",
  },

  scrollStory: {
    progressNav: [
      { id: "face", label: "Face", targetProgress: 0 },
      { id: "hairline", label: "Hairline", targetProgress: 0.24 },
      { id: "scalp", label: "Scalp", targetProgress: 0.44 },
      { id: "follicle", label: "Follicle", targetProgress: 0.64 },
      { id: "anatomy", label: "Anatomy", targetProgress: 0.86 },
    ],
    stages: [
      {
        id: "face",
        counter: "01 / 05",
        title: "Look at the hairline",
        line: "Every hairline tells a story.",
      },
      {
        id: "hairline",
        counter: "02 / 05",
        title: "Read the pattern",
        line: "Density, direction and angle, mapped before any plan is made.",
      },
      {
        id: "scalp",
        counter: "03 / 05",
        title: "Understand the scalp",
        line: "Each opening is a follicular unit, usually one to four hairs.",
      },
      {
        id: "follicle",
        counter: "04 / 05",
        title: "Inside the follicle",
        line: "Growth depends on the blood supply feeding the root.",
      },
      {
        id: "anatomy",
        counter: "05 / 05",
        title: "The architecture of hair",
        line: "What we treat, and what we protect.",
      },
    ],
    depthGauge: {
      title: "how to read the depth",
      markers: [
        { id: "surface", label: "Surface", depthPlaceholder: "[VERIFY: mm]" },
        { id: "epidermis", label: "Epidermis", depthPlaceholder: "[VERIFY: mm]" },
        { id: "dermis", label: "Dermis", depthPlaceholder: "[VERIFY: mm]" },
        { id: "bulb", label: "Follicle bulb", depthPlaceholder: "[VERIFY: mm]" },
        { id: "fat", label: "Subcutaneous fat", depthPlaceholder: "[VERIFY: mm]" },
      ],
    },
    anatomyLabels: [
      {
        name: "Hair shaft",
        description: "The visible hair",
        x: 66,
        y: 12,
      },
      {
        name: "Epidermis",
        description: "Protective outer layer",
        x: 48,
        y: 26,
      },
      {
        name: "Sebaceous gland",
        description: "Produces natural oil",
        x: 59.5,
        y: 46,
      },
      {
        name: "Arrector pili muscle",
        description: "Tiny muscle that lifts the hair",
        x: 73.5,
        y: 46,
      },
      {
        name: "Dermis",
        description: "Collagen, vessels and follicle roots",
        x: 50,
        y: 55,
      },
      {
        name: "Follicle bulb",
        description: "Where the hair is made",
        x: 62,
        y: 70,
      },
      {
        name: "Blood vessels",
        description: "Nourish the follicle",
        x: 46,
        y: 77,
      },
      {
        name: "Subcutaneous fat",
        description: "Cushioning layer beneath",
        x: 55,
        y: 90,
      },
    ],
  },

  about: {
    eyebrow: "Clinical charter",
    headingBefore: "Diagnosis first. ",
    headingEmphasis: "Surgery",
    headingAfter: " only when it suits you.",
    body: "Every consultation starts with finding the cause of your hair loss. We then recommend medical treatment or a hair transplant, whichever is suitable for you.",
    pullQuote: "Where science meets a natural hairline.",
    image: {
      src: "/assets/mh/about-consult.webp",
      alt: "Doctor discussing a hair transplant plan with a patient",
      figCaption: "FIG. 01 · Consultation",
    },
    careCard: {
      eyebrow: "What to expect · Mister Hair",
      title: "Clear diagnosis, donor safety, and private aftercare.",
      items: [
        {
          label: "Donor area assessment",
          detail: "Donor hair is examined carefully to plan what can be safely achieved.",
        },
        {
          label: "Natural hairline design",
          detail: "Designed around your age and natural facial proportions.",
        },
        {
          label: "Post-procedure helpline",
          detail: "Direct clinic support daily (10:00 AM – 8:00 PM) at +91 73386 71338.",
        },
      ],
      footerNote: "12 locations across Bengaluru, Karnataka, Hyderabad & Tirupati",
    },
    principles: [
      {
        number: "01",
        title: "Qualified surgeons",
        description:
          "Procedures are planned and performed by registered doctors with training in hair restoration.",
      },
      {
        number: "02",
        title: "Modern technology",
        description:
          "Precise, safe and personalised hair restoration with natural-looking results.",
      },
      {
        number: "03",
        title: "Published fees",
        description:
          "Our consultation and procedure charges are explained at clinic.",
      },
    ],
    reassurances: [
      {
        id: "privacy",
        label: "Private & confidential records",
      },
      {
        id: "video",
        label: "Video consultation available",
      },
    ],
    cta: {
      label: "Book a consultation",
      href: "/contact",
    },
    diagram: {
      eyebrow: "Clinical decision path",
      heading: "Every treatment plan follows diagnosis.",
      ariaLabel:
        "Clinical decision path: Consultation leads to Diagnosis of the cause, which splits into two paths: Medical treatment, or Hair transplant surgery when suitable. Not every hair loss needs surgery.",
      caption: "Not every hair loss needs surgery.",
      steps: {
        consultation: {
          tag: "STAGE 01",
          title: "Consultation",
          detail: "In-person clinical exam or initial video discussion with a doctor.",
        },
        diagnosis: {
          tag: "STAGE 02",
          title: "Diagnosis of the cause",
          detail: "Identify hair loss cause and assess donor reserve safely.",
        },
        medical: {
          tag: "PATH A · NON-SURGICAL",
          title: "Medical treatment",
          detail: "Targeted medical or regenerative care when surgery is not needed.",
        },
        surgical: {
          tag: "PATH B · WHEN SUITABLE",
          title: "Hair transplant surgery, when suitable",
          detail: "Doctor-performed FUE, DHI or facial restoration planned for you.",
        },
      },
    },
  },

  treatments: [
    {
      slug: "fue-hair-transplant",
      number: "01",
      category: "SURGICAL RESTORATION",
      title: "FUE Hair Transplant",
      shortDescription:
        "Individual follicular unit extraction with micro-punches and natural-angle recipient sites.",
      sessionsDowntime: "Confirmed at consultation",
      image: "/assets/treatment-01.webp",
      imageAlt: "FUE Hair Transplant architectural clinical placeholder",
      overview:
        "Follicular Unit Extraction (FUE) harvests individual 1- to 4-hair follicular units from the safe occipital donor zone without a linear strip scar. Grafts are chilled in holding solution, checked under stereomicroscopy, and placed to mirror native whirl and exit angles.",
      protocolNote:
        "Specific graft numbers and punch specifications depend on donor characteristics and surgeon protocol.",
      candidacy: [
        "Androgenetic alopecia with stable donor density",
        "Patients seeking short-hair-friendly extraction with minimal linear scarring",
        "Receding hairline, temple points, or crown thinning",
      ],
      steps: [
        {
          title: "Trichoscopic donor audit",
          detail:
            "Quantifies follicular units per cm² and rules out diffuse unpatterned alopecia.",
        },
        {
          title: "Micro-punch harvesting",
          detail:
            "Performed under local anaesthesia with calibrated extraction spacing.",
        },
        {
          title: "Microscopic sorting & implantation",
          detail:
            "Single-hair units feather the frontal hairline; multi-hair units build mid-scalp volume.",
        },
      ],
      recovery:
        "Post-procedure washing and recovery timelines are provided in your written care plan at consultation.",
      faq: [
        {
          q: "Is FUE performed under general anaesthesia?",
          a: "Procedures are performed under local anaesthesia; comfort and medical screening details are confirmed during consultation.",
        },
        {
          q: "When can I return to desk work?",
          a: "Return-to-work timing depends on your procedure plan and is confirmed at consultation.",
        },
      ],
    },
    {
      slug: "dhi-implanter",
      number: "02",
      category: "PRECISION IMPLANTATION",
      title: "DHI Implanter",
      shortDescription:
        "Direct implanter-pen placement controlling depth, direction, and angle in a single motion.",
      sessionsDowntime: "Confirmed at consultation",
      image: "/assets/treatment-02.webp",
      imageAlt: "DHI Implanter clinical procedure placeholder",
      overview:
        "Direct Hair Implantation uses fine Choi-style implanter pens to place harvested follicular units directly into the recipient zone, minimizing out-of-body handling and allowing high-precision placement between existing native hairs.",
      protocolNote:
        "Device specifications and single-use needle sizes are confirmed by the treating surgeon during consultation.",
      candidacy: [
        "Diffuse thinning requiring unshaven or partially shaven placement",
        "High-definition frontal hairline refinement",
        "Patients prioritizing tight control of exit angulation",
      ],
      steps: [
        {
          title: "Hairline geometry mapping",
          detail:
            "Designed around facial proportions, age, and expected future progression.",
        },
        {
          title: "Follicular loading",
          detail:
            "Grafts are gently loaded into calibrated implanter tips by the surgical team.",
        },
        {
          title: "Direct depth-controlled placement",
          detail:
            "Each unit is positioned at the exact dermal depth and natural sweep.",
        },
      ],
      recovery:
        "Post-procedure care and follow-up review schedules are confirmed at consultation.",
      faq: [
        {
          q: "How does DHI differ from standard FUE?",
          a: "Extraction uses the same FUE principle; the distinction lies in using implanter pens for simultaneous channel opening and graft placement.",
        },
      ],
    },
    {
      slug: "beard-eyebrow-transplant",
      number: "03",
      category: "FACIAL ARCHITECTURE",
      title: "Beard & Eyebrow Transplant",
      shortDescription:
        "Single-hair follicular artistry restoring facial symmetry, jawline density, or brow arches.",
      sessionsDowntime: "Confirmed at consultation",
      image: "/assets/treatment-03.webp",
      imageAlt: "Beard and Eyebrow Transplant placeholder",
      overview:
        "Facial hair grows at acute skin-hugging angles and requires strictly single-hair follicular units. Our surgical team isolates single-hair grafts and calibrates flat exit angles for seamless beard patches, moustache gaps, or eyebrow restoration.",
      protocolNote:
        "Facial hair transplantation requires ongoing trimming as scalp-derived follicles retain scalp growth cycle characteristics.",
      candidacy: [
        "Patchy beard density or post-injury facial hair gaps",
        "Over-plucked, scarred, or congenitally sparse eyebrows",
        "Patients with compatible scalp donor calibre",
      ],
      steps: [
        {
          title: "Facial symmetry template",
          detail:
            "Drawn collaboratively in natural lighting while seated upright.",
        },
        {
          title: "Single-hair graft isolation",
          detail:
            "Stereomicroscopic dissection ensures zero coarse multi-hair tufts in the brow.",
        },
        {
          title: "Acute-angle placement",
          detail:
            "Channels oriented nearly parallel to the skin to prevent upright bristle growth.",
        },
      ],
      recovery:
        "Post-procedure washing and recovery guidance are provided at consultation.",
      faq: [
        {
          q: "Will transplanted brow hairs keep growing?",
          a: "Yes. Because follicles come from the scalp donor area, periodic trimming is part of normal maintenance.",
        },
      ],
    },
    {
      slug: "prp-growth-factors",
      number: "04",
      category: "REGENERATIVE THERAPY",
      title: "PRP & Growth Factors",
      shortDescription:
        "Autologous platelet concentrates targeting early miniaturisation and post-surgical healing.",
      sessionsDowntime: "Confirmed at consultation",
      image: "/assets/treatment-04.webp",
      imageAlt: "PRP and Growth Factors regenerative therapy placeholder",
      overview:
        "Platelet-Rich Plasma (PRP) concentrates your own platelets via closed-system centrifugation, delivering endogenous growth factors to the perifollicular dermis to support hair shaft calibre and complement medical or surgical plans.",
      protocolNote:
        "Clinical suitability varies by hair loss stage; PRP is not a substitute for surgical restoration in completely bald zones.",
      candidacy: [
        "Early-stage thinning with active miniaturised follicles",
        "Adjunct support following FUE or DHI surgery",
        "Patients preferring non-systemic biological stimulation",
      ],
      steps: [
        {
          title: "Venous blood draw",
          detail: "Small outpatient sample taken inside the treatment suite.",
        },
        {
          title: "Closed dual-spin centrifugation",
          detail:
            "Isolates platelet-rich fraction under sterile temperature control.",
        },
        {
          title: "Targeted dermal micro-infusion",
          detail:
            "Delivered across mapped thinning zones with local comfort measures.",
        },
      ],
      recovery:
        "Post-session care instructions are provided by your clinician at the clinic.",
      faq: [
        {
          q: "How many sessions are typically planned?",
          a: "Session frequency is tailored to your scalp diagnosis and confirmed at consultation.",
        },
      ],
    },
    {
      slug: "hair-fall-medical-therapy",
      number: "05",
      category: "MEDICAL PROTOCOL",
      title: "Hair Fall Medical Therapy",
      shortDescription:
        "Evidence-based topical and oral prescriptions calibrated after bloodwork and trichoscopy.",
      sessionsDowntime: "Confirmed at consultation",
      image: "/assets/treatment-05.webp",
      imageAlt: "Hair Fall Medical Therapy consultation placeholder",
      overview:
        "Surgery alone cannot halt progressive native hair thinning. Our physicians establish individualized medical regimens—combining targeted topical formulations, oral therapies where clinically appropriate, and nutritional correction—monitored via serial trichoscopy.",
      protocolNote:
        "All prescription therapies require physician screening, contraindication review, and informed consent.",
      candidacy: [
        "Acute telogen effluvium or progressive androgenetic hair fall",
        "Younger patients stabilizing loss prior to surgical candidacy",
        "Post-transplant patients protecting existing native hair",
      ],
      steps: [
        {
          title: "Diagnostic blood & scalp review",
          detail:
            "Screens ferritin, thyroid markers, vitamin D, and endocrine factors where indicated.",
        },
        {
          title: "Individualized prescription",
          detail:
            "Tailored formulation strength and tolerability plan.",
        },
        {
          title: "Quarterly trichoscopy check",
          detail:
            "Measures shaft diameter changes objectively rather than relying on guesswork.",
        },
      ],
      recovery: "Zero downtime; integrated into your daily routine.",
      faq: [
        {
          q: "Do I have to take medication before considering a transplant?",
          a: "Not always, though stabilizing active miniaturisation often improves long-term cosmetic durability. Your surgeon will discuss options openly.",
        },
      ],
    },
    {
      slug: "trichoscopy-scalp-analysis",
      number: "06",
      category: "DIAGNOSTIC MAPPING",
      title: "Trichoscopy Scalp Analysis",
      shortDescription:
        "High-magnification digital mapping of follicular density, shaft calibre, and donor reserve.",
      sessionsDowntime: "Confirmed at consultation",
      image: "/assets/treatment-06.webp",
      imageAlt: "Trichoscopy Scalp Analysis imaging placeholder",
      overview:
        "Digital trichoscopy turns subjective hair-loss impressions into quantitative baseline data. We capture calibrated micro-photographs across frontal, mid-scalp, vertex, and occipital zones to measure hairs per follicular unit and miniaturisation percentage.",
      protocolNote:
        "Diagnostic imaging supports physician judgement and does not replace clinical scalp examination.",
      candidacy: [
        "First-time visitors seeking an objective baseline",
        "Patients distinguishing patterned thinning from inflammatory scalp conditions",
        "Pre-surgical donor feasibility verification",
      ],
      steps: [
        {
          title: "Clinical history & pattern grading",
          detail: "Reviews timeline, family history, and prior treatments.",
        },
        {
          title: "Multi-zone polarized capture",
          detail:
            "Non-invasive optical lens scans 4–6 standardized scalp landmarks.",
        },
        {
          title: "Written diagnostic report",
          detail:
            "Delivered with clear graft estimates or non-surgical recommendations.",
        },
      ],
      recovery: "Non-invasive, painless, and zero downtime.",
      faq: [
        {
          q: "Do I need to shave any hair for trichoscopy?",
          a: "No shaving is needed for diagnostic trichoscopy.",
        },
      ],
    },
    {
      slug: "scar-repair-transplant",
      number: "07",
      category: "RECONSTRUCTIVE",
      title: "Scar Repair Transplant",
      shortDescription:
        "Targeted follicular camouflage for linear strip scars, trauma scars, or previous procedures.",
      sessionsDowntime: "Confirmed at consultation",
      image: "/assets/treatment-07.webp",
      imageAlt: "Scar Repair Transplant clinical placeholder",
      overview:
        "Scar tissue has altered vascularity and dermal elasticity, demanding conservative graft spacing and careful depth selection. We restore coverage across old FUT strip scars, neurosurgical incisions, or suboptimal prior transplants.",
      protocolNote:
        "Graft take in fibrotic scar tissue can be lower than in virgin scalp and may require staged sessions.",
      candidacy: [
        "Visible linear donor scars limiting short hairstyles",
        "Post-surgical or trauma scalp scars with stable healing",
        "Corrective density refinement after older plug-style grafts",
      ],
      steps: [
        {
          title: "Scar vascularity & pliability check",
          detail: "Assesses tissue thickness and safe implantation density.",
        },
        {
          title: "Conservative test or staged grafting",
          detail:
            "Prevents overcrowding compromised blood supply.",
        },
        {
          title: "Follow-up density review",
          detail:
            "Determines whether a second refinement pass is warranted at 12 months.",
        },
      ],
      recovery:
        "Healing and staged review timelines are confirmed by your surgeon at consultation.",
      faq: [
        {
          q: "Can every scar be completely erased?",
          a: "Transplantation camouflages scars by growing hair through them; it softens visibility rather than removing scar tissue itself.",
        },
      ],
    },
    {
      slug: "hair-loss-in-women",
      number: "08",
      category: "FEMALE RESTORATION",
      title: "Hair Loss in Women",
      shortDescription:
        "Diagnostic-first pathways for widening parts, temple traction loss, and diffuse thinning.",
      sessionsDowntime: "Confirmed at consultation",
      image: "/assets/treatment-08.webp",
      imageAlt: "Hair Loss in Women clinical consultation placeholder",
      overview:
        "Female hair loss frequently overlaps hormonal shifts, iron depletion, traction alopecia, and female-pattern miniaturisation. Our clinicians prioritize root-cause blood and trichoscopy diagnostics before recommending unshaven surgical or medical care.",
      protocolNote:
        "Surgical candidacy in diffuse female hair loss requires confirmed occipital donor stability.",
      candidacy: [
        "Female pattern hair loss (Ludwig I–II)",
        "Traction alopecia along frontal hairlines or temples",
        "High hairline lowering or scar camouflage",
      ],
      steps: [
        {
          title: "Comprehensive endocrine & nutritional screen",
          detail:
            "Evaluates systemic contributors alongside scalp trichoscopy.",
        },
        {
          title: "Medical & regenerative stabilization",
          detail:
            "Preserves density across diffuse zones without unnecessary surgery.",
        },
        {
          title: "Unshaven window FUE (when indicated)",
          detail:
            "Preserves surrounding hair length for discreet social recovery.",
        },
      ],
      recovery:
        "Recovery and styling guidance are confirmed at consultation.",
      faq: [
        {
          q: "Do women have to shave their head for a hair transplant?",
          a: "Usually no. Only a concealed donor strip or micro-window beneath longer hair is trimmed when surgery is indicated.",
        },
      ],
    },
  ] satisfies TreatmentItem[],

  technologies: [
    {
      id: "sapphire-fue",
      name: "Sapphire FUE",
      category: "SURGICAL RESTORATION",
      description:
        "Individual follicular unit extraction followed by channel creation with fine sapphire-tipped blades for natural hairline angulation.",
      clinicalRole:
        "Planned and performed by registered doctors after donor assessment.",
      image: "/assets/tech-01.webp",
      imageAlt: "Illustrative imagery of Sapphire FUE instruments",
    },
    {
      id: "dhi",
      name: "DHI (Direct Hair Implantation)",
      category: "PRECISION IMPLANTATION",
      description:
        "Direct implanter-pen placement controlling depth, angle, and direction in a single step between existing hairs.",
      clinicalRole:
        "Implanter-assisted graft placement tailored to hairline design.",
      image: "/assets/tech-02.webp",
      imageAlt: "Illustrative imagery of direct hair implantation",
    },
    {
      id: "digital-trichoscopy",
      name: "Digital Trichoscopy",
      category: "DIAGNOSTIC IMAGING",
      description:
        "Magnified scalp and hair-shaft imaging to evaluate follicular density, miniaturisation, and donor reserve before planning.",
      clinicalRole:
        "Establishes cause diagnosis and donor suitability prior to treatment.",
      image: "/assets/tech-01.webp",
      imageAlt: "Illustrative imagery of digital scalp trichoscopy",
    },
    {
      id: "prp-therapy",
      name: "PRP Therapy",
      category: "REGENERATIVE CARE",
      description:
        "Autologous platelet-rich plasma prepared from your own blood sample to support thinning follicles and post-surgical healing.",
      clinicalRole:
        "Supports existing follicles in suitable candidates.",
      image: "/assets/tech-03.webp",
      imageAlt: "Illustrative imagery of PRP preparation",
    },
    {
      id: "gfc-therapy",
      name: "GFC (Growth Factor Concentrate)",
      category: "REGENERATIVE CARE",
      description:
        "Concentrated growth factors derived from your blood sample to nourish scalp follicles as a non-surgical option.",
      clinicalRole:
        "Non-surgical regenerative option discussed during consultation.",
      image: "/assets/tech-02.webp",
      imageAlt: "Illustrative imagery of growth factor concentrate",
    },
    {
      id: "exosomes-therapy",
      name: "Exosome Therapy",
      category: "REGENERATIVE CARE",
      description:
        "Targeted regenerative scalp therapy evaluated alongside medical treatment for eligible hair-thinning cases.",
      clinicalRole:
        "Recommended only when clinically appropriate after diagnosis.",
      image: "/assets/tech-03.webp",
      imageAlt: "Illustrative imagery of exosome scalp therapy",
    },
  ] satisfies TechnologyItem[],

  process: [
    {
      number: "01",
      title: "Scan & diagnose",
      subtitle: "Consultation and trichoscopy",
      description:
        "Digital trichoscopy maps your donor reserve, follicular miniaturisation, and scalp health in objective detail.",
      duration: "Confirmed at consultation",
      startTime: 0.0,
      endTime: 3.0,
    },
    {
      number: "02",
      title: "Written plan",
      subtitle: "Hairline marking",
      description:
        "Your surgeon marks your hairline geometry and provides a documented graft range, medical protocol, and itemized fee.",
      duration: "Confirmed at consultation",
      startTime: 3.0,
      endTime: 4.0,
    },
    {
      number: "03",
      title: "Procedure day",
      subtitle: "Extraction, graft sorting, implantation",
      description:
        "Calm, one-patient-per-suite surgery under local anaesthesia with chilled, microscope-sorted grafts.",
      duration: "Confirmed at consultation",
      startTime: 4.0,
      endTime: 8.0,
    },
    {
      number: "04",
      title: "Growth review",
      subtitle: "Post-procedure review",
      description:
        "Scheduled surgeon check-ins at planned intervals with comparative trichoscopy.",
      duration: "Scheduled follow-up",
      startTime: 8.0,
      endTime: 10.0,
    },
  ] satisfies ProcessStep[],

  results: [
    {
      id: "case-01",
      procedure: "Hairline Restoration · Bengaluru",
      monthsSinceSurgery: "Documented follow-up",
      grafts: "Planned around individual donor density",
      doctor: "Mister Hair Surgical Team",
      note: "Unedited patient comparison from misterhair.in gallery.",
      beforeImage: "/assets/real/results-1-before.webp",
      afterImage: "/assets/real/results-1-after.webp",
      beforeAlt:
        "Patient baseline photograph prior to hairline restoration at Mister Hair Bengaluru",
      afterAlt:
        "Patient follow-up photograph after hairline restoration at Mister Hair Bengaluru",
    },
    {
      id: "case-02",
      procedure: "Frontal Hairline Design & Restoration",
      monthsSinceSurgery: "Documented follow-up",
      grafts: "Planned around individual donor density",
      doctor: "Mister Hair Surgical Team",
      note: "Unedited patient comparison from misterhair.in gallery.",
      beforeImage: "/assets/real/results-2-before.webp",
      afterImage: "/assets/real/results-2-after.webp",
      beforeAlt:
        "Patient baseline photograph with marked hairline before transplant at Mister Hair",
      afterAlt:
        "Patient follow-up photograph showing restored frontal hairline at Mister Hair",
    },
    {
      id: "case-03",
      procedure: "Hairline & Facial Density Restoration",
      monthsSinceSurgery: "Documented follow-up",
      grafts: "Planned around individual donor density",
      doctor: "Mister Hair Surgical Team",
      note: "Unedited patient comparison from misterhair.in gallery.",
      beforeImage: "/assets/real/results-3-before.webp",
      afterImage: "/assets/real/results-3-after.webp",
      beforeAlt:
        "Patient baseline photograph before restoration at Mister Hair Clinic",
      afterAlt:
        "Patient follow-up photograph after hair restoration at Mister Hair Clinic",
    },
    {
      id: "case-04",
      procedure: "Temporal & Frontal Hairline Transplant",
      monthsSinceSurgery: "Documented follow-up",
      grafts: "Planned around individual donor density",
      doctor: "Mister Hair Surgical Team",
      note: "Unedited patient comparison from misterhair.in gallery.",
      beforeImage: "/assets/real/results-4-before.webp",
      afterImage: "/assets/real/results-4-after.webp",
      beforeAlt:
        "Patient baseline frontal thinning photograph prior to procedure at Mister Hair",
      afterAlt:
        "Patient follow-up photograph with restored frontal density at Mister Hair",
    },
    {
      id: "case-05",
      procedure: "Crown & Hairline Density Restoration",
      monthsSinceSurgery: "Documented follow-up",
      grafts: "Planned around individual donor density",
      doctor: "Mister Hair Surgical Team",
      note: "Unedited patient comparison from misterhair.in gallery.",
      beforeImage: "/assets/real/results-5-before.webp",
      afterImage: "/assets/real/results-5-after.webp",
      beforeAlt:
        "Top-down baseline hairline photograph prior to treatment at Mister Hair",
      afterAlt:
        "Top-down follow-up photograph showing full frontal coverage at Mister Hair",
    },
    {
      id: "case-06",
      procedure: "Frontal Volume & Hairline Restoration",
      monthsSinceSurgery: "Documented follow-up",
      grafts: "Planned around individual donor density",
      doctor: "Mister Hair Surgical Team",
      note: "Unedited patient comparison from misterhair.in gallery.",
      beforeImage: "/assets/real/results-6-before.webp",
      afterImage: "/assets/real/results-6-after.webp",
      beforeAlt:
        "Patient baseline frontal photograph prior to hair transplant at Mister Hair",
      afterAlt:
        "Patient follow-up photograph showing restored frontal density at Mister Hair",
    },
  ] satisfies ResultCase[],

  doctors: [
    {
      id: "doc-01",
      name: "Dr. Saranya Thulasidoss",
      role: "Plastic Surgeon",
      qualification: "Confirmed at consultation",
      registrationNumber: "Confirmed at consultation",
      yearsExperience: "Confirmed at consultation",
      clinic: "Sadashivanagar Flagship, Bengaluru",
      focus: "Hairline architecture, high-density FUE & DHI restoration",
      bio: "Procedures are planned and performed by registered doctors with training in hair restoration.",
      image: "/assets/real/doctor-1.webp",
      imageAlt: "Dr. Saranya Thulasidoss, Plastic Surgeon at Mister Hair Clinic",
    },
    {
      id: "doc-02",
      name: "Dr. Souvik Roy",
      role: "Surgeon",
      qualification: "Confirmed at consultation",
      registrationNumber: "Confirmed at consultation",
      yearsExperience: "Confirmed at consultation",
      clinic: "Bengaluru Surgical Centre",
      focus: "FUE follicular extraction, graft preservation, donor management",
      bio: "Procedures are planned and performed by registered doctors with training in hair restoration.",
      image: "/assets/real/doctor-2.webp",
      imageAlt: "Dr. Souvik Roy, Surgeon at Mister Hair Clinic",
    },
    {
      id: "doc-03",
      name: "Dr. Chetan Hawaldar",
      role: "OMF Surgeon",
      qualification: "Confirmed at consultation",
      registrationNumber: "Confirmed at consultation",
      yearsExperience: "Confirmed at consultation",
      clinic: "Bengaluru Surgical Centre",
      focus: "Natural hairline planning, beard & eyebrow restoration, DHI implantation",
      bio: "Procedures are planned and performed by registered doctors with training in hair restoration.",
      image: "/assets/real/doctor-3.webp",
      imageAlt: "Dr. Chetan Hawaldar, OMF Surgeon at Mister Hair Clinic",
    },
  ] satisfies DoctorItem[],

  clinics: [
    {
      id: "clinic-01",
      name: "MisterHair Clinic — Sadashivanagar",
      city: "Bengaluru, Karnataka",
      isFlagship: true,
      address:
        "Princeton Court, 13th Cross Rd, Sadashiva Nagar, Armane Nagar, Bengaluru, Karnataka 560080",
      phone: "+91 73386 71338",
      phoneHref: "tel:+917338671338",
      directionsUrl: "https://maps.app.goo.gl/WxZ1Fv6bQSYX82fq5",
      hours: "Mon–Sun · 10:00 AM – 8:00 PM",
      suites: "Flagship consultation & surgical centre · In-person & video consultations",
      image: "/assets/real/clinic-1.webp",
      imageAlt: "Doctor discussing a hair restoration plan at Mister Hair Sadashivanagar",
    },
    {
      id: "clinic-02",
      name: "MisterHair Clinic — HRBR Layout",
      city: "Bengaluru, Karnataka",
      address: "Address confirmed on request",
      phone: "+91 73386 71338",
      phoneHref: "tel:+917338671338",
      directionsUrl:
        "https://www.google.com/maps/search/?api=1&query=MisterHair%20Clinic%20HRBR%20Layout%20Bengaluru%2C%20Karnataka",
      hours: "Mon–Sun · 10:00 AM – 8:00 PM",
      suites: "Hairline planning & restoration suite · Trichoscopy diagnostics",
      image: "/assets/real/clinic-2.webp",
      imageAlt: "Hairline marking consultation at Mister Hair HRBR Layout, Bengaluru",
    },
    {
      id: "clinic-03",
      name: "MisterHair Clinic — HSR Layout",
      city: "Bengaluru, Karnataka",
      address: "Address confirmed on request",
      phone: "+91 73386 71338",
      phoneHref: "tel:+917338671338",
      directionsUrl:
        "https://www.google.com/maps/search/?api=1&query=MisterHair%20Clinic%20HSR%20Layout%20Bengaluru%2C%20Karnataka",
      hours: "Mon–Sun · 10:00 AM – 8:00 PM",
      suites: "Consultation, PRP therapy & surgical care",
      image: "/assets/clinics-01.webp",
      imageAlt: "Consultation lounge, illustrative interior",
    },
    {
      id: "clinic-04",
      name: "MisterHair Clinic — Jayanagar",
      city: "Bengaluru, Karnataka",
      address: "Address confirmed on request",
      phone: "+91 73386 71338",
      phoneHref: "tel:+917338671338",
      directionsUrl:
        "https://www.google.com/maps/search/?api=1&query=MisterHair%20Clinic%20Jayanagar%20Bengaluru%2C%20Karnataka",
      hours: "Mon–Sun · 10:00 AM – 8:00 PM",
      suites: "Consultation & post-procedure follow-up centre",
      image: "/assets/clinics-02.webp",
      imageAlt: "Clinical treatment suite, illustrative interior",
    },
    {
      id: "clinic-05",
      name: "MisterHair Clinic — Bannerghatta",
      city: "Bengaluru, Karnataka",
      address: "Address confirmed on request",
      phone: "+91 73386 71338",
      phoneHref: "tel:+917338671338",
      directionsUrl:
        "https://www.google.com/maps/search/?api=1&query=MisterHair%20Clinic%20Bannerghatta%20Bengaluru%2C%20Karnataka",
      hours: "Mon–Sun · 10:00 AM – 8:00 PM",
      suites: "Diagnostics, medical therapy & surgical planning",
      image: "/assets/clinics-03.webp",
      imageAlt: "Clinic lounge interior, illustrative image",
    },
    {
      id: "clinic-06",
      name: "MisterHair Clinic — RR Nagar",
      city: "Bengaluru, Karnataka",
      address: "Address confirmed on request",
      phone: "+91 73386 71338",
      phoneHref: "tel:+917338671338",
      directionsUrl:
        "https://www.google.com/maps/search/?api=1&query=MisterHair%20Clinic%20RR%20Nagar%20Bengaluru%2C%20Karnataka",
      hours: "Mon–Sun · 10:00 AM – 8:00 PM",
      suites: "Scalp diagnosis & restoration consultation",
      image: "/assets/clinics-04.webp",
      imageAlt: "Clinic reception lounge, illustrative image",
    },
    {
      id: "clinic-07",
      name: "MisterHair Clinic — Mysore",
      city: "Mysuru, Karnataka",
      address: "Address confirmed on request",
      phone: "+91 73386 71338",
      phoneHref: "tel:+917338671338",
      directionsUrl:
        "https://www.google.com/maps/search/?api=1&query=MisterHair%20Clinic%20Mysore%20Mysuru%2C%20Karnataka",
      hours: "Mon–Sun · 10:00 AM – 8:00 PM",
      suites: "Consultation, medical therapy & follow-up care",
      image: "/assets/clinics-05.webp",
      imageAlt: "Architectural hallway, illustrative interior",
    },
    {
      id: "clinic-08",
      name: "MisterHair Clinic — Hubli",
      city: "Hubballi, Karnataka",
      address: "Address confirmed on request",
      phone: "+91 73386 71338",
      phoneHref: "tel:+917338671338",
      directionsUrl:
        "https://www.google.com/maps/search/?api=1&query=MisterHair%20Clinic%20Hubli%20Hubballi%2C%20Karnataka",
      hours: "Mon–Sun · 10:00 AM – 8:00 PM",
      suites: "Consultation, PRP & hair restoration assessment",
      image: "/assets/clinics-01.webp",
      imageAlt: "Consultation lounge, illustrative interior",
    },
    {
      id: "clinic-09",
      name: "MisterHair Clinic — Davanagere",
      city: "Davanagere, Karnataka",
      address: "Address confirmed on request",
      phone: "+91 73386 71338",
      phoneHref: "tel:+917338671338",
      directionsUrl:
        "https://www.google.com/maps/search/?api=1&query=MisterHair%20Clinic%20Davanagere%20Davanagere%2C%20Karnataka",
      hours: "Mon–Sun · 10:00 AM – 8:00 PM",
      suites: "Scalp assessment & medical treatment planning",
      image: "/assets/clinics-02.webp",
      imageAlt: "Treatment suite, illustrative interior",
    },
    {
      id: "clinic-10",
      name: "MisterHair Clinic — Kukatpally",
      city: "Hyderabad, Telangana",
      address: "Address confirmed on request",
      phone: "+91 73386 71338",
      phoneHref: "tel:+917338671338",
      directionsUrl:
        "https://www.google.com/maps/search/?api=1&query=MisterHair%20Clinic%20Kukatpally%20Hyderabad%2C%20Telangana",
      hours: "Mon–Sun · 10:00 AM – 8:00 PM",
      suites: "Consultation, trichoscopy & restoration care",
      image: "/assets/clinics-03.webp",
      imageAlt: "Clinic lounge interior, illustrative image",
    },
    {
      id: "clinic-11",
      name: "MisterHair Clinic — Jubilee Hills",
      city: "Hyderabad, Telangana",
      address: "Address confirmed on request",
      phone: "+91 73386 71338",
      phoneHref: "tel:+917338671338",
      directionsUrl:
        "https://www.google.com/maps/search/?api=1&query=MisterHair%20Clinic%20Jubilee%20Hills%20Hyderabad%2C%20Telangana",
      hours: "Mon–Sun · 10:00 AM – 8:00 PM",
      suites: "Surgical restoration & private consultation suites",
      image: "/assets/clinics-04.webp",
      imageAlt: "Clinic reception lounge, illustrative image",
    },
    {
      id: "clinic-12",
      name: "MisterHair Clinic — Tirupati",
      city: "Tirupati, Andhra Pradesh",
      address: "Address confirmed on request",
      phone: "+91 73386 71338",
      phoneHref: "tel:+917338671338",
      directionsUrl:
        "https://www.google.com/maps/search/?api=1&query=MisterHair%20Clinic%20Tirupati%20Tirupati%2C%20Andhra%20Pradesh",
      hours: "Mon–Sun · 10:00 AM – 8:00 PM",
      suites: "Consultation, diagnostics & hair care services",
      image: "/assets/clinics-05.webp",
      imageAlt: "Architectural interior, illustrative image",
    },
  ] satisfies ClinicItem[],

  pricing: [
    {
      id: "diagnostic-consult",
      title: "Surgeon Consultation & Diagnosis",
      category: "DIAGNOSTICS",
      price: "Explained at clinic",
      unit: "In-clinic or initial video consultation",
      description:
        "Every treatment starts with finding the cause of your hair loss and checking donor suitability.",
      includes: [
        "Doctor-led scalp & donor area assessment",
        "Cause diagnosis before treatment selection",
        "Written medical or surgical plan",
        "Consultation charges explained upfront at clinic",
      ],
      note: "Our consultation and procedure charges are explained transparently at the clinic.",
    },
    {
      id: "fue-dhi-surgical",
      title: "FUE / DHI Hair Restoration",
      category: "SURGICAL",
      price: "Customised per graft plan",
      unit: "Based on donor assessment & coverage zone",
      description:
        "Procedures are planned and performed by registered surgeons in a clinical setting.",
      includes: [
        "Doctor-designed natural hairline around facial proportions",
        "Registered surgical execution (FUE / DHI / Facial)",
        "Post-procedure helpline & scheduled follow-ups",
        "Complete procedure fee breakdown provided at clinic",
      ],
      note: "Procedure charges are explained at clinic once your donor area and graft requirement are assessed.",
    },
    {
      id: "regenerative-medical",
      title: "PRP, Exosome & Medical Therapy",
      category: "NON-SURGICAL",
      price: "Explained at clinic",
      unit: "Per session or doctor-advised protocol",
      description:
        "Targeted non-surgical treatments and regenerative hair support tailored by your doctor.",
      includes: [
        "PRP Therapy for hair loss",
        "Exosome Therapy & Hair Treatment for Women",
        "Periodic physician progress checks",
      ],
      note: "Individual session charges and treatment suitability are explained during consultation.",
    },
  ] satisfies PricingTier[],

  blog: [
    {
      slug: "why-trichoscopy-comes-before-graft-counts",
      category: "DIAGNOSTICS",
      title: "Why Digital Trichoscopy Always Comes Before Graft Counts",
      excerpt:
        "Estimating transplant numbers from a quick photograph risks over-harvesting. Here is what microscopic scalp mapping reveals first.",
      publishedAt: "2026-10",
      readTime: "4 min read",
      author: "Dr. Saranya Thulasidoss",
      image: "/assets/blog-01.webp",
      imageAlt: "Macro view of scalp hair shafts, illustrative editorial image",
      sections: [
        {
          heading: "Measuring donor capacity objectively",
          body: "Every safe hair transplant respects the finite supply of the occipital donor zone. Digital trichoscopy measures follicular units per square centimetre, average hairs per unit, and shaft diameter before any surgical design is proposed.",
        },
        {
          heading: "Spotting miniaturisation early",
          body: "When native hairs show more than 20% diameter variation, active miniaturisation is underway. Identifying this early allows physicians to stabilize native density medically rather than chasing progressive hair loss with premature surgery. [VERIFY]",
        },
      ],
    },
    {
      slug: "fue-vs-dhi-what-actually-changes",
      category: "SURGICAL SCIENCE",
      title: "FUE vs DHI Implanters: What Actually Changes in the Theatre",
      excerpt:
        "Both approaches harvest follicles individually. The real difference lies in channel creation, graft handling time, and patient suitability.",
      publishedAt: "2026-10",
      readTime: "5 min read",
      author: "Dr. Chetan Hawaldar",
      image: "/assets/blog-02.webp",
      imageAlt: "Clean minimalist clinical instrument surface, illustrative image",
      sections: [
        {
          heading: "Shared foundation: individual follicular extraction",
          body: "In both FUE and DHI protocols, donor units are extracted one by one with micro-punches so there is no linear strip incision.",
        },
        {
          heading: "Pre-made micro-channels vs implanter pens",
          body: "Classic sapphire FUE creates precise recipient micro-channels first and places grafts with fine forceps. DHI loads each graft into a hollow needle implanter to open and place simultaneously. Neither tool replaces surgical judgement on hairline angulation.",
        },
      ],
    },
    {
      slug: "twelve-month-follicle-growth-timeline",
      category: "RECOVERY",
      title: "The 12-Month Follicle Growth Timeline, Month by Month",
      excerpt:
        "From early shedding in weeks three to six to final shaft thickening at one year—what patients actually observe after restoration.",
      publishedAt: "2026-10",
      readTime: "4 min read",
      author: "Dr. Souvik Roy",
      image: "/assets/blog-03.webp",
      imageAlt: "Healthy hair sheen, illustrative editorial image",
      sections: [
        {
          heading: "Weeks 1–6: healing and expected shedding",
          body: "Surface crusts clear during the first 10 days. Shortly afterward, transplanted hair shafts often enter a temporary resting phase and shed while the follicle bulb remains anchored beneath the dermis.",
        },
        {
          heading: "Months 4–12: emergence and calibre maturation",
          body: "Fine new hairs typically emerge around month 3 to 4, gradually darkening and thickening through months 8 to 12. [VERIFY]",
        },
      ],
    },
  ] satisfies BlogPost[],

  faqs: [
    {
      q: "Are consultations led by a surgeon or a sales consultant?",
      a: "Every Mister Hair assessment is reviewed and signed off by a registered medical doctor. You receive a written clinical plan with zero sales pressure.",
    },
    {
      q: "How long does it take to see full transplant growth?",
      a: "Early emergence typically begins around months 3–4, with meaningful cosmetic density between months 6–9 and final calibre maturation around month 12. [VERIFY]",
    },
    {
      q: "Do you publish unedited patient photographs?",
      a: "Yes. Results are only published with explicit written patient consent, consistent lighting, and procedure/timeline disclosure. Results vary.",
    },
  ],
};

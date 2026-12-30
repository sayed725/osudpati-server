import "dotenv/config";
import { env } from "../../src/config/env";
import { auth } from "../../src/lib/auth";
import { prisma } from "../../src/lib/prisma";
import {
  DosageForm,
  OrderItemStatus,
  OrderStatus,
  UserRole,
  UserStatus,
} from "../../generated/prisma/enums";

const DEMO_PASSWORD = "Password123!";

async function ensureUser(input: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  image?: string;
}) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existing) {
    return existing;
  }

  // Better Auth hook blocks ADMIN directly on sign-up, so create as CUSTOMER
  // and promote to ADMIN right after.
  const signUpRole =
    input.role === UserRole.ADMIN ? UserRole.CUSTOMER : input.role;

  await auth.api.signUpEmail({
    body: {
      name: input.name,
      email: input.email,
      password: input.password,
      role: signUpRole,
      image: input.image,
    },
  });

  return prisma.user.update({
    where: { email: input.email },
    data: {
      role: input.role,
      status: UserStatus.ACTIVE,
      emailVerified: true,
      ...(input.image ? { image: input.image } : {}),
    },
  });
}

function futureDate(monthsAhead: number): Date {
  const d = new Date();
  d.setMonth(d.getMonth() + monthsAhead);
  return d;
}

async function seedDemoData() {
  console.log("Seeding Osudpati demo data...");

  // 1. Users (Admin, Sellers, Customers)
  const admin = await ensureUser({
    name: env.APP_ADMIN,
    email: env.APP_ADMIN_EMAIL,
    password: env.APP_ADMIN_PASS,
    role: UserRole.ADMIN,
  });

  const sellerLazz = await ensureUser({
    name: "Lazz Pharma",
    email: "seller.lazz@osudpati.com",
    password: DEMO_PASSWORD,
    role: UserRole.SELLER,
  });

  const sellerArogga = await ensureUser({
    name: "Arogga Care Pharmacy",
    email: "seller.arogga@osudpati.com",
    password: DEMO_PASSWORD,
    role: UserRole.SELLER,
  });

  const sellerTamanna = await ensureUser({
    name: "Tamanna Pharmacy",
    email: "seller.tamanna@osudpati.com",
    password: DEMO_PASSWORD,
    role: UserRole.SELLER,
  });

  const customerRahim = await ensureUser({
    name: "Rahim Uddin",
    email: "rahim@osudpati.com",
    password: DEMO_PASSWORD,
    role: UserRole.CUSTOMER,
  });

  const customerNusrat = await ensureUser({
    name: "Nusrat Jahan",
    email: "nusrat@osudpati.com",
    password: DEMO_PASSWORD,
    role: UserRole.CUSTOMER,
  });

  const customerTanvir = await ensureUser({
    name: "Tanvir Hasan",
    email: "tanvir@osudpati.com",
    password: DEMO_PASSWORD,
    role: UserRole.CUSTOMER,
  });

  console.log(
    `Users ready: 1 admin (${admin.email}), 3 sellers, 3 customers`,
  );

  // 2. Categories
  const categoryData = [
    {
      slug: "pain-fever",
      name: "Pain & Fever",
      isFeatured: true,
      description: "Fast-acting analgesics and antipyretics for fever and everyday aches.",
      image: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600&q=80",
    },
    {
      slug: "gastric-acidity",
      name: "Gastric & Acidity",
      isFeatured: true,
      description: "PPIs and antacids for heartburn, acidity, and ulcer relief.",
      image: "https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=600&q=80",
    },
    {
      slug: "cold-cough-allergy",
      name: "Cold, Cough & Allergy",
      isFeatured: true,
      description: "Antihistamines and syrups for seasonal allergies, cold, and cough.",
      image: "https://images.unsplash.com/photo-1550572017-edd951b55104?w=600&q=80",
    },
    {
      slug: "vitamins-supplements",
      name: "Vitamins & Supplements",
      isFeatured: true,
      description: "Daily multivitamins, Vitamin C, calcium, and immunity boosters.",
      image: "https://images.unsplash.com/photo-1577401239170-897942555fb3?w=600&q=80",
    },
    {
      slug: "first-aid-antiseptics",
      name: "First Aid & Antiseptics",
      isFeatured: false,
      description: "Antiseptic creams and essentials for minor cuts, burns, and wounds.",
      image: "https://images.unsplash.com/photo-1603398938378-e54eab446dde?w=600&q=80",
    },
    {
      slug: "skin-care-ointments",
      name: "Skin Care & Ointments",
      isFeatured: false,
      description: "Topical ointments and creams for skin infections and irritation.",
      image: "https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=600&q=80",
    },
    {
      slug: "eye-ear-care",
      name: "Eye & Ear Care",
      isFeatured: false,
      description: "Sterile drops for dry, red, or irritated eyes and minor ear care.",
      image: "https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=600&q=80",
    },
    {
      slug: "oral-rehydration-digestion",
      name: "Oral Rehydration & Digestion",
      isFeatured: false,
      description: "ORS sachets and digestive aids to restore fluids and electrolytes.",
      image: "https://images.unsplash.com/photo-1585435557343-3b092031a831?w=600&q=80",
    },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoryData) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
    categories[cat.slug] = record.id;
  }

  console.log(`Categories ready: ${categoryData.length}`);

  // 3. Medicines (authentic Bangladesh OTC items)
  const medicineData = [
    {
      slug: "napa-500mg-tablet",
      brandName: "Napa",
      genericName: "Paracetamol",
      manufacturer: "Beximco Pharmaceuticals Ltd.",
      isFeatured: true,
      strength: "500 mg",
      dosageForm: DosageForm.TABLET,
      unit: "tablet",
      packSize: 10,
      dosageInfo: "Adults: 1-2 tablets every 4-6 hours as needed. Max 8 tablets/day.",
      price: 12,
      piecePrice: 1.2,
      stockQuantity: 500,
      expiryDate: futureDate(24),
      image: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600&q=80",
      description: "Trusted paracetamol tablet for fast relief from fever, headache, and mild-to-moderate pain.",
      categorySlug: "pain-fever",
      sellerId: sellerLazz.id,
    },
    {
      slug: "napa-extra-500mg-65mg",
      brandName: "Napa Extra",
      genericName: "Paracetamol + Caffeine",
      manufacturer: "Beximco Pharmaceuticals Ltd.",
      isFeatured: true,
      strength: "500 mg + 65 mg",
      dosageForm: DosageForm.TABLET,
      unit: "tablet",
      packSize: 12,
      dosageInfo: "Adults: 1-2 tablets every 4-6 hours. Do not exceed 8 tablets in 24 hours.",
      price: 30,
      piecePrice: 2.5,
      stockQuantity: 350,
      expiryDate: futureDate(20),
      image: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600&q=80",
      description: "Enhanced pain relief combining paracetamol with caffeine for migraines and body aches.",
      categorySlug: "pain-fever",
      sellerId: sellerLazz.id,
    },
    {
      slug: "ace-500mg-tablet",
      brandName: "Ace",
      genericName: "Paracetamol",
      manufacturer: "Square Pharmaceuticals Ltd.",
      isFeatured: false,
      strength: "500 mg",
      dosageForm: DosageForm.TABLET,
      unit: "tablet",
      packSize: 10,
      dosageInfo: "Adults: 1-2 tablets every 4-6 hours as required.",
      price: 12,
      piecePrice: 1.2,
      stockQuantity: 600,
      expiryDate: futureDate(26),
      image: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600&q=80",
      description: "Effective antipyretic and analgesic tablet for fever, toothache, and muscle pain.",
      categorySlug: "pain-fever",
      sellerId: sellerArogga.id,
    },
    {
      slug: "napa-syrup-60ml",
      brandName: "Napa Syrup",
      genericName: "Paracetamol",
      manufacturer: "Beximco Pharmaceuticals Ltd.",
      isFeatured: false,
      strength: "120 mg/5 ml",
      dosageForm: DosageForm.SYRUP,
      unit: "bottle",
      packSize: 1,
      dosageInfo: "Children: Dose by age/weight every 4-6 hours. Shake well before use.",
      price: 35,
      piecePrice: null,
      stockQuantity: 180,
      expiryDate: futureDate(18),
      image: "https://images.unsplash.com/photo-1585435557343-3b092031a831?w=600&q=80",
      description: "Gentle pediatric paracetamol suspension for fever and pain relief in children.",
      categorySlug: "pain-fever",
      sellerId: sellerTamanna.id,
    },
    {
      slug: "seclo-20mg-capsule",
      brandName: "Seclo",
      genericName: "Omeprazole",
      manufacturer: "Square Pharmaceuticals Ltd.",
      isFeatured: true,
      strength: "20 mg",
      dosageForm: DosageForm.CAPSULE,
      unit: "capsule",
      packSize: 10,
      dosageInfo: "Take 1 capsule daily before a meal, preferably in the morning.",
      price: 60,
      piecePrice: 6,
      stockQuantity: 420,
      expiryDate: futureDate(22),
      image: "https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=600&q=80",
      description: "Proton pump inhibitor widely used for acidity, GERD, and peptic ulcer protection.",
      categorySlug: "gastric-acidity",
      sellerId: sellerLazz.id,
    },
    {
      slug: "sergel-20mg-capsule",
      brandName: "Sergel",
      genericName: "Esomeprazole",
      manufacturer: "Healthcare Pharmaceuticals Ltd.",
      isFeatured: true,
      strength: "20 mg",
      dosageForm: DosageForm.CAPSULE,
      unit: "capsule",
      packSize: 10,
      dosageInfo: "1 capsule once daily 30-60 minutes before meal.",
      price: 70,
      piecePrice: 7,
      stockQuantity: 380,
      expiryDate: futureDate(21),
      image: "https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=600&q=80",
      description: "Long-lasting relief from acid reflux, heartburn, and stomach ulcers.",
      categorySlug: "gastric-acidity",
      sellerId: sellerArogga.id,
    },
    {
      slug: "maxpro-20mg-tablet",
      brandName: "Maxpro",
      genericName: "Esomeprazole",
      manufacturer: "Renata Limited",
      isFeatured: false,
      strength: "20 mg",
      dosageForm: DosageForm.TABLET,
      unit: "tablet",
      packSize: 14,
      dosageInfo: "Take 1 tablet daily before eating.",
      price: 98,
      piecePrice: 7,
      stockQuantity: 290,
      expiryDate: futureDate(19),
      image: "https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=600&q=80",
      description: "Reliable gastric acid reducer designed for sustained 24-hour protection.",
      categorySlug: "gastric-acidity",
      sellerId: sellerTamanna.id,
    },
    {
      slug: "entacyd-plus-suspension",
      brandName: "Entacyd Plus",
      genericName: "Aluminium Hydroxide + Magnesium Hydroxide + Simethicone",
      manufacturer: "Square Pharmaceuticals Ltd.",
      isFeatured: false,
      strength: "400 mg + 400 mg + 30 mg/5 ml",
      dosageForm: DosageForm.SUSPENSION,
      unit: "bottle",
      packSize: 1,
      dosageInfo: "Take 2 teaspoons after meals and at bedtime.",
      price: 80,
      piecePrice: null,
      stockQuantity: 150,
      expiryDate: futureDate(16),
      image: "https://images.unsplash.com/photo-1585435557343-3b092031a831?w=600&q=80",
      description: "Fast-acting antacid and anti-gas suspension for bloating and sour stomach.",
      categorySlug: "gastric-acidity",
      sellerId: sellerLazz.id,
    },
    {
      slug: "fexo-120mg-tablet",
      brandName: "Fexo",
      genericName: "Fexofenadine Hydrochloride",
      manufacturer: "Square Pharmaceuticals Ltd.",
      isFeatured: true,
      strength: "120 mg",
      dosageForm: DosageForm.TABLET,
      unit: "tablet",
      packSize: 10,
      dosageInfo: "Adults: 1 tablet once daily before a meal.",
      price: 90,
      piecePrice: 9,
      stockQuantity: 260,
      expiryDate: futureDate(22),
      image: "https://images.unsplash.com/photo-1550572017-edd951b55104?w=600&q=80",
      description: "Non-drowsy antihistamine for sneezing, runny nose, and seasonal allergic rhinitis.",
      categorySlug: "cold-cough-allergy",
      sellerId: sellerArogga.id,
    },
    {
      slug: "alatrol-10mg-tablet",
      brandName: "Alatrol",
      genericName: "Cetirizine Hydrochloride",
      manufacturer: "Square Pharmaceuticals Ltd.",
      isFeatured: false,
      strength: "10 mg",
      dosageForm: DosageForm.TABLET,
      unit: "tablet",
      packSize: 10,
      dosageInfo: "Adults: 1 tablet daily, preferably in the evening.",
      price: 30,
      piecePrice: 3,
      stockQuantity: 400,
      expiryDate: futureDate(25),
      image: "https://images.unsplash.com/photo-1550572017-edd951b55104?w=600&q=80",
      description: "Effective relief from itching, hives, watery eyes, and allergic cold symptoms.",
      categorySlug: "cold-cough-allergy",
      sellerId: sellerTamanna.id,
    },
    {
      slug: "tuska-syrup-100ml",
      brandName: "Tuska",
      genericName: "Dextromethorphan + Pseudoephedrine + Triprolidine",
      manufacturer: "Square Pharmaceuticals Ltd.",
      isFeatured: false,
      strength: "100 ml",
      dosageForm: DosageForm.SYRUP,
      unit: "bottle",
      packSize: 1,
      dosageInfo: "Adults: 2 teaspoons 3 times daily.",
      price: 95,
      piecePrice: null,
      stockQuantity: 140,
      expiryDate: futureDate(15),
      image: "https://images.unsplash.com/photo-1585435557343-3b092031a831?w=600&q=80",
      description: "Multi-symptom cough syrup for dry cough, nasal congestion, and cold relief.",
      categorySlug: "cold-cough-allergy",
      sellerId: sellerLazz.id,
    },
    {
      slug: "ceevit-250mg-chewable",
      brandName: "Ceevit",
      genericName: "Ascorbic Acid (Vitamin C)",
      manufacturer: "Square Pharmaceuticals Ltd.",
      isFeatured: true,
      strength: "250 mg",
      dosageForm: DosageForm.TABLET,
      unit: "tablet",
      packSize: 10,
      dosageInfo: "Chew 1-2 tablets daily after meals.",
      price: 19,
      piecePrice: 1.9,
      stockQuantity: 700,
      expiryDate: futureDate(24),
      image: "https://images.unsplash.com/photo-1577401239170-897942555fb3?w=600&q=80",
      description: "Orange-flavored chewable Vitamin C tablets to support daily immunity and skin health.",
      categorySlug: "vitamins-supplements",
      sellerId: sellerLazz.id,
    },
    {
      slug: "bextram-gold-multivitamin",
      brandName: "Bextram Gold",
      genericName: "Multivitamin & Multimineral",
      manufacturer: "Beximco Pharmaceuticals Ltd.",
      isFeatured: true,
      strength: "A-Z Formula",
      dosageForm: DosageForm.TABLET,
      unit: "tablet",
      packSize: 30,
      dosageInfo: "Adults: 1 tablet daily with a meal.",
      price: 270,
      piecePrice: 9,
      stockQuantity: 120,
      expiryDate: futureDate(18),
      image: "https://images.unsplash.com/photo-1577401239170-897942555fb3?w=600&q=80",
      description: "Complete daily A-Z multivitamin and mineral supplement for energy and vitality.",
      categorySlug: "vitamins-supplements",
      sellerId: sellerArogga.id,
    },
    {
      slug: "calbo-d-500mg-200iu",
      brandName: "Calbo-D",
      genericName: "Calcium Carbonate + Vitamin D3",
      manufacturer: "Square Pharmaceuticals Ltd.",
      isFeatured: false,
      strength: "500 mg + 200 IU",
      dosageForm: DosageForm.TABLET,
      unit: "tablet",
      packSize: 15,
      dosageInfo: "Take 1-2 tablets daily with plenty of water after meals.",
      price: 150,
      piecePrice: 10,
      stockQuantity: 210,
      expiryDate: futureDate(20),
      image: "https://images.unsplash.com/photo-1577401239170-897942555fb3?w=600&q=80",
      description: "Bone-strength supplement combining elemental calcium with Vitamin D3 for absorption.",
      categorySlug: "vitamins-supplements",
      sellerId: sellerTamanna.id,
    },
    {
      slug: "savlon-antiseptic-cream-30g",
      brandName: "Savlon Antiseptic Cream",
      genericName: "Chlorhexidine + Cetrimide",
      manufacturer: "ACI Limited",
      isFeatured: false,
      strength: "30 g",
      dosageForm: DosageForm.CREAM,
      unit: "tube",
      packSize: 1,
      dosageInfo: "Apply gently to clean minor cuts, scrapes, or burns 2-3 times daily.",
      price: 65,
      piecePrice: null,
      stockQuantity: 200,
      expiryDate: futureDate(24),
      image: "https://images.unsplash.com/photo-1603398938378-e54eab446dde?w=600&q=80",
      description: "Soothing antiseptic first-aid cream to protect minor wounds from infection.",
      categorySlug: "first-aid-antiseptics",
      sellerId: sellerTamanna.id,
    },
    {
      slug: "bactrocin-ointment-10g",
      brandName: "Bactrocin",
      genericName: "Mupirocin",
      manufacturer: "Square Pharmaceuticals Ltd.",
      isFeatured: false,
      strength: "2% (10 g)",
      dosageForm: DosageForm.OINTMENT,
      unit: "tube",
      packSize: 1,
      dosageInfo: "Apply a small amount to the affected area 3 times daily for up to 10 days.",
      price: 135,
      piecePrice: null,
      stockQuantity: 95,
      expiryDate: futureDate(14),
      image: "https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=600&q=80",
      description: "Topical antibacterial ointment for localized skin infections and abrasions.",
      categorySlug: "skin-care-ointments",
      sellerId: sellerArogga.id,
    },
    {
      slug: "naphazoline-eye-drops-10ml",
      brandName: "Naphazol",
      genericName: "Naphazoline Hydrochloride",
      manufacturer: "Aristopharma Ltd.",
      isFeatured: false,
      strength: "0.05% (10 ml)",
      dosageForm: DosageForm.DROPS,
      unit: "bottle",
      packSize: 1,
      dosageInfo: "Instill 1-2 drops into the affected eye every 4-6 hours as needed.",
      price: 45,
      piecePrice: null,
      stockQuantity: 110,
      expiryDate: futureDate(12),
      image: "https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=600&q=80",
      description: "Sterile eye drops for fast relief from redness and mild eye irritation.",
      categorySlug: "eye-ear-care",
      sellerId: sellerLazz.id,
    },
    {
      slug: "orsaline-n-pack",
      brandName: "Orsaline-N",
      genericName: "Oral Rehydration Salts (ORS)",
      manufacturer: "SMC Enterprise Ltd.",
      isFeatured: true,
      strength: "500 ml sachet",
      dosageForm: DosageForm.TABLET,
      unit: "sachet",
      packSize: 10,
      dosageInfo: "Dissolve 1 sachet in 500 ml of clean drinking water. Drink within 12 hours.",
      price: 55,
      piecePrice: 5.5,
      stockQuantity: 600,
      expiryDate: futureDate(30),
      image: "https://images.unsplash.com/photo-1585435557343-3b092031a831?w=600&q=80",
      description: "WHO-formula oral rehydration salts to rapidly replace lost fluids and electrolytes.",
      categorySlug: "oral-rehydration-digestion",
      sellerId: sellerTamanna.id,
    },
  ];

  const medicines: Record<
    string,
    { id: string; price: number; sellerId: string }
  > = {};

  for (const med of medicineData) {
    const { categorySlug, ...rest } = med;
    const record = await prisma.medicine.upsert({
      where: {
        sellerId_slug: {
          sellerId: med.sellerId,
          slug: med.slug,
        },
      },
      update: {},
      create: {
        ...rest,
        categoryId: categories[categorySlug],
      },
    });
    medicines[med.slug] = {
      id: record.id,
      price: record.price,
      sellerId: record.sellerId,
    };
  }

  console.log(`Medicines ready: ${medicineData.length}`);

  // 4. Orders & OrderItems (fixed orderNumber for idempotency)
  const orderConfigs = [
    {
      orderNumber: "OSP-DEMO-1001",
      status: OrderStatus.DELIVERED,
      customerId: customerRahim.id,
      shippingName: "Rahim Uddin",
      shippingPhone: "01711-234567",
      shippingAddress: "House 14, Road 7, Dhanmondi",
      shippingCity: "Dhaka",
      shippingPostalCode: "1209",
      items: [
        { slug: "napa-500mg-tablet", quantity: 3, status: OrderItemStatus.SHIPPED },
        { slug: "seclo-20mg-capsule", quantity: 2, status: OrderItemStatus.SHIPPED },
        { slug: "ceevit-250mg-chewable", quantity: 2, status: OrderItemStatus.SHIPPED },
      ],
    },
    {
      orderNumber: "OSP-DEMO-1002",
      status: OrderStatus.DELIVERED,
      customerId: customerNusrat.id,
      shippingName: "Nusrat Jahan",
      shippingPhone: "01812-345678",
      shippingAddress: "Flat 5B, Gulshan-1",
      shippingCity: "Dhaka",
      shippingPostalCode: "1212",
      items: [
        { slug: "fexo-120mg-tablet", quantity: 2, status: OrderItemStatus.SHIPPED },
        { slug: "bextram-gold-multivitamin", quantity: 1, status: OrderItemStatus.SHIPPED },
      ],
    },
    {
      orderNumber: "OSP-DEMO-1003",
      status: OrderStatus.DELIVERED,
      customerId: customerTanvir.id,
      shippingName: "Tanvir Hasan",
      shippingPhone: "01913-456789",
      shippingAddress: "22 Nasirabad Housing Society",
      shippingCity: "Chattogram",
      shippingPostalCode: "4209",
      items: [
        { slug: "sergel-20mg-capsule", quantity: 2, status: OrderItemStatus.SHIPPED },
        { slug: "orsaline-n-pack", quantity: 1, status: OrderItemStatus.SHIPPED },
        { slug: "savlon-antiseptic-cream-30g", quantity: 1, status: OrderItemStatus.SHIPPED },
      ],
    },
    {
      orderNumber: "OSP-DEMO-1004",
      status: OrderStatus.SHIPPED,
      customerId: customerRahim.id,
      shippingName: "Rahim Uddin",
      shippingPhone: "01711-234567",
      shippingAddress: "House 14, Road 7, Dhanmondi",
      shippingCity: "Dhaka",
      shippingPostalCode: "1209",
      items: [
        { slug: "napa-extra-500mg-65mg", quantity: 2, status: OrderItemStatus.SHIPPED },
        { slug: "tuska-syrup-100ml", quantity: 1, status: OrderItemStatus.SHIPPED },
      ],
    },
    {
      orderNumber: "OSP-DEMO-1005",
      status: OrderStatus.PROCESSING,
      customerId: customerNusrat.id,
      shippingName: "Nusrat Jahan",
      shippingPhone: "01812-345678",
      shippingAddress: "Flat 5B, Gulshan-1",
      shippingCity: "Dhaka",
      shippingPostalCode: "1212",
      items: [
        { slug: "calbo-d-500mg-200iu", quantity: 1, status: OrderItemStatus.PROCESSING },
        { slug: "entacyd-plus-suspension", quantity: 1, status: OrderItemStatus.PROCESSING },
      ],
    },
    {
      orderNumber: "OSP-DEMO-1006",
      status: OrderStatus.PLACED,
      customerId: customerTanvir.id,
      shippingName: "Tanvir Hasan",
      shippingPhone: "01913-456789",
      shippingAddress: "Amberkhana Point, Zindabazar",
      shippingCity: "Sylhet",
      shippingPostalCode: "3100",
      items: [
        { slug: "ace-500mg-tablet", quantity: 5, status: OrderItemStatus.PROCESSING },
        { slug: "alatrol-10mg-tablet", quantity: 2, status: OrderItemStatus.PROCESSING },
      ],
    },
  ];

  const ordersByNumber: Record<string, string> = {};

  for (const cfg of orderConfigs) {
    const existingOrder = await prisma.order.findUnique({
      where: { orderNumber: cfg.orderNumber },
    });

    if (existingOrder) {
      ordersByNumber[cfg.orderNumber] = existingOrder.id;
      continue;
    }

    const orderItemsData = cfg.items.map((item) => {
      const med = medicines[item.slug];
      const subTotal = Number((med.price * item.quantity).toFixed(2));
      return {
        medicineId: med.id,
        sellerId: med.sellerId,
        quantity: item.quantity,
        unitPrice: med.price,
        subTotal,
        status: item.status,
      };
    });

    const totalAmount = Number(
      orderItemsData.reduce((sum, i) => sum + i.subTotal, 0).toFixed(2),
    );

    const createdOrder = await prisma.order.create({
      data: {
        orderNumber: cfg.orderNumber,
        status: cfg.status,
        totalAmount,
        paymentMethod: "COD",
        customerId: cfg.customerId,
        shippingName: cfg.shippingName,
        shippingPhone: cfg.shippingPhone,
        shippingAddress: cfg.shippingAddress,
        shippingCity: cfg.shippingCity,
        shippingPostalCode: cfg.shippingPostalCode,
        orderItems: {
          create: orderItemsData,
        },
      },
    });

    ordersByNumber[cfg.orderNumber] = createdOrder.id;
  }

  console.log(`Orders ready: ${orderConfigs.length}`);

  // 5. Reviews (only on DELIVERED orders)
  const reviewConfigs = [
    {
      orderNumber: "OSP-DEMO-1001",
      slug: "napa-500mg-tablet",
      customerId: customerRahim.id,
      rating: 5,
      comment: "Genuine product with long expiry date. Delivered to Dhanmondi within a few hours.",
    },
    {
      orderNumber: "OSP-DEMO-1001",
      slug: "seclo-20mg-capsule",
      customerId: customerRahim.id,
      rating: 4.5,
      comment: "Well packaged and works as expected for morning acidity.",
    },
    {
      orderNumber: "OSP-DEMO-1002",
      slug: "fexo-120mg-tablet",
      customerId: customerNusrat.id,
      rating: 5,
      comment: "No drowsiness at all and stopped my seasonal allergy sneezing quickly.",
    },
    {
      orderNumber: "OSP-DEMO-1002",
      slug: "bextram-gold-multivitamin",
      customerId: customerNusrat.id,
      rating: 4,
      comment: "Sealed original bottle. Good daily multivitamin at a fair price.",
    },
    {
      orderNumber: "OSP-DEMO-1003",
      slug: "sergel-20mg-capsule",
      customerId: customerTanvir.id,
      rating: 5,
      comment: "Fast shipping to Chattogram and authentic Healthcare Pharma batch.",
    },
    {
      orderNumber: "OSP-DEMO-1003",
      slug: "orsaline-n-pack",
      customerId: customerTanvir.id,
      rating: 5,
      comment: "Always keep a pack at home. Fresh stock and neat delivery.",
    },
  ];

  for (const rev of reviewConfigs) {
    const orderId = ordersByNumber[rev.orderNumber];
    const medicineId = medicines[rev.slug].id;

    await prisma.review.upsert({
      where: {
        orderId_medicineId_customerId: {
          orderId,
          medicineId,
          customerId: rev.customerId,
        },
      },
      update: {},
      create: {
        orderId,
        medicineId,
        customerId: rev.customerId,
        rating: rev.rating,
        comment: rev.comment,
      },
    });
  }

  console.log(`Reviews ready: ${reviewConfigs.length}`);
  console.log("✅ Demo seed completed successfully!");
  console.log(`   Demo account password (sellers & customers): ${DEMO_PASSWORD}`);
}

seedDemoData()
  .catch((error) => {
    console.error("❌ Demo seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
